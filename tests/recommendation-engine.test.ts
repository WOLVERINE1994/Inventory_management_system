import { describe, expect, it } from "vitest";
import { calculateInventoryMetrics } from "@/server/inventory/formulas";
import { generateRecommendations } from "@/server/recommendations/engine";

const policy = { safetyStockMultiplier: 1, targetDaysOfStock: 30, deadStockThreshold: 90, lowStockThreshold: 14, forecastPeriodDays: 30, desiredServiceLevel: 0.95 };

function daily(units: number, count = 60) {
  return Array.from({ length: count }, (_, index) => ({
    date: new Date(Date.UTC(2026, 5, 29 + index)),
    unitsSold: units,
    unitsReturned: 0,
    netUnitsSold: units,
    sellingPriceInr: 200,
    openingStock: 200,
    closingStock: 200 - units,
  }));
}

describe("recommendation engine", () => {
  it("explains a required reorder with relevant quantities", () => {
    const metrics = calculateInventoryMetrics({ sku: "HOS-0008", asOfDate: new Date(Date.UTC(2026, 7, 27)), currentStock: 7, unitCostInr: 100, supplierLeadDays: 7, supplierOnTimeRate: 0.96, incomingPurchaseOrderQty: 0, dailyDemand: daily(1), policy });
    const recommendation = generateRecommendations(metrics).find((item) => item.recommendationType === "REORDER_REQUIRED");
    expect(recommendation).toBeDefined();
    expect(recommendation?.recommendedQuantity).toBeGreaterThan(0);
    expect(recommendation?.supportingReason).toContain("delivery takes 7 days");
  });

  it("blocks purchasing for dead stock", () => {
    const metrics = calculateInventoryMetrics({ sku: "HOS-DEAD", asOfDate: new Date(Date.UTC(2026, 7, 27)), currentStock: 80, unitCostInr: 100, supplierLeadDays: 7, supplierOnTimeRate: 0.96, incomingPurchaseOrderQty: 0, dailyDemand: daily(0, 120), policy });
    const recommendation = generateRecommendations(metrics).find((item) => item.recommendationType === "DEAD_STOCK");
    expect(recommendation?.recommendedQuantity).toBe(0);
    expect(recommendation?.recommendedAction).toContain("Do not reorder");
  });

  it("flags supplier delay risk using deterministic thresholds", () => {
    const metrics = calculateInventoryMetrics({ sku: "HOS-RISK", asOfDate: new Date(Date.UTC(2026, 7, 27)), currentStock: 100, unitCostInr: 100, supplierLeadDays: 12, supplierOnTimeRate: 0.9, incomingPurchaseOrderQty: 0, dailyDemand: daily(1), policy });
    expect(generateRecommendations(metrics).some((item) => item.recommendationType === "SUPPLIER_DELAY_RISK")).toBe(true);
  });
});
