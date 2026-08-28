import { db } from "../src/server/db/client";

async function main(){
 const [skus,daily,suppliers,metrics,forecasts,recommendations,alerts,drafts,imports,dateRange]=await Promise.all([
  db.skuVariant.count(),db.dailySale.count(),db.supplier.count(),db.inventoryMetricSnapshot.count(),db.demandForecast.count(),db.reorderRecommendation.count(),db.inventoryAlert.count(),db.purchaseOrder.count({where:{status:"DRAFT"}}),db.importBatch.count({where:{status:"SUCCESS"}}),db.dailySale.aggregate({_min:{date:true},_max:{date:true}}),
 ]);
 const latest=await db.inventoryMetricSnapshot.aggregate({_max:{calculatedAt:true}});const latestMetrics=latest._max.calculatedAt?await db.inventoryMetricSnapshot.count({where:{calculatedAt:latest._max.calculatedAt}}):0;
 const checks=[
  ["500 SKUs imported",skus===500,skus],["182,500 daily observations",daily===182500,daily],["8 suppliers",suppliers===8,suppliers],["Latest metrics cover every SKU",latestMetrics===skus,latestMetrics],["Forecast horizons cover every SKU",forecasts>=skus*3,forecasts],["Recommendations generated",recommendations>=500,recommendations],["Alerts generated",alerts>0,alerts],["Successful imports audited",imports>=2,imports],["Daily date range present",Boolean(dateRange._min.date&&dateRange._max.date),`${dateRange._min.date?.toISOString().slice(0,10)}..${dateRange._max.date?.toISOString().slice(0,10)}`],["Draft PO workflow exercised",drafts>0,drafts],["Metric history persisted",metrics>=skus,metrics],
 ] as const;
 for(const [name,pass,value] of checks)console.log(`${pass?"PASS":"FAIL"} | ${name} | ${value}`);if(checks.some(x=>!x[1]))process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
