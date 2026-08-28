import ExcelJS from "exceljs";
import { createReadStream } from "node:fs";
import { parse } from "csv-parse";
import { db } from "@/server/db/client";
import { logger } from "@/server/logging/logger";
import { DuplicateImportError, ImportValidationError, type ImportIssueInput } from "./errors";
import { validateImportFile } from "./file-validation";
import { assertHeaders, cellScalar } from "./workbook-reader";
import { businessDate, cleanText, integerValue, numberValue, optionalText, rowIssue } from "./value-parsers";

const REQUIRED_HEADERS = [
  "Date", "SKU", "Gender", "Category", "Brand", "Style", "Size", "Color", "Supplier_ID", "Opening_Stock",
  "Units_Sold", "Units_Returned", "Net_Units_Sold", "Selling_Price_INR", "Discount_Pct", "Closing_Stock",
  "Stockout_Flag", "Embedded_Demand_Band", "Season",
] as const;

type ImportMode = "append" | "replace";
type DailyCreate = {
  skuVariantId: number;
  date: Date;
  openingStock: number;
  unitsSold: number;
  unitsReturned: number;
  netUnitsSold: number;
  sellingPriceInr: number;
  discountPct: number;
  closingStock: number;
  stockoutFlag: boolean;
  season: string | null;
  importBatchId: number;
};

type SourceRow = { sourceName: string; rowNumber: number; values: Record<string, unknown> };

async function* dailySourceRows(filePath: string, extension: string): AsyncGenerator<SourceRow> {
  if (extension === ".csv") {
    const parser = createReadStream(filePath).pipe(parse({ columns: true, bom: true, skip_empty_lines: true, trim: true }));
    let rowNumber = 1;
    for await (const values of parser) {
      rowNumber += 1;
      if (rowNumber === 2) assertHeaders("CSV", Object.keys(values), REQUIRED_HEADERS);
      yield { sourceName: "CSV", rowNumber, values };
    }
    return;
  }

  const reader = new ExcelJS.stream.xlsx.WorkbookReader(filePath, {
    entries: "emit", sharedStrings: "cache", hyperlinks: "ignore", styles: "ignore", worksheets: "emit",
  });
  let worksheetCount = 0;
  for await (const worksheet of reader) {
    worksheetCount += 1;
    if (worksheetCount > 1) throw new ImportValidationError("The daily workbook must contain exactly one worksheet.", []);
    const sourceName = (worksheet as unknown as { name?: string }).name ?? "Daily Sales";
    let headers: string[] = [];
    for await (const row of worksheet) {
      if (row.number === 1) {
        headers = Array.from({ length: row.cellCount }, (_, index) => String(cellScalar(row.getCell(index + 1).value) ?? "").trim());
        assertHeaders(sourceName, headers, REQUIRED_HEADERS);
        continue;
      }
      if (!headers.length) throw new ImportValidationError("Daily workbook has no header row.", []);
      const values = Object.fromEntries(headers.map((header, index) => [header, cellScalar(row.getCell(index + 1).value)]));
      if (Object.values(values).some((value) => value !== null && value !== undefined && value !== "")) {
        yield { sourceName, rowNumber: row.number, values };
      }
    }
  }
  if (worksheetCount === 0) throw new ImportValidationError("Daily workbook has no worksheet.", []);
}

