import type { InventoryMetrics, RecommendationDraft } from "@/server/inventory/types";

const pct = (value: number | null) => value === null ? "not available" : `${Math.round(value * 100)}%`;
const days = (value: number | null) => value === null ? "no measurable cover" : `approximately ${Math.round(value)} days of cover`;

export function generateRecommendations(metrics: InventoryMetrics): RecommendationDraft[] {
  const recommendations: RecommendationDraft[] = [];
  const baseMetrics = {
    currentStock: metrics.currentStock,
    averageDailySales: metrics.averageDailySales,
    daysOfCover: metrics.daysOfCover,
    leadDays: metrics.supplierLeadDays,
    safetyStock: metrics.safetyStock,
    reorderPoint: metrics.reorderPoint,
    recommendedQuantity: metrics.recommendedOrderQuantity,
  };

  if (metrics.inventoryStatus === "STOCKOUT") {
    recommendations.push({
      severity: "CRITICAL",
      recommendationType: "OUT_OF_STOCK",
      recommendedAction: `Approve a draft order for ${metrics.recommendedOrderQuantity} units of ${metrics.sku}.`,
      supportingReason: `The SKU is out of stock and recent demand averages ${metrics.averageDailySales.toFixed(2)} units per day. The supplier lead time is ${metrics.supplierLeadDays} days.`,
      relevantMetrics: baseMetrics,
      recommendedQuantity: metrics.recommendedOrderQuantity,
    });
  } else if (metrics.inventoryStatus === "REORDER_NOW") {
    recommendations.push({
      severity: "CRITICAL",
      recommendationType: "REORDER_REQUIRED",
      recommendedAction: `Reorder ${metrics.recommendedOrderQuantity} units of ${metrics.sku}.`,
      supportingReason: `Current stock provides ${days(metrics.daysOfCover)}, while delivery takes ${metrics.supplierLeadDays} days. The calculated reorder point is ${metrics.reorderPoint} units.`,
      relevantMetrics: baseMetrics,
      recommendedQuantity: metrics.recommendedOrderQuantity,
    });
  } else if (metrics.inventoryStatus === "LOW_STOCK") {
    recommendations.push({
      severity: "WARNING",
      recommendationType: "LOW_STOCK_MONITOR",
      recommendedAction: `Review ${metrics.sku} for the next purchase cycle; the current suggested order is ${metrics.recommendedOrderQuantity} units.`,
      supportingReason: `Stock is above the reorder point but provides only ${days(metrics.daysOfCover)}.`,
      relevantMetrics: baseMetrics,
      recommendedQuantity: metrics.recommendedOrderQuantity,
    });
  }

  if (metrics.inventoryStatus === "EXCESS_STOCK") {
    recommendations.push({
      severity: "WARNING",
      recommendationType: "EXCESS_STOCK",
      recommendedAction: `Do not reorder ${metrics.sku}; review a promotion or stock transfer.`,
      supportingReason: `The SKU has ${days(metrics.daysOfCover)}, above the target stock window, and is holding ₹${Math.round(metrics.inventoryValueInr).toLocaleString("en-IN")} in inventory.`,
      relevantMetrics: { ...baseMetrics, inventoryValueInr: metrics.inventoryValueInr, excessStockRisk: metrics.excessStockRisk },
      recommendedQuantity: 0,
    });
  }

  if (metrics.deadStock) {
    recommendations.push({
      severity: "CRITICAL",
      recommendationType: "DEAD_STOCK",
      recommendedAction: `Do not reorder ${metrics.sku}; consider transferring stock, bundling it, or offering a promotion.`,
      supportingReason: metrics.daysSinceLastSale === null
        ? "No sale was recorded during the analysis period."
        : `The SKU has not sold for ${metrics.daysSinceLastSale} days.`,
      relevantMetrics: { ...baseMetrics, daysSinceLastSale: metrics.daysSinceLastSale, inventoryValueInr: metrics.inventoryValueInr },
      recommendedQuantity: 0,
    });
  }

  if (metrics.recentDemandChangePct !== null && metrics.recentDemandChangePct >= 0.2) {
    recommendations.push({
      severity: "WARNING",
      recommendationType: "DEMAND_INCREASE",
      recommendedAction: `Review safety stock and purchasing frequency for ${metrics.sku}.`,
      supportingReason: `Demand increased by ${pct(metrics.recentDemandChangePct)} compared with the previous 30-day period.`,
      relevantMetrics: { recent30DayDemand: metrics.recent30DayDemand, previous30DayDemand: metrics.previous30DayDemand, changePct: metrics.recentDemandChangePct },
      recommendedQuantity: metrics.recommendedOrderQuantity,
    });
  }

  if (metrics.recentDemandChangePct !== null && metrics.recentDemandChangePct <= -0.2) {
    recommendations.push({
      severity: "WARNING",
      recommendationType: "DEMAND_DECREASE",
      recommendedAction: `Reduce near-term purchasing for ${metrics.sku} and monitor sell-through.`,
      supportingReason: `Demand decreased by ${pct(Math.abs(metrics.recentDemandChangePct))} compared with the previous 30-day period.`,
      relevantMetrics: { recent30DayDemand: metrics.recent30DayDemand, previous30DayDemand: metrics.previous30DayDemand, changePct: metrics.recentDemandChangePct },
      recommendedQuantity: 0,
    });
  }

  if (metrics.returnRate !== null && metrics.returnRate >= 0.1) {
    recommendations.push({
      severity: "WARNING",
      recommendationType: "HIGH_RETURN_RATE",
      recommendedAction: `Review quality, sizing, and return reasons for ${metrics.sku}.`,
      supportingReason: `The return rate is ${pct(metrics.returnRate)}, which is above the 10% review threshold.`,
      relevantMetrics: { returnRate: metrics.returnRate, grossUnitsSold: metrics.grossUnitsSold, unitsReturned: metrics.unitsReturned },
      recommendedQuantity: metrics.recommendedOrderQuantity,
    });
  }

  if (metrics.supplierOnTimeRate !== null && metrics.supplierOnTimeRate < 0.92) {
    recommendations.push({
      severity: metrics.stockoutRisk === "HIGH" ? "CRITICAL" : "WARNING",
      recommendationType: "SUPPLIER_DELAY_RISK",
      recommendedAction: `Order earlier or confirm availability with the supplier for ${metrics.sku}.`,
      supportingReason: `The supplier's on-time delivery rate is ${pct(metrics.supplierOnTimeRate)} and lead time is ${metrics.supplierLeadDays} days.`,
      relevantMetrics: { onTimeDeliveryRate: metrics.supplierOnTimeRate, leadDays: metrics.supplierLeadDays, stockoutRisk: metrics.stockoutRisk },
      recommendedQuantity: metrics.recommendedOrderQuantity,
    });
  }

  if (!recommendations.length) {
    recommendations.push({
      severity: "INFO",
      recommendationType: "HEALTHY_STOCK",
      recommendedAction: `No purchase action is required for ${metrics.sku}.`,
      supportingReason: `Inventory is healthy with ${days(metrics.daysOfCover)} and stock remains above the reorder point.`,
      relevantMetrics: baseMetrics,
      recommendedQuantity: 0,
    });
  }

  return recommendations;
}
