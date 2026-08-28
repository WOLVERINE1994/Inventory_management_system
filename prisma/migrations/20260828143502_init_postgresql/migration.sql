-- CreateTable
CREATE TABLE "Category" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenderSegment" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "GenderSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Size" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Size_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Colour" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Colour_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" SERIAL NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT,
    "typicalLeadDays" INTEGER NOT NULL,
    "onTimeDeliveryRate" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "style" TEXT,
    "material" TEXT,
    "primarySeason" TEXT,
    "categoryId" INTEGER NOT NULL,
    "genderSegmentId" INTEGER NOT NULL,
    "brandId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkuVariant" (
    "id" SERIAL NOT NULL,
    "externalSku" TEXT NOT NULL,
    "barcode" TEXT,
    "productId" INTEGER NOT NULL,
    "sizeId" INTEGER NOT NULL,
    "colourId" INTEGER NOT NULL,
    "supplierId" INTEGER NOT NULL,
    "packSize" INTEGER NOT NULL DEFAULT 1,
    "unitCostInr" DECIMAL(65,30) NOT NULL,
    "mrpInr" DECIMAL(65,30) NOT NULL,
    "gstPct" DECIMAL(65,30) NOT NULL,
    "evaluationDemandBand" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SkuVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailySale" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "openingStock" INTEGER NOT NULL,
    "unitsSold" INTEGER NOT NULL,
    "unitsReturned" INTEGER NOT NULL,
    "netUnitsSold" INTEGER NOT NULL,
    "sellingPriceInr" DECIMAL(65,30) NOT NULL,
    "discountPct" DECIMAL(65,30) NOT NULL,
    "closingStock" INTEGER NOT NULL,
    "stockoutFlag" BOOLEAN NOT NULL,
    "season" TEXT,
    "importBatchId" INTEGER NOT NULL,

    CONSTRAINT "DailySale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Return" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" TEXT,
    "source" TEXT NOT NULL DEFAULT 'DAILY_SALES',
    "importBatchId" INTEGER,

    CONSTRAINT "Return_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlySkuHistory" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "month" TEXT NOT NULL,
    "unitsSold" INTEGER NOT NULL,
    "unitsReturned" INTEGER NOT NULL,
    "netUnits" INTEGER NOT NULL,
    "revenueInr" DECIMAL(65,30) NOT NULL,
    "stockoutDays" INTEGER NOT NULL,
    "averageOpenStock" DOUBLE PRECISION NOT NULL,
    "monthEndStock" INTEGER NOT NULL,
    "importBatchId" INTEGER NOT NULL,

    CONSTRAINT "MonthlySkuHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventorySnapshot" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "snapshotDate" TIMESTAMP(3) NOT NULL,
    "currentStock" INTEGER NOT NULL,
    "averageDailyNetSales" DOUBLE PRECISION NOT NULL,
    "supplierLeadDays" INTEGER NOT NULL,
    "safetyStock" INTEGER NOT NULL,
    "reorderPoint" INTEGER NOT NULL,
    "daysOfCover" DOUBLE PRECISION,
    "recommendedOrderQty" INTEGER NOT NULL,
    "sourceInventoryStatus" TEXT,
    "netUnits12m" INTEGER NOT NULL,
    "returns12m" INTEGER NOT NULL,
    "revenue12mInr" DECIMAL(65,30) NOT NULL,
    "lastSaleDate" TIMESTAMP(3),
    "stockValueInr" DECIMAL(65,30) NOT NULL,
    "importBatchId" INTEGER NOT NULL,

    CONSTRAINT "InventorySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" SERIAL NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "supplierId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "expectedDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderItem" (
    "id" SERIAL NOT NULL,
    "purchaseOrderId" INTEGER NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "receivedQuantity" INTEGER NOT NULL DEFAULT 0,
    "unitCostInr" DECIMAL(65,30) NOT NULL,

    CONSTRAINT "PurchaseOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "movementType" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "notes" TEXT,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryMetricSnapshot" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL,
    "averageDailySales" DOUBLE PRECISION NOT NULL,
    "demandVariability" DOUBLE PRECISION NOT NULL,
    "netUnitsSold" INTEGER NOT NULL,
    "salesRevenueInr" DECIMAL(65,30) NOT NULL,
    "inventoryValueInr" DECIMAL(65,30) NOT NULL,
    "daysOfCover" DOUBLE PRECISION,
    "safetyStock" INTEGER NOT NULL,
    "reorderPoint" INTEGER NOT NULL,
    "targetStockLevel" INTEGER NOT NULL,
    "incomingPurchaseOrderQty" INTEGER NOT NULL,
    "recommendedOrderQuantity" INTEGER NOT NULL,
    "stockoutRisk" TEXT NOT NULL,
    "excessStockRisk" TEXT NOT NULL,
    "deadStock" BOOLEAN NOT NULL,
    "turnover" DOUBLE PRECISION,
    "sellThroughRate" DOUBLE PRECISION,
    "returnRate" DOUBLE PRECISION,
    "lastSaleDate" TIMESTAMP(3),
    "daysSinceLastSale" INTEGER,
    "movementClass" TEXT NOT NULL,
    "inventoryStatus" TEXT NOT NULL,

    CONSTRAINT "InventoryMetricSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReorderRecommendation" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "recommendationType" TEXT NOT NULL,
    "recommendedAction" TEXT NOT NULL,
    "supportingReason" TEXT NOT NULL,
    "relevantMetricsJson" TEXT NOT NULL,
    "recommendedQuantity" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "ReorderRecommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemandForecast" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "forecastDate" TIMESTAMP(3) NOT NULL,
    "horizonDays" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "predictedDemand" DOUBLE PRECISION NOT NULL,
    "lowerBound" DOUBLE PRECISION,
    "upperBound" DOUBLE PRECISION,
    "mae" DOUBLE PRECISION,
    "rmse" DOUBLE PRECISION,
    "wape" DOUBLE PRECISION,
    "parametersJson" TEXT,

    CONSTRAINT "DemandForecast_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryAlert" (
    "id" SERIAL NOT NULL,
    "skuVariantId" INTEGER NOT NULL,
    "alertType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "metricsJson" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "InventoryAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryPolicy" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "safetyStockMultiplier" DOUBLE PRECISION NOT NULL DEFAULT 1.65,
    "targetDaysOfStock" INTEGER NOT NULL DEFAULT 30,
    "deadStockThreshold" INTEGER NOT NULL DEFAULT 90,
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 14,
    "forecastPeriodDays" INTEGER NOT NULL DEFAULT 30,
    "desiredServiceLevel" DOUBLE PRECISION NOT NULL DEFAULT 0.95,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InventoryPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" SERIAL NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileChecksum" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "importType" TEXT NOT NULL,
    "importMode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "insertedRows" INTEGER NOT NULL DEFAULT 0,
    "updatedRows" INTEGER NOT NULL DEFAULT 0,
    "skippedRows" INTEGER NOT NULL DEFAULT 0,
    "warningCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "summaryJson" TEXT,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportIssue" (
    "id" SERIAL NOT NULL,
    "importBatchId" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "sheetName" TEXT,
    "rowNumber" INTEGER,
    "fieldName" TEXT,
    "message" TEXT NOT NULL,
    "rawValue" TEXT,

    CONSTRAINT "ImportIssue_pkey" PRIMARY KEY ("id")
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
CREATE INDEX "InventoryMetricSnapshot_movementClass_idx" ON "InventoryMetricSnapshot"("movementClass");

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

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_genderSegmentId_fkey" FOREIGN KEY ("genderSegmentId") REFERENCES "GenderSegment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkuVariant" ADD CONSTRAINT "SkuVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkuVariant" ADD CONSTRAINT "SkuVariant_sizeId_fkey" FOREIGN KEY ("sizeId") REFERENCES "Size"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkuVariant" ADD CONSTRAINT "SkuVariant_colourId_fkey" FOREIGN KEY ("colourId") REFERENCES "Colour"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkuVariant" ADD CONSTRAINT "SkuVariant_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailySale" ADD CONSTRAINT "DailySale_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailySale" ADD CONSTRAINT "DailySale_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Return" ADD CONSTRAINT "Return_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Return" ADD CONSTRAINT "Return_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlySkuHistory" ADD CONSTRAINT "MonthlySkuHistory_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlySkuHistory" ADD CONSTRAINT "MonthlySkuHistory_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventorySnapshot" ADD CONSTRAINT "InventorySnapshot_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventorySnapshot" ADD CONSTRAINT "InventorySnapshot_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderItem" ADD CONSTRAINT "PurchaseOrderItem_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderItem" ADD CONSTRAINT "PurchaseOrderItem_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMetricSnapshot" ADD CONSTRAINT "InventoryMetricSnapshot_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReorderRecommendation" ADD CONSTRAINT "ReorderRecommendation_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandForecast" ADD CONSTRAINT "DemandForecast_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryAlert" ADD CONSTRAINT "InventoryAlert_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportIssue" ADD CONSTRAINT "ImportIssue_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
