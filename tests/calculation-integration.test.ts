import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { calculateAndPersistInventory } from "@/server/inventory/calculation-service";

describe.skipIf(!process.env.DATABASE_URL)("inventory calculation persistence", () => {
  afterAll(() => db.$disconnect());

  it("calculates metrics and recommendations for every imported SKU", async () => {
    const result = await calculateAndPersistInventory();
    const [metricCount, recommendationCount] = await Promise.all([
      db.inventoryMetricSnapshot.count({ where: { calculatedAt: result.calculatedAt } }),
      db.reorderRecommendation.count({ where: { generatedAt: result.calculatedAt } }),
    ]);
    expect(result.totalSkus).toBe(500);
    expect(metricCount).toBe(500);
    expect(recommendationCount).toBeGreaterThanOrEqual(500);
    expect(Object.values(result.statusCounts).reduce((sum, count) => sum + count, 0)).toBe(500);
  }, 600_000);
});
