/*
  Warnings:

  - Added the required column `averageDailySales` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deadStock` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `demandVariability` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `excessStockRisk` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `incomingPurchaseOrderQty` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `inventoryValueInr` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `movementClass` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `netUnitsSold` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `recommendedOrderQuantity` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `salesRevenueInr` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `stockoutRisk` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `targetStockLevel` to the `InventoryMetricSnapshot` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_InventoryMetricSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "skuVariantId" INTEGER NOT NULL,
    "calculatedAt" DATETIME NOT NULL,
    "averageDailySales" REAL NOT NULL,
    "demandVariability" REAL NOT NULL,
    "netUnitsSold" INTEGER NOT NULL,
    "salesRevenueInr" DECIMAL NOT NULL,
    "inventoryValueInr" DECIMAL NOT NULL,
    "daysOfCover" REAL,
    "safetyStock" INTEGER NOT NULL,
    "reorderPoint" INTEGER NOT NULL,
    "targetStockLevel" INTEGER NOT NULL,
    "incomingPurchaseOrderQty" INTEGER NOT NULL,
    "recommendedOrderQuantity" INTEGER NOT NULL,
    "stockoutRisk" TEXT NOT NULL,
    "excessStockRisk" TEXT NOT NULL,
    "deadStock" BOOLEAN NOT NULL,
    "turnover" REAL,
    "sellThroughRate" REAL,
    "returnRate" REAL,
    "lastSaleDate" DATETIME,
    "daysSinceLastSale" INTEGER,
    "movementClass" TEXT NOT NULL,
    "inventoryStatus" TEXT NOT NULL,
    CONSTRAINT "InventoryMetricSnapshot_skuVariantId_fkey" FOREIGN KEY ("skuVariantId") REFERENCES "SkuVariant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_InventoryMetricSnapshot" ("calculatedAt", "daysOfCover", "id", "inventoryStatus", "reorderPoint", "returnRate", "safetyStock", "sellThroughRate", "skuVariantId", "turnover") SELECT "calculatedAt", "daysOfCover", "id", "inventoryStatus", "reorderPoint", "returnRate", "safetyStock", "sellThroughRate", "skuVariantId", "turnover" FROM "InventoryMetricSnapshot";
DROP TABLE "InventoryMetricSnapshot";
ALTER TABLE "new_InventoryMetricSnapshot" RENAME TO "InventoryMetricSnapshot";
CREATE INDEX "InventoryMetricSnapshot_inventoryStatus_idx" ON "InventoryMetricSnapshot"("inventoryStatus");
CREATE INDEX "InventoryMetricSnapshot_movementClass_idx" ON "InventoryMetricSnapshot"("movementClass");
CREATE UNIQUE INDEX "InventoryMetricSnapshot_skuVariantId_calculatedAt_key" ON "InventoryMetricSnapshot"("skuVariantId", "calculatedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
