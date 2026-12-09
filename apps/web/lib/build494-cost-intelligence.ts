import type {CapacityPlanningModel} from "./capacity-planning";
type Rate={cadPerGiB:number;cadPerProviderUnit:number;cadPerThousandEvents:number};
export function parseCapacityRate(value:string|undefined):number|null{
 if(!value||!/^\d{1,6}(\.\d{1,6})?$/.test(value))return null;
 const n=Number(value);return Number.isFinite(n)&&n>=0?n:null;
}
export function build494CostScenario(model:CapacityPlanningModel,rates:Partial<Rate>){
 const valid=(n:number|undefined):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
 const metrics=[
 {label:"Storage footprint",current:model.totals.storageBytes/1073741824,forecast:model.forecastTotals.storageBytes/1073741824,rate:rates.cadPerGiB,unit:"GiB"},
 {label:"Provider usage",current:model.totals.providerUnits,forecast:model.forecastTotals.providerUnits,rate:rates.cadPerProviderUnit,unit:"unit"},
 {label:"Integration volume",current:model.totals.integrationEvents/1000,forecast:model.forecastTotals.integrationEvents/1000,rate:rates.cadPerThousandEvents,unit:"1,000 events"}
 ].map(m=>{const rate=m.rate;const priced=valid(rate)&&Number.isFinite(m.current)&&Number.isFinite(m.forecast)&&m.current>=0&&m.forecast>=0;return {...m,rate:valid(rate)?rate:null,currentCost:priced?Math.round(m.current*rate*100)/100:null,forecastCost:priced?Math.round(m.forecast*rate*100)/100:null};});
 const complete=metrics.every(m=>m.forecastCost!==null);
 return {build:494,currency:"CAD",metrics,complete,forecastTotal:complete?Math.round(metrics.reduce((s,m)=>s+(m.forecastCost??0),0)*100)/100:null,actualBillingImported:false,period:"recorded usage basis; not a monthly bill",automaticPurchasing:false};
}
