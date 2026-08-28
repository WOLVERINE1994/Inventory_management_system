export type MovementClass = "FAST_MOVING" | "MEDIUM_MOVING" | "SLOW_MOVING" | "NON_MOVING";
export type InventoryStatus = "STOCKOUT" | "DEAD_STOCK" | "EXCESS_STOCK" | "REORDER_NOW" | "LOW_STOCK" | "HEALTHY";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type InventoryPolicyInput = {
  safetyStockMultiplier: number;
  targetDaysOfStock: number;
  deadStockThreshold: number;
  lowStockThreshold: number;
  forecastPeriodDays: number;
  desiredServiceLevel: number;
};

export type DailyDemandPoint = {
  date: Date;
  unitsSold: number;
  unitsReturned: number;
  netUnitsSold: number;
  sellingPriceInr: number;
  openingStock: number;
  closingStock: number;
};

export type InventoryCalculationInput = {
  sku: string;
  asOfDate: Date;
  currentStock: number;
  unitCostInr: number;
  supplierLeadDays: number;
  supplierOnTimeRate: number | null;
  incomingPurchaseOrderQty: number;
  dailyDemand: DailyDemandPoint[];
  policy: InventoryPolicyInput;
};

export type InventoryMetrics = {
  sku: string;
  asOfDate: Date;
  currentStock: number;
  grossUnitsSold: number;
  unitsReturned: number;
  netUnitsSold: number;
  salesRevenueInr: number;
  averageDailySales: number;
  demandVariability: number;
  inventoryValueInr: number;
  daysOfCover: number | null;
  supplierLeadDays: number;
  safetyStock: number;
  reorderPoint: number;
  targetStockLevel: number;
  incomingPurchaseOrderQty: number;
  recommendedOrderQuantity: number;
  stockoutRisk: RiskLevel;
  excessStockRisk: RiskLevel;
  deadStock: boolean;
  inventoryTurnover: number | null;
  sellThroughRate: number | null;
  returnRate: number | null;
  lastSaleDate: Date | null;
  daysSinceLastSale: number | null;
  movementClass: MovementClass;
  inventoryStatus: InventoryStatus;
  recent30DayDemand: number;
  previous30DayDemand: number;
  recentDemandChangePct: number | null;
  supplierOnTimeRate: number | null;
};

export type RecommendationDraft = {
  severity: "INFO" | "WARNING" | "CRITICAL";
  recommendationType: string;
  recommendedAction: string;
  supportingReason: string;
  relevantMetrics: Record<string, string | number | boolean | null>;
  recommendedQuantity: number;
};
