export type DailyPoint = { date: Date; netUnitsSold: number };
export type ForecastResult = { horizonDays: number; predictedDemand: number; lowerBound: number; upperBound: number; mae: number; rmse: number; wape: number; method: string; parameters: Record<string, number | string> };

function predictNext(history: number[], offset: number) {
  const recent = history.slice(-28); if (!recent.length) return 0;
  const weighted = recent.reduce((sum,value,index)=>sum+value*(index+1),0) / recent.reduce((sum,_,index)=>sum+index+1,0);
  const weekdayValues = recent.filter((_,index)=>(history.length-recent.length+index)%7===(history.length+offset)%7);
  const weekly = weekdayValues.length ? weekdayValues.reduce((a,b)=>a+b,0)/weekdayValues.length : weighted;
  const latest14 = history.slice(-14); const prior14 = history.slice(-28,-14); const latestAvg=latest14.reduce((a,b)=>a+b,0)/Math.max(1,latest14.length); const priorAvg=prior14.reduce((a,b)=>a+b,0)/Math.max(1,prior14.length);
  const momentum = priorAvg > 0 ? Math.min(1.5,Math.max(0.6,latestAvg/priorAvg)) : 1;
  return Math.max(0, (weighted*0.45 + weekly*0.4 + latestAvg*0.15) * momentum);
}

export function forecastDemand(points: DailyPoint[], horizons=[7,30,90]): ForecastResult[] {
  const values=points.map(p=>Math.max(0,p.netUnitsSold)); const split=Math.max(28,values.length-30); const train=values.slice(0,split); const test=values.slice(split); const rolling=[...train]; const errors:number[]=[]; let actualTotal=0;
  test.forEach((actual,i)=>{const predicted=predictNext(rolling,i);errors.push(predicted-actual);actualTotal+=actual;rolling.push(actual)});
  const mae=errors.reduce((s,e)=>s+Math.abs(e),0)/Math.max(1,errors.length); const rmse=Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/Math.max(1,errors.length)); const wape=errors.reduce((s,e)=>s+Math.abs(e),0)/Math.max(1,actualTotal);
  return horizons.map(horizonDays=>{const simulation=[...values];let total=0;for(let i=0;i<horizonDays;i++){const next=predictNext(simulation,i);total+=next;simulation.push(next)}const uncertainty=1.65*rmse*Math.sqrt(horizonDays);return {horizonDays,predictedDemand:Math.round(total*10)/10,lowerBound:Math.max(0,Math.round((total-uncertainty)*10)/10),upperBound:Math.round((total+uncertainty)*10)/10,mae,rmse,wape,method:"HYBRID_WEIGHTED_WEEKLY",parameters:{trainingDays:split,testDays:test.length,lookbackDays:28,weeklyWeight:0.4,momentum:"14d_vs_previous_14d"}}});
}
