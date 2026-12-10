"use client";
import {useState} from "react";
import {planProcurement,type ProcurementInput} from "@/lib/build498-procurement";
const fields=[["onHand","On-hand units"],["committed","Committed units"],["incoming","Confirmed incoming units"],["dailyDemand","Daily demand units"],["leadDays","Supplier lead time (days)"],["bufferDays","Safety buffer (days)"],["packSize","Supplier pack size"],["unitCostCents","Unit purchase cost (CAD cents)"]] as const;
export default function ProcurementPlanner(){
 const [values,setValues]=useState<Record<string,string>>({});
 let result:ReturnType<typeof planProcurement>|null=null;
 if(fields.every(([key])=>/^\d{1,7}$/.test(values[key]??""))){try{result=planProcurement(Object.fromEntries(fields.map(([key])=>[key,Number(values[key])])) as ProcurementInput);}catch{/* invalid input remains uncalculated */}}
 return <section className="reviewQueue"><h2>Build 498 · Procurement planning</h2><p>Private unsaved scenario for one stock item in a single consistent unit of measure. Enter confirmed stock and inbound amounts; inbound timing is not assumed to be guaranteed. No purchase order is created.</p><div className="reviewBatchList">{fields.map(([key,label])=><label key={key}>{label}<input inputMode="numeric" value={values[key]??""} onChange={e=>setValues(v=>({...v,[key]:e.target.value}))}/></label>)}</div>{result?<article className="reviewBatchSummary"><p>Available: {result.available} · Projected including incoming: {result.projected} · Target stock: {result.target}</p><p>Suggested order: {result.order} units · Estimated cost: {(result.estimatedCostCents/100).toFixed(2)} CAD</p><p>Days of current cover: {result.daysCover===null?"Not applicable":result.daysCover.toFixed(1)} · Lead-time risk: {result.leadTimeRisk?"YES — confirm inbound arrival":"No projected shortage before lead time"}</p></article>:<p>Enter valid whole-number values in every field. Pack size must be positive; lead and buffer days must not exceed 365.</p>}</section>;
}
