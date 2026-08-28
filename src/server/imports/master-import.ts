import readXlsxFile from "read-excel-file/node";
import { db } from "@/server/db/client";
import { logger } from "@/server/logging/logger";
import { DuplicateImportError, ImportValidationError, type ImportIssueInput } from "./errors";
import { validateImportFile } from "./file-validation";
import { assertHeaders, type WorkbookRow } from "./workbook-reader";
import { businessDate, cleanText, integerValue, numberValue, optionalText, rowIssue } from "./value-parsers";

const REQUIRED_SHEETS = ["Product Master", "Monthly SKU Sales", "Inventory Snapshot", "Suppliers"] as const;
const HEADERS = {
  "Product Master": [
    "SKU", "Barcode", "Gender", "Category", "Brand", "Style", "Size", "Color", "Material", "Pack_Size",
    "Supplier_ID", "Unit_Cost_INR", "MRP_INR", "GST_Pct", "Primary_Season", "Embedded_Demand_Band",
  ],
  "Monthly SKU Sales": [
    "Month", "SKU", "Units_Sold", "Units_Returned", "Net_Units", "Revenue_INR", "Stockout_Days",
    "Avg_Opening_Stock", "Month_End_Stock",
  ],
  "Inventory Snapshot": [
    "SKU", "Current_Stock", "Avg_Daily_Net_Sales", "Supplier_Lead_Days", "Safety_Stock", "Reorder_Point",
    "Days_of_Cover", "Recommended_Order_Qty", "Inventory_Status", "Net_Units_12M", "Returns_12M",
    "Revenue_12M_INR", "Last_Sale_Date", "Stock_Value_INR",
  ],
  Suppliers: ["Supplier_ID", "Supplier_Name", "City", "Typical_Lead_Days", "On_Time_Delivery_Rate"],
} as const;

type ImportMode = "append" | "replace";

function productName(row: WorkbookRow) {
  return [row.Brand, row.Category, row.Style].map((part) => cleanText(part, "Product name component")).join(" ");
}

