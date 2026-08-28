-- CreateTable
CREATE TABLE "Category" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "GenderSegment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Size" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Colour" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT,
    "typicalLeadDays" INTEGER NOT NULL,
    "onTimeDeliveryRate" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "style" TEXT,
    "material" TEXT,
    "primarySeason" TEXT,
    "categoryId" INTEGER NOT NULL,
    "genderSegmentId" INTEGER NOT NULL,
    "brandId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Product_genderSegmentId_fkey" FOREIGN KEY ("genderSegmentId") REFERENCES "GenderSegment" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SkuVariant" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "externalSku" TEXT NOT NULL,
    "barcode" TEXT,
    "productId" INTEGER NOT NULL,
    "sizeId" INTEGER NOT NULL,
    "colourId" INTEGER NOT NULL,
    "supplierId" INTEGER NOT NULL,
    "packSize" INTEGER NOT NULL DEFAULT 1,
    "unitCostInr" DECIMAL NOT NULL,
    "mrpInr" DECIMAL NOT NULL,
    "gstPct" DECIMAL NOT NULL,
    "evaluationDemandBand" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SkuVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SkuVariant_sizeId_fkey" FOREIGN KEY ("sizeId") REFERENCES "Size" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SkuVariant_colourId_fkey" FOREIGN KEY ("colourId") REFERENCES "Colour" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SkuVariant_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DailySale" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "openingStock" INTEGER NOT NULL,
    "unitsSold" INTEGER NOT NULL,
    "unitsReturned" INTEGER NOT NULL,
    "netUnitsSold" INTEGER NOT NULL,
    "sellingPriceInr" DECIMAL NOT NULL,
    "discountPct" DECIMAL NOT NULL,
    "closingStock" INTEGER NOT NULL,
    "stockoutFlag" BOOLEAN NOT NULL,
    "season" TEXT,
    "importBatchId" INTEGER NOT NULL,
    CONSTRAINT "DailySale_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DailySale_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Return" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" TEXT,
    "source" TEXT NOT NULL DEFAULT 'DAILY_SALES',
    "importBatchId" INTEGER,
    CONSTRAINT "Return_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Return_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MonthlySkuHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "month" TEXT NOT NULL,
    "unitsSold" INTEGER NOT NULL,
    "unitsReturned" INTEGER NOT NULL,
    "netUnits" INTEGER NOT NULL,
    "revenueInr" DECIMAL NOT NULL,
    "stockoutDays" INTEGER NOT NULL,
    "averageOpenStock" REAL NOT NULL,
    "monthEndStock" INTEGER NOT NULL,
    "importBatchId" INTEGER NOT NULL,
    CONSTRAINT "MonthlySkuHistory_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MonthlySkuHistory_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventorySnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "snapshotDate" DATETIME NOT NULL,
    "currentStock" INTEGER NOT NULL,
    "averageDailyNetSales" REAL NOT NULL,
    "supplierLeadDays" INTEGER NOT NULL,
    "safetyStock" INTEGER NOT NULL,
    "reorderPoint" INTEGER NOT NULL,
    "daysOfCover" REAL,
    "recommendedOrderQty" INTEGER NOT NULL,
    "sourceInventoryStatus" TEXT,
    "netUnits12m" INTEGER NOT NULL,
    "returns12m" INTEGER NOT NULL,
    "revenue12mInr" DECIMAL NOT NULL,
    "lastSaleDate" DATETIME,
    "stockValueInr" DECIMAL NOT NULL,
    "importBatchId" INTEGER NOT NULL,
    CONSTRAINT "InventorySnapshot_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InventorySnapshot_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderNumber" TEXT NOT NULL,
    "supplierId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "expectedDate" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PurchaseOrder_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PurchaseOrderItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "purchaseOrderId" INTEGER NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "receivedQuantity" INTEGER NOT NULL DEFAULT 0,
    "unitCostInr" DECIMAL NOT NULL,
    CONSTRAINT "PurchaseOrderItem_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PurchaseOrderItem_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "movementType" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "occurredAt" DATETIME NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "notes" TEXT,
    CONSTRAINT "StockMovement_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryMetricSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "calculatedAt" DATETIME NOT NULL,
    "daysOfCover" REAL,
    "safetyStock" INTEGER NOT NULL,
    "reorderPoint" INTEGER NOT NULL,
    "turnover" REAL,
    "sellThroughRate" REAL,
    "returnRate" REAL,
    "inventoryStatus" TEXT NOT NULL,
    CONSTRAINT "InventoryMetricSnapshot_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReorderRecommendation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "recommendationType" TEXT NOT NULL,
    "recommendedAction" TEXT NOT NULL,
    "supportingReason" TEXT NOT NULL,
    "relevantMetricsJson" TEXT NOT NULL,
    "recommendedQuantity" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    CONSTRAINT "ReorderRecommendation_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DemandForecast" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "forecastDate" DATETIME NOT NULL,
    "horizonDays" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "predictedDemand" REAL NOT NULL,
    "lowerBound" REAL,
    "upperBound" REAL,
    "mae" REAL,
    "rmse" REAL,
    "wape" REAL,
    "parametersJson" TEXT,
    CONSTRAINT "DemandForecast_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryAlert" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "alertType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "metricsJson" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    "resolvedAt" DATETIME,
    CONSTRAINT "InventoryAlert_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryPolicy" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "safetyStockMultiplier" REAL NOT NULL DEFAULT 1.65,
    "targetDaysOfStock" INTEGER NOT NULL DEFAULT 30,
    "deadStockThreshold" INTEGER NOT NULL DEFAULT 90,
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 14,
    "forecastPeriodDays" INTEGER NOT NULL DEFAULT 30,
    "desiredServiceLevel" REAL NOT NULL DEFAULT 0.95,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fileName" TEXT NOT NULL,
    "fileChecksum" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "importType" TEXT NOT NULL,
    "importMode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "insertedRows" INTEGER NOT NULL DEFAULT 0,
    "updatedRows" INTEGER NOT NULL DEFAULT 0,
    "skippedRows" INTEGER NOT NULL DEFAULT 0,
    "warningCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "summaryJson" TEXT
);

