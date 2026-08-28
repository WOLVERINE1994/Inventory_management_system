import { db } from "@/server/db/client";
import { logger } from "@/server/logging/logger";
import { generateRecommendations } from "@/server/recommendations/engine";
import { calculateInventoryMetrics } from "./formulas";

const ACTIVE_PURCHASE_ORDER_STATUSES = ["APPROVED", "ORDERED", "PARTIALLY_RECEIVED"];

export async function calculateAndPersistInventory() {
  const policy = await db.inventoryPolicy.findFirst({ where: { isActive: true }, orderBy: { updatedAt: "desc" } });
  if (!policy) throw new Error("No active inventory policy is configured.");
  const asOf = await db.dailySale.aggregate({ _max: { date: true } });
  if (!asOf._max.date) throw new Error("Daily sales must be imported before inventory calculations.");
  const asOfDate = asOf._max.date;
  const calculatedAt = new Date();
  const totalSkus = await db.skuVariant.count();
  const statusCounts = new Map<string, number>();
  let recommendationCount = 0;

  await db.reorderRecommendation.deleteMany({ where: { status: "NEW" } });

  for (let offset = 0; offset < totalSkus; offset += 50) {
    const variants = await db.skuVariant.findMany({
      skip: offset,
      take: 50,
      orderBy: { id: "asc" },
      include: {
        supplier: true,
        dailySales: { where: { date: { lte: asOfDate } }, orderBy: { date: "asc" } },
        inventorySnapshots: { orderBy: { snapshotDate: "desc" }, take: 1 },
        purchaseOrderItems: {
          where: { purchaseOrder: { status: { in: ACTIVE_PURCHASE_ORDER_STATUSES } } },
          select: { quantity: true, receivedQuantity: true },
        },
      },
    });

    await db.$transaction(async (tx) => {
      for (const variant of variants) {
        const snapshot = variant.inventorySnapshots[0];
        if (!snapshot) throw new Error(`SKU ${variant.externalSku} has no inventory snapshot.`);
        const incomingPurchaseOrderQty = variant.purchaseOrderItems.reduce((sum, item) => sum + Math.max(0, item.quantity - item.receivedQuantity), 0);
        const metrics = calculateInventoryMetrics({
          sku: variant.externalSku,
          asOfDate,
          currentStock: snapshot.currentStock,
          unitCostInr: Number(variant.unitCostInr),
          supplierLeadDays: variant.supplier.typicalLeadDays,
          supplierOnTimeRate: variant.supplier.onTimeDeliveryRate,
          incomingPurchaseOrderQty,
          dailyDemand: variant.dailySales.map((sale) => ({
            date: sale.date,
            unitsSold: sale.unitsSold,
            unitsReturned: sale.unitsReturned,
            netUnitsSold: sale.netUnitsSold,
            sellingPriceInr: Number(sale.sellingPriceInr),
            openingStock: sale.openingStock,
            closingStock: sale.closingStock,
          })),
          policy: {
            safetyStockMultiplier: policy.safetyStockMultiplier,
            targetDaysOfStock: policy.targetDaysOfStock,
            deadStockThreshold: policy.deadStockThreshold,
            lowStockThreshold: policy.lowStockThreshold,
            forecastPeriodDays: policy.forecastPeriodDays,
            desiredServiceLevel: policy.desiredServiceLevel,
          },
        });
        const recommendations = generateRecommendations(metrics);
        statusCounts.set(metrics.inventoryStatus, (statusCounts.get(metrics.inventoryStatus) ?? 0) + 1);
        recommendationCount += recommendations.length;

        await tx.inventoryMetricSnapshot.create({
          data: {
            skuVariantId: variant.id,
            calculatedAt,
            averageDailySales: metrics.averageDailySales,
            demandVariability: metrics.demandVariability,
            netUnitsSold: metrics.netUnitsSold,
            salesRevenueInr: metrics.salesRevenueInr,
            inventoryValueInr: metrics.inventoryValueInr,
            daysOfCover: metrics.daysOfCover,
            safetyStock: metrics.safetyStock,
            reorderPoint: metrics.reorderPoint,
            targetStockLevel: metrics.targetStockLevel,
            incomingPurchaseOrderQty: metrics.incomingPurchaseOrderQty,
            recommendedOrderQuantity: metrics.recommendedOrderQuantity,
            stockoutRisk: metrics.stockoutRisk,
            excessStockRisk: metrics.excessStockRisk,
            deadStock: metrics.deadStock,
            turnover: metrics.inventoryTurnover,
            sellThroughRate: metrics.sellThroughRate,
            returnRate: metrics.returnRate,
            lastSaleDate: metrics.lastSaleDate,
            daysSinceLastSale: metrics.daysSinceLastSale,
            movementClass: metrics.movementClass,
            inventoryStatus: metrics.inventoryStatus,
          },
        });
        await tx.reorderRecommendation.createMany({
          data: recommendations.map((recommendation) => ({
            skuVariantId: variant.id,
            severity: recommendation.severity,
            recommendationType: recommendation.recommendationType,
            recommendedAction: recommendation.recommendedAction,
            supportingReason: recommendation.supportingReason,
            relevantMetricsJson: JSON.stringify({ ...recommendation.relevantMetrics, movementClass: metrics.movementClass }),
            recommendedQuantity: recommendation.recommendedQuantity,
            generatedAt: calculatedAt,
          })),
        });
      }
    }, { timeout: 60_000 });
    logger.info({ processed: Math.min(offset + variants.length, totalSkus), totalSkus }, "Inventory calculation progress");
  }

  return { calculatedAt, asOfDate, totalSkus, recommendationCount, statusCounts: Object.fromEntries(statusCounts) };
}
