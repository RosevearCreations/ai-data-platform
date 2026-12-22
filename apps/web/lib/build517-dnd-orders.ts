export const BUILD517_EVENT="devilndove.order.inventory.summary";
export type Summary={
  purpose:"OPERATIONS_SUMMARY"; companyId:string; version:number;
  currency:"CAD"|"USD"; subtotalMinor:number; taxMinor:number; creditMinor:number; totalMinor:number;
  orderId:string; sku:string; commissionRef:string|null; approved:boolean;
 status:"pending"|"in_progress"|"fulfilled"|"cancelled";
 quantity:number; reserved:number; issued:number; onHand:number; unitMinor:number;
};
const fields=["purpose","companyId","version","currency","subtotalMinor","taxMinor","creditMinor","totalMinor","orderId","sku","commissionRef","approved","status","quantity","reserved","issued","onHand","unitMinor"] as const;
const uint=(x:unknown,max=100000000000):x is number=>typeof x==="number" && Number.isSafeInteger(x) && x>=0 && x<=max;
const oneOf=(x:unknown,values:string[])=>typeof x==="string" && values.includes(x);
const id=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
export type SourceRow={workspaceId:string;tenantId:string;environment:"production"|"nonproduction";eventId:string;receiptId:string;observedAt:string;payload:unknown};

function parse(value:unknown,tenant:string):Summary|null{
  if(!value || typeof value!=="object" || Array.isArray(value)) return null;
  const x=value as Record<string,unknown>;
  if(Object.keys(x).length!==fields.length || !fields.every(k=>Object.hasOwn(x,k))) return null;
  return x.purpose==="OPERATIONS_SUMMARY" && x.companyId===tenant && id(x.orderId) &&
    uint(x.version,Number.MAX_SAFE_INTEGER) && x.version>0 && oneOf(x.currency,["CAD","USD"]) &&
    uint(x.subtotalMinor) && uint(x.taxMinor) && uint(x.creditMinor) && uint(x.totalMinor) &&
    id(x.sku) && (x.commissionRef===null || id(x.commissionRef)) && typeof x.approved==="boolean" &&
    oneOf(x.status,["pending","in_progress","fulfilled","cancelled"]) &&
    uint(x.quantity,10000) && x.quantity>0 && uint(x.reserved) && uint(x.issued) && uint(x.onHand) && uint(x.unitMinor,100000000) ? value as Summary : null;
}
const fingerprint=(s:Summary)=>JSON.stringify(fields.map(k=>s[k]));
export function reconcileBuild517(input:readonly SourceRow[],now=Date.now(),windowTruncated=false){
 let excluded=0,duplicates=0;const grouped=new Map<string,{r:SourceRow;s:Summary}[]>(),seen=new Map<string,{fingerprint:string;group:string}>(),conflicts=new Set<string>();
 for(const r of input){
  const s=parse(r.payload,r.tenantId),t=Date.parse(r.observedAt);
  if(!s||!id(r.workspaceId)||!id(r.tenantId)||!id(r.eventId)||!id(r.receiptId)||!["production","nonproduction"].includes(r.environment)||!Number.isFinite(t)||t>now||t<now-30*86400000){excluded++;continue;}
  const scope=[r.workspaceId,r.tenantId,r.environment],group=JSON.stringify([...scope,s.orderId]),event=JSON.stringify([...scope,r.eventId]),fp=fingerprint(s);
  const old=seen.get(event);if(old){if(old.fingerprint===fp)duplicates++;else{conflicts.add(group);conflicts.add(old.group);if(!grouped.has(group))grouped.set(group,[{r,s}]);}continue;}
  seen.set(event,{fingerprint:fp,group});grouped.set(group,[...(grouped.get(group)??[]),{r,s}]);
 }
 const rows=[...grouped].map(([key,values])=>{
  values.sort((a,b)=>b.s.version-a.s.version||Date.parse(b.r.observedAt)-Date.parse(a.r.observedAt));
  const {r,s}=values[0],issues:string[]=[];const versions=new Map<number,string>();
  for(const v of values){const fp=fingerprint(v.s),old=versions.get(v.s.version);if(old&&old!==fp)conflicts.add(key);versions.set(v.s.version,fp);}
  if(conflicts.has(key))issues.push("CONFLICTING_SOURCE_EVIDENCE");

  if(values.some(v=>v.s.sku!==s.sku || v.s.commissionRef!==s.commissionRef || v.s.currency!==s.currency)) issues.push("Source identity changed");
  if(s.subtotalMinor+s.taxMinor-s.creditMinor!==s.totalMinor) issues.push("Order total mismatch");
  if(s.commissionRef && !s.approved && (s.status==="in_progress" || s.status==="fulfilled" || s.issued>0)) issues.push("Commission approval missing");
    if(s.reserved>s.onHand || s.reserved+s.issued>s.quantity) issues.push("Stock allocation exceeds available or ordered units");
    if(s.status==="in_progress" && s.reserved+s.issued<s.quantity) issues.push("Stock shortfall");
    if(s.status==="fulfilled" && (s.issued!==s.quantity || s.reserved!==0)) issues.push("Fulfilment quantity mismatch");
    if(s.status==="cancelled" && (s.reserved || s.issued)) issues.push("Cancelled order retains stock");
    if(s.unitMinor*s.quantity!==s.subtotalMinor) issues.push("Line subtotal mismatch");
  return {key,tenantId:r.tenantId,workspaceId:r.workspaceId,environment:r.environment,observedAt:r.observedAt,summary:s,issues};
 });
 const results=rows.map(r=>({...r,state:r.issues.length?"Exception":windowTruncated||excluded?"Incomplete window":r.summary.status==="fulfilled"?"Reported complete":"Open or cancelled"}));
 return {rows:results,excluded,duplicates,windowTruncated,exceptions:results.filter(r=>r.issues.length).length,
   sourceReportedComplete:results.filter(r=>r.state==="Reported complete").length,independentlyAccepted:0};
}
