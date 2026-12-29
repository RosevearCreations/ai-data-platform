export const BUILD518_EVENT="rosiedazzlers.booking.handover.summary";
export type Summary={
  purpose:"OPERATIONS_SUMMARY"; companyId:string; version:number;
  currency:"CAD"|"USD"; subtotalMinor:number; taxMinor:number; creditMinor:number; totalMinor:number;
  bookingId:string; vehicleRef:string; handoverRef:string|null; accepted:boolean;
 status:"booked"|"in_service"|"handed_over"|"cancelled";
 startUtc:string; endUtc:string; depositMinor:number; additionalPaidMinor:number; refundedMinor:number; balanceMinor:number;
};
const fields=["purpose","companyId","version","currency","subtotalMinor","taxMinor","creditMinor","totalMinor","bookingId","vehicleRef","handoverRef","accepted","status","startUtc","endUtc","depositMinor","additionalPaidMinor","refundedMinor","balanceMinor"] as const;
const uint=(x:unknown,max=100000000000):x is number=>typeof x==="number" && Number.isSafeInteger(x) && x>=0 && x<=max;
const oneOf=(x:unknown,values:string[])=>typeof x==="string" && values.includes(x);
const id=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
export type SourceRow={workspaceId:string;tenantId:string;environment:"production"|"nonproduction";eventId:string;receiptId:string;observedAt:string;payload:unknown};

function parse(value:unknown,tenant:string):Summary|null{
  if(!value || typeof value!=="object" || Array.isArray(value)) return null;
  const x=value as Record<string,unknown>;
  if(Object.keys(x).length!==fields.length || !fields.every(k=>Object.hasOwn(x,k))) return null;
  return x.purpose==="OPERATIONS_SUMMARY" && x.companyId===tenant && id(x.bookingId) &&
    uint(x.version,Number.MAX_SAFE_INTEGER) && x.version>0 && oneOf(x.currency,["CAD","USD"]) &&
    uint(x.subtotalMinor) && uint(x.taxMinor) && uint(x.creditMinor) && uint(x.totalMinor) &&
    id(x.vehicleRef) && (x.handoverRef===null || id(x.handoverRef)) && typeof x.accepted==="boolean" &&
    oneOf(x.status,["booked","in_service","handed_over","cancelled"]) &&
    [x.startUtc,x.endUtc].every(t=>typeof t==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(t) && Number.isFinite(Date.parse(t)) && new Date(t).toISOString()===t) &&
    uint(x.depositMinor) && uint(x.additionalPaidMinor) && uint(x.refundedMinor) && uint(x.balanceMinor) ? value as Summary : null;
}
const fingerprint=(s:Summary)=>JSON.stringify(fields.map(k=>s[k]));
export function reconcileBuild518(input:readonly SourceRow[],now=Date.now(),windowTruncated=false){
 let excluded=0,duplicates=0;const grouped=new Map<string,{r:SourceRow;s:Summary}[]>(),seen=new Map<string,{fingerprint:string;group:string}>(),conflicts=new Set<string>();
 for(const r of input){
  const s=parse(r.payload,r.tenantId),t=Date.parse(r.observedAt);
  if(!s||!id(r.workspaceId)||!id(r.tenantId)||!id(r.eventId)||!id(r.receiptId)||!["production","nonproduction"].includes(r.environment)||!Number.isFinite(t)||t>now||t<now-30*86400000){excluded++;continue;}
  const scope=[r.workspaceId,r.tenantId,r.environment],group=JSON.stringify([...scope,s.bookingId]),event=JSON.stringify([...scope,r.eventId]),fp=fingerprint(s);
  const old=seen.get(event);if(old){if(old.fingerprint===fp)duplicates++;else{conflicts.add(group);conflicts.add(old.group);if(!grouped.has(group))grouped.set(group,[{r,s}]);}continue;}
  seen.set(event,{fingerprint:fp,group});grouped.set(group,[...(grouped.get(group)??[]),{r,s}]);
 }
 const rows=[...grouped].map(([key,values])=>{
  values.sort((a,b)=>b.s.version-a.s.version||Date.parse(b.r.observedAt)-Date.parse(a.r.observedAt));
  const {r,s}=values[0],issues:string[]=[];const versions=new Map<number,string>();
  for(const v of values){const fp=fingerprint(v.s),old=versions.get(v.s.version);if(old&&old!==fp)conflicts.add(key);versions.set(v.s.version,fp);}
  if(conflicts.has(key))issues.push("CONFLICTING_SOURCE_EVIDENCE");

  if(values.some(v=>v.s.vehicleRef!==s.vehicleRef || v.s.currency!==s.currency)) issues.push("Source identity changed");
  if(s.subtotalMinor+s.taxMinor-s.creditMinor!==s.totalMinor) issues.push("Order total mismatch");
  if(Date.parse(s.startUtc)>=Date.parse(s.endUtc)) issues.push("Invalid booking interval");
    if(s.status==="handed_over"){
      if(!s.accepted || !s.handoverRef) issues.push("Handover evidence missing");
      if(Date.parse(s.startUtc)>Date.parse(r.observedAt)) issues.push("Handover before booking start");
    } else if(s.accepted || s.handoverRef) issues.push("Unexpected handover details");
    const paid=s.depositMinor+s.additionalPaidMinor;
    if(s.refundedMinor>paid) issues.push("Refund exceeds payments");
    if(s.totalMinor-paid+s.refundedMinor!==s.balanceMinor) issues.push("Balance mismatch");
  return {key,tenantId:r.tenantId,workspaceId:r.workspaceId,environment:r.environment,observedAt:r.observedAt,receiptId:r.receiptId,eventId:r.eventId,summary:s,issues};
 });
 // A single handover cannot independently substantiate multiple bookings in one scope.
 const handovers=new Map<string,string[]>();
 for(const row of rows){
   if(!row.summary.handoverRef) continue;
   const key=JSON.stringify([row.workspaceId,row.tenantId,row.environment,row.summary.handoverRef]);
   const previous=handovers.get(key);
   if(previous){
     if(!previous.includes("Shared handover reference")) previous.push("Shared handover reference");
     row.issues.push("Shared handover reference");
   }else handovers.set(key,row.issues);
 }
 const results=rows.map(r=>({...r,state:r.issues.length?"Exception":windowTruncated||excluded?"Incomplete window":r.summary.status==="handed_over" && r.summary.balanceMinor===0?"Reported complete":"Open or cancelled"}));
 return {rows:results,excluded,duplicates,windowTruncated,exceptions:results.filter(r=>r.issues.length).length,
   sourceReportedComplete:results.filter(r=>r.state==="Reported complete").length,independentlyAccepted:0};
}
