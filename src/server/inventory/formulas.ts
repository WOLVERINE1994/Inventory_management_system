import type { DailyDemandPoint, InventoryCalculationInput, InventoryMetrics } from "./types";

const DAY_MS = 86_400_000;

export function round(value: number, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

/** Population standard deviation: sqrt(sum((x - mean)^2) / N). */
export function populationStandardDeviation(values: number[]) {
  if (!values.length) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / values.length);
}

/** Acklam approximation of the standard normal inverse CDF. */
export function serviceFactor(serviceLevel: number) {
  if (!(serviceLevel > 0 && serviceLevel < 1)) throw new Error("Desired service level must be between 0 and 1.");
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
  const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
  const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
  const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const low = 0.02425;
  const high = 1 - low;
  if (serviceLevel < low) {
    const q = Math.sqrt(-2 * Math.log(serviceLevel));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (serviceLevel > high) {
    const q = Math.sqrt(-2 * Math.log(1 - serviceLevel));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = serviceLevel - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export function safetyStock(demandVariability: number, leadDays: number, desiredServiceLevel: number, multiplier: number) {
  return Math.max(0, Math.ceil(serviceFactor(desiredServiceLevel) * multiplier * demandVariability * Math.sqrt(leadDays)));
}

export function reorderPoint(averageDailySales: number, leadDays: number, safetyStockUnits: number) {
  return Math.max(0, Math.ceil(averageDailySales * leadDays + safetyStockUnits));
}

export function recommendedOrderQuantity(targetStock: number, currentStock: number, incomingQuantity: number) {
  return Math.max(0, Math.ceil(targetStock - currentStock - incomingQuantity));
}

function sumForWindow(points: DailyDemandPoint[], fromExclusive: Date, toInclusive: Date) {
  return points.reduce((sum, point) => point.date > fromExclusive && point.date <= toInclusive ? sum + point.netUnitsSold : sum, 0);
}

export function calculateInventoryMetrics(input: InventoryCalculationInput): InventoryMetrics {
  const sorted = input.dailyDemand.toSorted((left, right) => left.date.getTime() - right.date.getTime());
  const dailyNet = sorted.map((point) => point.netUnitsSold);
  const grossUnitsSold = sorted.reduce((sum, point) => sum + point.unitsSold, 0);
  const unitsReturned = sorted.reduce((sum, point) => sum + point.unitsReturned, 0);
  const netUnitsSold = sorted.reduce((sum, point) => sum + point.netUnitsSold, 0);
  const salesRevenueInr = sorted.reduce((sum, point) => sum + point.netUnitsSold * point.sellingPriceInr, 0);
  const averageDailySales = mean(dailyNet);
  const demandVariability = populationStandardDeviation(dailyNet);
  const safetyStockUnits = safetyStock(demandVariability, input.supplierLeadDays, input.policy.desiredServiceLevel, input.policy.safetyStockMultiplier);
  const reorderPointUnits = reorderPoint(averageDailySales, input.supplierLeadDays, safetyStockUnits);
  const targetStockLevel = Math.ceil(averageDailySales * input.policy.targetDaysOfStock + safetyStockUnits);
  const recommendedQuantity = recommendedOrderQuantity(targetStockLevel, input.currentStock, input.incomingPurchaseOrderQty);
  const inventoryValueInr = input.currentStock * input.unitCostInr;
  const daysOfCover = averageDailySales > 0 ? input.currentStock / averageDailySales : null;
  const averageInventoryUnits = mean(sorted.map((point) => (point.openingStock + point.closingStock) / 2));
  const averageInventoryValue = averageInventoryUnits * input.unitCostInr;
  const inventoryTurnover = averageInventoryValue > 0 ? netUnitsSold * input.unitCostInr / averageInventoryValue : null;
  const sellThroughRate = netUnitsSold + input.currentStock > 0 ? netUnitsSold / (netUnitsSold + input.currentStock) : null;
  const returnRate = grossUnitsSold > 0 ? unitsReturned / grossUnitsSold : null;
  const lastSaleDate = sorted.toReversed().find((point) => point.netUnitsSold > 0)?.date ?? null;
  const daysSinceLastSale = lastSaleDate ? Math.max(0, Math.floor((input.asOfDate.getTime() - lastSaleDate.getTime()) / DAY_MS)) : null;
  const deadStock = lastSaleDate === null || (daysSinceLastSale !== null && daysSinceLastSale >= input.policy.deadStockThreshold);
  const annualizedTurnover = inventoryTurnover === null || sorted.length === 0 ? null : inventoryTurnover * (365 / sorted.length);
  const movementClass = deadStock || averageDailySales === 0
    ? "NON_MOVING"
    : annualizedTurnover !== null && annualizedTurnover >= 12
      ? "FAST_MOVING"
      : annualizedTurnover !== null && annualizedTurnover >= 6
        ? "MEDIUM_MOVING"
        : "SLOW_MOVING";
  const inventoryStatus = input.currentStock === 0
    ? "STOCKOUT"
    : deadStock
      ? "DEAD_STOCK"
      : daysOfCover !== null && daysOfCover > input.policy.targetDaysOfStock * 2
        ? "EXCESS_STOCK"
        : input.currentStock <= reorderPointUnits || (daysOfCover !== null && daysOfCover <= input.supplierLeadDays)
          ? "REORDER_NOW"
          : daysOfCover !== null && daysOfCover <= input.policy.lowStockThreshold
            ? "LOW_STOCK"
            : "HEALTHY";
  const stockoutRisk = input.currentStock === 0 || input.currentStock <= reorderPointUnits
    ? "HIGH"
    : daysOfCover !== null && daysOfCover <= input.supplierLeadDays + input.policy.lowStockThreshold
      ? "MEDIUM"
      : "LOW";
  const excessStockRisk = daysOfCover !== null && daysOfCover >= input.policy.targetDaysOfStock * 2
    ? "HIGH"
    : daysOfCover !== null && daysOfCover >= input.policy.targetDaysOfStock * 1.5
      ? "MEDIUM"
      : "LOW";
  const recentBoundary = new Date(input.asOfDate.getTime() - 30 * DAY_MS);
  const previousBoundary = new Date(input.asOfDate.getTime() - 60 * DAY_MS);
  const recent30DayDemand = sumForWindow(sorted, recentBoundary, input.asOfDate);
  const previous30DayDemand = sumForWindow(sorted, previousBoundary, recentBoundary);
  const recentDemandChangePct = previous30DayDemand > 0 ? (recent30DayDemand - previous30DayDemand) / previous30DayDemand : null;

  return {
    sku: input.sku, asOfDate: input.asOfDate, currentStock: input.currentStock, grossUnitsSold, unitsReturned, netUnitsSold,
    salesRevenueInr: round(salesRevenueInr), averageDailySales: round(averageDailySales, 4), demandVariability: round(demandVariability, 4),
    inventoryValueInr: round(inventoryValueInr), daysOfCover: daysOfCover === null ? null : round(daysOfCover, 1),
    supplierLeadDays: input.supplierLeadDays, safetyStock: safetyStockUnits, reorderPoint: reorderPointUnits, targetStockLevel,
    incomingPurchaseOrderQty: input.incomingPurchaseOrderQty, recommendedOrderQuantity: recommendedQuantity, stockoutRisk,
    excessStockRisk, deadStock, inventoryTurnover: inventoryTurnover === null ? null : round(inventoryTurnover, 2),
    sellThroughRate: sellThroughRate === null ? null : round(sellThroughRate, 4), returnRate: returnRate === null ? null : round(returnRate, 4),
    lastSaleDate, daysSinceLastSale, movementClass, inventoryStatus, recent30DayDemand, previous30DayDemand,
    recentDemandChangePct: recentDemandChangePct === null ? null : round(recentDemandChangePct, 4), supplierOnTimeRate: input.supplierOnTimeRate,
  };
}
