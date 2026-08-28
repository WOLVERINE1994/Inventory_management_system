import { describe, expect, it } from "vitest";
import { calculateInventoryMetrics, populationStandardDeviation, recommendedOrderQuantity, reorderPoint, safetyStock, serviceFactor } from "@/server/inventory/formulas";
import type { InventoryCalculationInput } from "@/server/inventory/types";

const date = (day: number) => new Date(Date.UTC(2026, 7, day));
const policy = {
  safetyStockMultiplier: 1,
  targetDaysOfStock: 30,
  deadStockThreshold: 90,
  lowStockThreshold: 14,
  forecastPeriodDays: 30,
  desiredServiceLevel: 0.95,
};

function input(overrides: Partial<InventoryCalculationInput> = {}): InventoryCalculationInput {
  return {
    sku: "HOS-TEST",
    asOfDate: date(27),
    currentStock: 5,
    unitCostInr: 100,
    supplierLeadDays: 7,
    supplierOnTimeRate: 0.96,
    incomingPurchaseOrderQty: 0,
    policy,
    dailyDemand: Array.from({ length: 30 }, (_, index) => ({
      date: new Date(Date.UTC(2026, 6, 29 + index)),
      unitsSold: 2,
      unitsReturned: 0,
      netUnitsSold: 2,
      sellingPriceInr: 200,
      openingStock: 100 - index * 2,
      closingStock: 98 - index * 2,
    })),
    ...overrides,
  };
}

describe("inventory formulas", () => {
  it("calculates variability, service factor, safety stock, and reorder point transparently", () => {
    expect(populationStandardDeviation([0, 2, 4])).toBeCloseTo(1.633, 3);
    expect(serviceFactor(0.95)).toBeCloseTo(1.6449, 3);
    expect(safetyStock(populationStandardDeviation([0, 2, 4]), 9, 0.95, 1)).toBe(9);
    expect(reorderPoint(2, 9, 9)).toBe(27);
  });

  it("never recommends a negative order", () => {
    expect(recommendedOrderQuantity(50, 60, 20)).toBe(0);
  });

  it("classifies a low-cover SKU as reorder now", () => {
    const metrics = calculateInventoryMetrics(input());
    expect(metrics.averageDailySales).toBe(2);
    expect(metrics.reorderPoint).toBe(14);
    expect(metrics.recommendedOrderQuantity).toBe(55);
    expect(metrics.inventoryStatus).toBe("REORDER_NOW");
    expect(metrics.stockoutRisk).toBe("HIGH");
  });

  it("represents zero demand as no measurable cover and non-moving stock", () => {
    const dailyDemand = input().dailyDemand.map((point) => ({ ...point, unitsSold: 0, netUnitsSold: 0 }));
    const metrics = calculateInventoryMetrics(input({ currentStock: 40, dailyDemand }));
    expect(metrics.daysOfCover).toBeNull();
    expect(metrics.deadStock).toBe(true);
    expect(metrics.movementClass).toBe("NON_MOVING");
    expect(metrics.inventoryStatus).toBe("DEAD_STOCK");
    expect(metrics.recommendedOrderQuantity).toBe(0);
  });
});