export async function importMasterWorkbook(filePath: string, mode: ImportMode = "append") {
  const file = await validateImportFile(filePath);
  if (file.extension !== ".xlsx") {
    throw new ImportValidationError("The master dataset must be an .xlsx workbook.", []);
  }

  const existing = await db.importBatch.findUnique({ where: { fileChecksum: file.checksum } });
  if (existing?.status === "SUCCESS") throw new DuplicateImportError(existing.id, file.checksum);
  if (existing) await db.importBatch.delete({ where: { id: existing.id } });

  const batch = await db.importBatch.create({
    data: {
      fileName: file.fileName,
      fileChecksum: file.checksum,
      fileSizeBytes: file.fileSizeBytes,
      importType: "MASTER",
      importMode: mode.toUpperCase(),
      status: "PROCESSING",
    },
  });

  try {
    const workbookSheets = await readXlsxFile(filePath);
    const sheetNames = workbookSheets.map((sheet) => sheet.sheet);
    const issues: ImportIssueInput[] = [];
    const data = new Map<string, WorkbookRow[]>();

    for (const sheetName of REQUIRED_SHEETS) {
      if (!sheetNames.includes(sheetName)) {
        issues.push({ severity: "ERROR", sheetName, message: `Required sheet "${sheetName}" was not found.` });
        continue;
      }
      const matrix = workbookSheets.find((sheet) => sheet.sheet === sheetName)!.data;
      const headers = (matrix[0] ?? []).map((value) => String(value ?? "").trim());
      assertHeaders(sheetName, headers, HEADERS[sheetName]);
      const rows = matrix.slice(1)
        .filter((row) => row.some((value) => value !== null && value !== ""))
        .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? null])));
      data.set(sheetName, rows);
    }
    if (issues.length) throw new ImportValidationError("Required workbook sheets are missing.", issues);

    const supplierRows = data.get("Suppliers")!;
    const productRows = data.get("Product Master")!;
    const monthlyRows = data.get("Monthly SKU Sales")!;
    const inventoryRows = data.get("Inventory Snapshot")!;
    const skuSet = new Set<string>();
    const supplierSet = new Set<string>();

    for (const [index, row] of supplierRows.entries()) {
      try {
        const id = cleanText(row.Supplier_ID, "Supplier_ID");
        if (supplierSet.has(id)) throw new ImportValidationError(`Duplicate Supplier_ID ${id}.`, []);
        supplierSet.add(id);
      } catch (error) {
        issues.push(rowIssue(error, "Suppliers", index + 2, row.Supplier_ID));
      }
    }
    for (const [index, row] of productRows.entries()) {
      try {
        const sku = cleanText(row.SKU, "SKU");
        if (skuSet.has(sku)) throw new ImportValidationError(`Duplicate SKU ${sku}.`, []);
        skuSet.add(sku);
        const supplierId = cleanText(row.Supplier_ID, "Supplier_ID");
        if (!supplierSet.has(supplierId)) throw new ImportValidationError(`Unknown supplier ${supplierId}.`, []);
      } catch (error) {
        issues.push(rowIssue(error, "Product Master", index + 2, row.SKU));
      }
    }
    if (issues.some((issue) => issue.severity === "ERROR")) {
      throw new ImportValidationError("Master workbook validation failed.", issues);
    }

    const result = await db.$transaction(async (tx) => {
      if (mode === "replace") {
        await tx.monthlySkuHistory.deleteMany();
        await tx.inventorySnapshot.deleteMany();
      }

      for (const row of supplierRows) {
        const externalId = cleanText(row.Supplier_ID, "Supplier_ID");
        await tx.supplier.upsert({
          where: { externalId },
          update: {
            name: cleanText(row.Supplier_Name, "Supplier_Name"),
            city: optionalText(row.City),
            typicalLeadDays: integerValue(row.Typical_Lead_Days, "Typical_Lead_Days", 1),
            onTimeDeliveryRate: numberValue(row.On_Time_Delivery_Rate, "On_Time_Delivery_Rate"),
          },
          create: {
            externalId,
            name: cleanText(row.Supplier_Name, "Supplier_Name"),
            city: optionalText(row.City),
            typicalLeadDays: integerValue(row.Typical_Lead_Days, "Typical_Lead_Days", 1),
            onTimeDeliveryRate: numberValue(row.On_Time_Delivery_Rate, "On_Time_Delivery_Rate"),
          },
        });
      }

      const suppliers = new Map((await tx.supplier.findMany()).map((item) => [item.externalId, item.id]));
      const categoryIds = new Map<string, number>();
      const genderIds = new Map<string, number>();
      const brandIds = new Map<string, number>();
      const sizeIds = new Map<string, number>();
      const colourIds = new Map<string, number>();
      const productIds = new Map<string, number>();

      for (const row of productRows) {
        const category = cleanText(row.Category, "Category");
        const gender = cleanText(row.Gender, "Gender");
        const brand = cleanText(row.Brand, "Brand");
        const size = cleanText(row.Size, "Size");
        const colour = cleanText(row.Color, "Color");

        if (!categoryIds.has(category)) categoryIds.set(category, (await tx.category.upsert({ where: { name: category }, update: {}, create: { name: category } })).id);
        if (!genderIds.has(gender)) genderIds.set(gender, (await tx.genderSegment.upsert({ where: { name: gender }, update: {}, create: { name: gender } })).id);
        if (!brandIds.has(brand)) brandIds.set(brand, (await tx.brand.upsert({ where: { name: brand }, update: {}, create: { name: brand } })).id);
        if (!sizeIds.has(size)) sizeIds.set(size, (await tx.size.upsert({ where: { name: size }, update: {}, create: { name: size } })).id);
        if (!colourIds.has(colour)) colourIds.set(colour, (await tx.colour.upsert({ where: { name: colour }, update: {}, create: { name: colour } })).id);

        const key = [gender, category, brand, row.Style, row.Material, row.Primary_Season].map(String).join("\u001f");
        if (!productIds.has(key)) {
          const product = await tx.product.create({
            data: {
              name: productName(row), style: optionalText(row.Style), material: optionalText(row.Material),
              primarySeason: optionalText(row.Primary_Season), categoryId: categoryIds.get(category)!,
              genderSegmentId: genderIds.get(gender)!, brandId: brandIds.get(brand)!,
            },
          });
          productIds.set(key, product.id);
        }

        const externalSku = cleanText(row.SKU, "SKU");
        await tx.skuVariant.upsert({
          where: { externalSku },
          update: {
            barcode: optionalText(row.Barcode), productId: productIds.get(key)!, sizeId: sizeIds.get(size)!,
            colourId: colourIds.get(colour)!, supplierId: suppliers.get(cleanText(row.Supplier_ID, "Supplier_ID"))!,
            packSize: integerValue(row.Pack_Size, "Pack_Size", 1), unitCostInr: numberValue(row.Unit_Cost_INR, "Unit_Cost_INR"),
            mrpInr: numberValue(row.MRP_INR, "MRP_INR"), gstPct: numberValue(row.GST_Pct, "GST_Pct"),
            evaluationDemandBand: optionalText(row.Embedded_Demand_Band),
          },
          create: {
            externalSku, barcode: optionalText(row.Barcode), productId: productIds.get(key)!, sizeId: sizeIds.get(size)!,
            colourId: colourIds.get(colour)!, supplierId: suppliers.get(cleanText(row.Supplier_ID, "Supplier_ID"))!,
            packSize: integerValue(row.Pack_Size, "Pack_Size", 1), unitCostInr: numberValue(row.Unit_Cost_INR, "Unit_Cost_INR"),
            mrpInr: numberValue(row.MRP_INR, "MRP_INR"), gstPct: numberValue(row.GST_Pct, "GST_Pct"),
            evaluationDemandBand: optionalText(row.Embedded_Demand_Band),
          },
        });
      }

      const skuIds = new Map((await tx.skuVariant.findMany({ select: { id: true, externalSku: true } })).map((item) => [item.externalSku, item.id]));
      const monthlyCreate = monthlyRows.map((row) => ({
        skuVariantId: skuIds.get(cleanText(row.SKU, "SKU"))!, month: cleanText(row.Month, "Month", 7),
        unitsSold: integerValue(row.Units_Sold, "Units_Sold"), unitsReturned: integerValue(row.Units_Returned, "Units_Returned"),
        netUnits: integerValue(row.Net_Units, "Net_Units"), revenueInr: numberValue(row.Revenue_INR, "Revenue_INR"),
        stockoutDays: integerValue(row.Stockout_Days, "Stockout_Days"), averageOpenStock: numberValue(row.Avg_Opening_Stock, "Avg_Opening_Stock"),
        monthEndStock: integerValue(row.Month_End_Stock, "Month_End_Stock"), importBatchId: batch.id,
      }));
      for (let index = 0; index < monthlyCreate.length; index += 500) {
        await tx.monthlySkuHistory.createMany({ data: monthlyCreate.slice(index, index + 500) });
      }

      const snapshotDate = inventoryRows.reduce<Date>((latest, row) => {
        const date = businessDate(row.Last_Sale_Date, "Last_Sale_Date");
        return date > latest ? date : latest;
      }, new Date(0));
      const inventoryCreate = inventoryRows.map((row) => ({
        skuVariantId: skuIds.get(cleanText(row.SKU, "SKU"))!, snapshotDate,
        currentStock: integerValue(row.Current_Stock, "Current_Stock"), averageDailyNetSales: numberValue(row.Avg_Daily_Net_Sales, "Avg_Daily_Net_Sales"),
        supplierLeadDays: integerValue(row.Supplier_Lead_Days, "Supplier_Lead_Days", 1), safetyStock: integerValue(row.Safety_Stock, "Safety_Stock"),
        reorderPoint: integerValue(row.Reorder_Point, "Reorder_Point"), daysOfCover: numberValue(row.Days_of_Cover, "Days_of_Cover"),
        recommendedOrderQty: integerValue(row.Recommended_Order_Qty, "Recommended_Order_Qty"), sourceInventoryStatus: optionalText(row.Inventory_Status),
        netUnits12m: integerValue(row.Net_Units_12M, "Net_Units_12M"), returns12m: integerValue(row.Returns_12M, "Returns_12M"),
        revenue12mInr: numberValue(row.Revenue_12M_INR, "Revenue_12M_INR"), lastSaleDate: businessDate(row.Last_Sale_Date, "Last_Sale_Date"),
        stockValueInr: numberValue(row.Stock_Value_INR, "Stock_Value_INR"), importBatchId: batch.id,
      }));
      await tx.inventorySnapshot.createMany({ data: inventoryCreate });

      await tx.inventoryPolicy.upsert({ where: { name: "Default policy" }, update: {}, create: { name: "Default policy" } });
      return { suppliers: supplierRows.length, products: productRows.length, monthly: monthlyRows.length, inventory: inventoryRows.length };
    }, { timeout: 600_000, maxWait: 30_000 });

    const totalRows = supplierRows.length + productRows.length + monthlyRows.length + inventoryRows.length;
    await db.importBatch.update({
      where: { id: batch.id },
      data: { status: "SUCCESS", completedAt: new Date(), totalRows, insertedRows: totalRows, summaryJson: JSON.stringify(result) },
    });
    logger.info({ batchId: batch.id, ...result }, "Master workbook import completed");
    return { batchId: batch.id, ...result };
  } catch (error) {
    const issues = error instanceof ImportValidationError ? error.issues : [];
    if (issues.length) await db.importIssue.createMany({ data: issues.slice(0, 500).map((issue) => ({ importBatchId: batch.id, ...issue })) });
    await db.importBatch.update({
      where: { id: batch.id },
      data: { status: "FAILED", completedAt: new Date(), errorCount: Math.max(1, issues.length), summaryJson: JSON.stringify({ message: error instanceof Error ? error.message : "Unknown error" }) },
    });
    logger.error({ batchId: batch.id, error }, "Master workbook import failed");
    throw error;
  }
}
