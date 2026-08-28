import type { Prisma } from "@prisma/client";
import { db } from "@/server/db/client";
import { forecastDemand } from "@/server/forecasting/service";

export async function generateIntelligence() {
  const variants = await db.skuVariant.findMany({
    include: {
      dailySales: { orderBy: { date: "asc" } },
      metricSnapshots: { orderBy: { calculatedAt: "desc" }, take: 1 },
      inventorySnapshots: { orderBy: { snapshotDate: "desc" }, take: 1 },
      supplier: true,
    },
  });
  const generatedAt = new Date();
  const forecastRows: Prisma.DemandForecastCreateManyInput[] = [];
  const alertRows: Prisma.InventoryAlertCreateManyInput[] = [];

  for (const variant of variants) {
    const metric = variant.metricSnapshots[0];
    const stock = variant.inventorySnapshots[0]?.currentStock ?? 0;
    if (!metric) continue;
    const results = forecastDemand(variant.dailySales.map((sale) => ({ date: sale.date, netUnitsSold: sale.netUnitsSold })));

    for (const forecast of results) {
      forecastRows.push({
        skuVariantId: variant.id, generatedAt,
        forecastDate: new Date(generatedAt.getTime() + forecast.horizonDays * 86_400_000),
        horizonDays: forecast.horizonDays, method: forecast.method, predictedDemand: forecast.predictedDemand,
        lowerBound: forecast.lowerBound, upperBound: forecast.upperBound, mae: forecast.mae, rmse: forecast.rmse,
        wape: forecast.wape, parametersJson: JSON.stringify(forecast.parameters),
      });
    }

    const forecast30 = results.find((result) => result.horizonDays === 30)!;
    const candidates: Array<{ type: string; severity: string; title: string; message: string }> = [];
    if (stock === 0) candidates.push({ type: "OUT_OF_STOCK", severity: "CRITICAL", title: "Out of stock", message: `${variant.externalSku} has no stock available.` });
    else if (metric.inventoryStatus === "REORDER_NOW") candidates.push({ type: "REORDER_REQUIRED", severity: "HIGH", title: "Reorder required", message: `Order ${metric.recommendedOrderQuantity} units; current cover is ${metric.daysOfCover?.toFixed(1) ?? "unknown"} days.` });
    else if (metric.inventoryStatus === "LOW_STOCK") candidates.push({ type: "LOW_STOCK", severity: "MEDIUM", title: "Low stock", message: `${variant.externalSku} is below its monitoring threshold.` });
    if (forecast30.predictedDemand > stock) candidates.push({ type: "FORECASTED_STOCKOUT", severity: "HIGH", title: "Forecasted stockout", message: `30-day demand is ${Math.ceil(forecast30.predictedDemand)} units against ${stock} on hand.` });
    if (metric.inventoryStatus === "EXCESS_STOCK") candidates.push({ type: "EXCESS_STOCK", severity: "MEDIUM", title: "Excess inventory", message: `Stock cover exceeds the target for ${variant.externalSku}.` });
    if (metric.deadStock) candidates.push({ type: "DEAD_STOCK", severity: "HIGH", title: "Dead stock", message: `No qualifying recent demand for ${metric.daysSinceLastSale ?? "many"} days.` });
    if ((metric.returnRate ?? 0) >= 0.1) candidates.push({ type: "HIGH_RETURN_RATE", severity: "MEDIUM", title: "High return rate", message: `Return rate is ${((metric.returnRate ?? 0) * 100).toFixed(1)}%.` });
    if ((variant.supplier.onTimeDeliveryRate ?? 1) < 0.92) candidates.push({ type: "SUPPLIER_DELAY_RISK", severity: "MEDIUM", title: "Supplier delay risk", message: `${variant.supplier.name} delivers ${(variant.supplier.onTimeDeliveryRate! * 100).toFixed(0)}% on time.` });

    for (const alert of candidates) {
      alertRows.push({
        skuVariantId: variant.id, alertType: alert.type, severity: alert.severity, title: alert.title,
        message: alert.message,
        metricsJson: JSON.stringify({ stock, forecast30: forecast30.predictedDemand, daysOfCover: metric.daysOfCover, recommendedQuantity: metric.recommendedOrderQuantity }),
        generatedAt,
      });
    }
  }

  await db.$transaction(async (tx) => {
    await tx.demandForecast.deleteMany();
    await tx.inventoryAlert.deleteMany({ where: { status: "NEW" } });
    await tx.demandForecast.createMany({ data: forecastRows });
    await tx.inventoryAlert.createMany({ data: alertRows });
  }, { timeout: 120_000, maxWait: 30_000 });

  return { skus: variants.length, forecasts: forecastRows.length, alerts: alertRows.length, generatedAt };
}