-- CreateTable
CREATE TABLE "ImportIssue" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "importBatchId" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "sheetName" TEXT,
    "rowNumber" INTEGER,
    "fieldName" TEXT,
    "message" TEXT NOT NULL,
    "rawValue" TEXT,
    CONSTRAINT "ImportIssue_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE UNIQUE INDEX "GenderSegment_name_key" ON "GenderSegment"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_name_key" ON "Brand"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Size_name_key" ON "Size"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Colour_name_key" ON "Colour"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_externalId_key" ON "Supplier"("externalId");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- CreateIndex
CREATE INDEX "Product_genderSegmentId_idx" ON "Product"("genderSegmentId");

-- CreateIndex
CREATE INDEX "Product_brandId_idx" ON "Product"("brandId");

-- CreateIndex
CREATE UNIQUE INDEX "SkuVariant_externalSku_key" ON "SkuVariant"("externalSku");

-- CreateIndex
CREATE UNIQUE INDEX "SkuVariant_barcode_key" ON "SkuVariant"("barcode");

-- CreateIndex
CREATE INDEX "SkuVariant_productId_idx" ON "SkuVariant"("productId");

-- CreateIndex
CREATE INDEX "SkuVariant_supplierId_idx" ON "SkuVariant"("supplierId");

-- CreateIndex
CREATE INDEX "SkuVariant_sizeId_idx" ON "SkuVariant"("sizeId");

-- CreateIndex
CREATE INDEX "SkuVariant_colourId_idx" ON "SkuVariant"("colourId");

-- CreateIndex
CREATE INDEX "DailySale_date_idx" ON "DailySale"("date");

-- CreateIndex
CREATE INDEX "DailySale_importBatchId_idx" ON "DailySale"("importBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "DailySale_skuVariantId_date_key" ON "DailySale"("skuVariantId", "date");

-- CreateIndex
CREATE INDEX "Return_date_idx" ON "Return"("date");

-- CreateIndex
CREATE UNIQUE INDEX "Return_skuVariantId_date_source_key" ON "Return"("skuVariantId", "date", "source");

-- CreateIndex
CREATE INDEX "MonthlySkuHistory_month_idx" ON "MonthlySkuHistory"("month");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlySkuHistory_skuVariantId_month_key" ON "MonthlySkuHistory"("skuVariantId", "month");

-- CreateIndex
CREATE INDEX "InventorySnapshot_snapshotDate_idx" ON "InventorySnapshot"("snapshotDate");

-- CreateIndex
CREATE UNIQUE INDEX "InventorySnapshot_skuVariantId_snapshotDate_key" ON "InventorySnapshot"("skuVariantId", "snapshotDate");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_orderNumber_key" ON "PurchaseOrder"("orderNumber");

-- CreateIndex
CREATE INDEX "PurchaseOrder_supplierId_status_idx" ON "PurchaseOrder"("supplierId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderItem_purchaseOrderId_skuVariantId_key" ON "PurchaseOrderItem"("purchaseOrderId", "skuVariantId");

-- CreateIndex
CREATE INDEX "StockMovement_skuVariantId_occurredAt_idx" ON "StockMovement"("skuVariantId", "occurredAt");

-- CreateIndex
CREATE INDEX "InventoryMetricSnapshot_inventoryStatus_idx" ON "InventoryMetricSnapshot"("inventoryStatus");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryMetricSnapshot_skuVariantId_calculatedAt_key" ON "InventoryMetricSnapshot"("skuVariantId", "calculatedAt");

-- CreateIndex
CREATE INDEX "ReorderRecommendation_status_severity_idx" ON "ReorderRecommendation"("status", "severity");

-- CreateIndex
CREATE INDEX "ReorderRecommendation_skuVariantId_generatedAt_idx" ON "ReorderRecommendation"("skuVariantId", "generatedAt");

-- CreateIndex
CREATE INDEX "DemandForecast_forecastDate_idx" ON "DemandForecast"("forecastDate");

-- CreateIndex
CREATE UNIQUE INDEX "DemandForecast_skuVariantId_generatedAt_forecastDate_method_key" ON "DemandForecast"("skuVariantId", "generatedAt", "forecastDate", "method");

-- CreateIndex
CREATE INDEX "InventoryAlert_status_severity_idx" ON "InventoryAlert"("status", "severity");

-- CreateIndex
CREATE INDEX "InventoryAlert_skuVariantId_generatedAt_idx" ON "InventoryAlert"("skuVariantId", "generatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryPolicy_name_key" ON "InventoryPolicy"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ImportBatch_fileChecksum_key" ON "ImportBatch"("fileChecksum");

-- CreateIndex
CREATE INDEX "ImportIssue_importBatchId_severity_idx" ON "ImportIssue"("importBatchId", "severity");