export async function importDailyWorkbook(filePath: string, mode: ImportMode = "append") {
  const file = await validateImportFile(filePath);
  const existing = await db.importBatch.findUnique({ where: { fileChecksum: file.checksum } });
  if (existing?.status === "SUCCESS") throw new DuplicateImportError(existing.id, file.checksum);
  if (existing) await db.importBatch.delete({ where: { id: existing.id } });

  const batch = await db.importBatch.create({
    data: {
      fileName: file.fileName,
      fileChecksum: file.checksum,
      fileSizeBytes: file.fileSizeBytes,
      importType: "DAILY_SALES",
      importMode: mode.toUpperCase(),
      status: "PROCESSING",
    },
  });

  const skuRows = await db.skuVariant.findMany({ select: { id: true, externalSku: true } });
  if (!skuRows.length) {
    const error = new ImportValidationError("Import the master workbook before daily sales.", []);
    await db.importBatch.update({ where: { id: batch.id }, data: { status: "FAILED", completedAt: new Date(), errorCount: 1, summaryJson: JSON.stringify({ message: error.message }) } });
    throw error;
  }
  const skuIds = new Map(skuRows.map((sku) => [sku.externalSku, sku.id]));
  const issues: ImportIssueInput[] = [];
  const uniqueKeys = new Set<string>();
  let totalRows = 0;
  let returnRows = 0;
  let minDate: Date | null = null;
  let maxDate: Date | null = null;

  try {
    await db.$transaction(async (tx) => {
      if (mode === "replace") {
        await tx.return.deleteMany({ where: { source: "DAILY_SALES" } });
        await tx.dailySale.deleteMany();
      }

      let dailyBuffer: DailyCreate[] = [];
      let returnBuffer: Array<{ skuVariantId: number; date: Date; quantity: number; source: string; importBatchId: number }> = [];
      const flush = async () => {
        if (dailyBuffer.length) await tx.dailySale.createMany({ data: dailyBuffer });
        if (returnBuffer.length) await tx.return.createMany({ data: returnBuffer });
        dailyBuffer = [];
        returnBuffer = [];
      };

      for await (const { sourceName, rowNumber, values } of dailySourceRows(filePath, file.extension)) {
          try {
            const sku = cleanText(values.SKU, "SKU");
            const skuVariantId = skuIds.get(sku);
            if (!skuVariantId) throw new ImportValidationError(`SKU ${sku} does not exist in Product Master.`, []);
            const date = businessDate(values.Date, "Date");
            const key = `${sku}\u001f${date.toISOString().slice(0, 10)}`;
            if (uniqueKeys.has(key)) throw new ImportValidationError(`Duplicate date/SKU record for ${sku}.`, []);
            uniqueKeys.add(key);

            const unitsSold = integerValue(values.Units_Sold, "Units_Sold");
            const unitsReturned = integerValue(values.Units_Returned, "Units_Returned");
            const netUnitsSold = integerValue(values.Net_Units_Sold, "Net_Units_Sold");
            if (unitsReturned > unitsSold) throw new ImportValidationError("Units_Returned cannot exceed Units_Sold.", []);
            if (netUnitsSold !== unitsSold - unitsReturned) throw new ImportValidationError("Net_Units_Sold does not equal Units_Sold minus Units_Returned.", []);

            dailyBuffer.push({
              skuVariantId, date, openingStock: integerValue(values.Opening_Stock, "Opening_Stock"), unitsSold,
              unitsReturned, netUnitsSold, sellingPriceInr: numberValue(values.Selling_Price_INR, "Selling_Price_INR"),
              discountPct: numberValue(values.Discount_Pct, "Discount_Pct"), closingStock: integerValue(values.Closing_Stock, "Closing_Stock"),
              stockoutFlag: integerValue(values.Stockout_Flag, "Stockout_Flag") === 1, season: optionalText(values.Season), importBatchId: batch.id,
            });
            if (unitsReturned > 0) {
              returnBuffer.push({ skuVariantId, date, quantity: unitsReturned, source: "DAILY_SALES", importBatchId: batch.id });
              returnRows += 1;
            }
            totalRows += 1;
            minDate = minDate === null || date < minDate ? date : minDate;
            maxDate = maxDate === null || date > maxDate ? date : maxDate;

            if (dailyBuffer.length >= 500) {
              await flush();
              if (totalRows % 25_000 === 0) logger.info({ batchId: batch.id, totalRows }, "Daily import progress");
            }
          } catch (error) {
            issues.push(rowIssue(error, sourceName, rowNumber, values.SKU));
            if (issues.length >= 100) throw new ImportValidationError("Daily workbook contains too many invalid rows.", issues);
          }
      }
      await flush();
      if (issues.some((issue) => issue.severity === "ERROR")) throw new ImportValidationError("Daily workbook validation failed.", issues);
    }, { timeout: 600_000, maxWait: 30_000 });

    const summary = {
      dailySales: totalRows,
      returns: returnRows,
      distinctDateSku: uniqueKeys.size,
      dateFrom: minDate ? (minDate as Date).toISOString().slice(0, 10) : null,
      dateTo: maxDate ? (maxDate as Date).toISOString().slice(0, 10) : null,
      distinctSkus: skuRows.length,
    };
    if (issues.length) await db.importIssue.createMany({ data: issues.map((issue) => ({ importBatchId: batch.id, ...issue })) });
    await db.importBatch.update({
      where: { id: batch.id },
      data: { status: "SUCCESS", completedAt: new Date(), totalRows, insertedRows: totalRows, warningCount: issues.length, summaryJson: JSON.stringify(summary) },
    });
    logger.info({ batchId: batch.id, ...summary }, "Daily workbook import completed");
    return { batchId: batch.id, ...summary };
  } catch (error) {
    const failureIssues = error instanceof ImportValidationError ? error.issues : issues;
    if (failureIssues.length) await db.importIssue.createMany({ data: failureIssues.slice(0, 500).map((issue) => ({ importBatchId: batch.id, ...issue })) });
    await db.importBatch.update({
      where: { id: batch.id },
      data: { status: "FAILED", completedAt: new Date(), totalRows, errorCount: Math.max(1, failureIssues.length), summaryJson: JSON.stringify({ message: error instanceof Error ? error.message : "Unknown error" }) },
    });
    logger.error({ batchId: batch.id, error }, "Daily workbook import failed");
    throw error;
  }
}
