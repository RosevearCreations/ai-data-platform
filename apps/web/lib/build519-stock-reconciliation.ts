export const BUILD519_EVENT="inventory.procurement.summary";
export type Summary={
  purpose:"OPERATIONS_SUMMARY"; companyId:string; version:number;
  currency:"CAD"|"USD"; subtotalMinor:number; taxMinor:number; creditMinor:number; totalMinor:number;
  stockRef:string; sku:string; locationRef:string; opening:number; received:number; issued:number; closing:number;
 reserved:number; reorderPoint:number; ordered:number; purchaseRef:string|null; supplierRef:string|null; unitMinor:number;
};
const fields=["purpose","companyId","version","currency","subtotalMinor","taxMinor","creditMinor","totalMinor","stockRef","sku","locationRef","opening","received","issued","closing","reserved","reorderPoint","ordered","purchaseRef","supplierRef","unitMinor"] as const;
const uint=(x:unknown,max=100000000000):x is number=>typeof x==="number" && Number.isSafeInteger(x) && x>=0 && x<=max;
const oneOf=(x:unknown,values:string[])=>typeof x==="string" && values.includes(x);
const id=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
export type SourceRow={source:string;workspaceId:string;tenantId:string;environment:"production"|"nonproduction";eventId:string;receiptId:string;observedAt:string;payload:unknown};

function parse(value:unknown,tenant:string):Summary|null{
  if(!value || typeof value!=="object" || Array.isArray(value)) return null;
  const x=value as Record<string,unknown>;
  if(Object.keys(x).length!==fields.length || !fields.every(k=>Object.hasOwn(x,k))) return null;
  return x.purpose==="OPERATIONS_SUMMARY" && x.companyId===tenant && id(x.stockRef) &&
    uint(x.version,Number.MAX_SAFE_INTEGER) && x.version>0 && oneOf(x.currency,["CAD","USD"]) &&
    uint(x.subtotalMinor) && uint(x.taxMinor) && uint(x.creditMinor) && uint(x.totalMinor) &&
    id(x.sku) && id(x.locationRef) && (x.purchaseRef===null || id(x.purchaseRef)) && (x.supplierRef===null || id(x.supplierRef)) &&
    [x.opening,x.received,x.issued,x.closing,x.reserved,x.reorderPoint,x.ordered,x.unitMinor].every(v=>uint(v,10000000)) ? value as Summary : null;
}
const fingerprint=(s:Summary)=>JSON.stringify(fields.map(k=>s[k]));
export function reconcileBuild519(input:readonly SourceRow[],now=Date.now(),windowTruncated=false){
 let excluded=0,duplicates=0;const grouped=new Map<string,{r:SourceRow;s:Summary}[]>(),seen=new Map<string,{fingerprint:string;group:string}>(),conflicts=new Set<string>();
 for(const r of input){
  const s=parse(r.payload,r.tenantId),t=Date.parse(r.observedAt);
  if(!["icamp","yard-workers","devilndove","rosiedazzlers"].includes(r.source)||!s||!id(r.workspaceId)||!id(r.tenantId)||!id(r.eventId)||!id(r.receiptId)||!["production","nonproduction"].includes(r.environment)||!Number.isFinite(t)||t>now||t<now-30*86400000){excluded++;continue;}
  const scope=[r.source,r.workspaceId,r.tenantId,r.environment],group=JSON.stringify([...scope,s.stockRef]),event=JSON.stringify([...scope,r.eventId]),fp=fingerprint(s);
  const old=seen.get(event);if(old){if(old.fingerprint===fp)duplicates++;else{conflicts.add(group);conflicts.add(old.group);if(!grouped.has(group))grouped.set(group,[{r,s}]);}continue;}
  seen.set(event,{fingerprint:fp,group});grouped.set(group,[...(grouped.get(group)??[]),{r,s}]);
 }
 const rows=[...grouped].map(([key,values])=>{
  values.sort((a,b)=>b.s.version-a.s.version||Date.parse(b.r.observedAt)-Date.parse(a.r.observedAt));
  const {r,s}=values[0],issues:string[]=[];const versions=new Map<number,string>();
  for(const v of values){const fp=fingerprint(v.s),old=versions.get(v.s.version);if(old&&old!==fp)conflicts.add(key);versions.set(v.s.version,fp);}
  if(conflicts.has(key))issues.push("CONFLICTING_SOURCE_EVIDENCE");

  if(values.some(v=>v.s.sku!==s.sku || v.s.locationRef!==s.locationRef || v.s.currency!==s.currency)) issues.push("Source identity changed");
  if(s.subtotalMinor+s.taxMinor-s.creditMinor!==s.totalMinor) issues.push("Order total mismatch");
  if(s.opening+s.received-s.issued!==s.closing) issues.push("Stock ledger imbalance");
    if(s.reserved>s.closing) issues.push("Reservations exceed stock");
    if(s.received>s.ordered) issues.push("Excess delivery");
    if(s.ordered && (!s.purchaseRef || !s.supplierRef)) issues.push("Missing purchase or supplier reference");
    if(!s.ordered && (s.purchaseRef || s.supplierRef || s.unitMinor || s.taxMinor || s.creditMinor)) issues.push("Unexpected purchase details");
    if(s.ordered*s.unitMinor!==s.subtotalMinor) issues.push("Purchase amount mismatch");
  return {key,source:r.source,tenantId:r.tenantId,workspaceId:r.workspaceId,environment:r.environment,observedAt:r.observedAt,receiptId:r.receiptId,eventId:r.eventId,summary:s,issues};
 });
 const results=rows.map(r=>({...r,state:r.issues.length?"Exception":windowTruncated||excluded?"Incomplete window":!r.summary.ordered?"No purchase order":r.summary.received===r.summary.ordered?"Reported complete":"Awaiting delivery"}));
 return {rows:results,excluded,duplicates,windowTruncated,exceptions:results.filter(r=>r.issues.length).length,
   sourceReportedComplete:results.filter(r=>r.state==="Reported complete").length,independentlyAccepted:0};
}
