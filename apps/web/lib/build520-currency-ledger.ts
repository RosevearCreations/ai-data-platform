export const BUILD520_EVENT="finance.ledger.summary";
export type Summary={
  purpose:"OPERATIONS_SUMMARY"; companyId:string; version:number;
  currency:"CAD"|"USD"; subtotalMinor:number; taxMinor:number; creditMinor:number; totalMinor:number;
  entryRef:string; direction:"inflow"|"outflow"; status:"open"|"settled"|"void";
 settlementRef:string|null; settledMinor:number; dueDate:string;
};
const fields=["purpose","companyId","version","currency","subtotalMinor","taxMinor","creditMinor","totalMinor","entryRef","direction","status","settlementRef","settledMinor","dueDate"] as const;
const uint=(x:unknown,max=100000000000):x is number=>typeof x==="number" && Number.isSafeInteger(x) && x>=0 && x<=max;
const oneOf=(x:unknown,values:string[])=>typeof x==="string" && values.includes(x);
const id=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
export type SourceRow={source:string;workspaceId:string;tenantId:string;environment:"production"|"nonproduction";eventId:string;receiptId:string;observedAt:string;payload:unknown};

function parse(value:unknown,tenant:string):Summary|null{
  if(!value || typeof value!=="object" || Array.isArray(value)) return null;
  const x=value as Record<string,unknown>;
  if(Object.keys(x).length!==fields.length || !fields.every(k=>Object.hasOwn(x,k))) return null;
  return x.purpose==="OPERATIONS_SUMMARY" && x.companyId===tenant && id(x.entryRef) &&
    uint(x.version,Number.MAX_SAFE_INTEGER) && x.version>0 && oneOf(x.currency,["CAD","USD"]) &&
    uint(x.subtotalMinor) && uint(x.taxMinor) && uint(x.creditMinor) && uint(x.totalMinor) &&
    oneOf(x.direction,["inflow","outflow"]) && oneOf(x.status,["open","settled","void"]) &&
    (x.settlementRef===null || id(x.settlementRef)) && uint(x.settledMinor) &&
    typeof x.dueDate==="string" && /^\d{4}-\d\d-\d\d$/.test(x.dueDate) && Number.isFinite(Date.parse(x.dueDate)) && new Date(x.dueDate).toISOString().slice(0,10)===x.dueDate ? value as Summary : null;
}
const fingerprint=(s:Summary)=>JSON.stringify(fields.map(k=>s[k]));
export function reconcileBuild520(input:readonly SourceRow[],now=Date.now(),windowTruncated=false){
 let excluded=0,duplicates=0;const grouped=new Map<string,{r:SourceRow;s:Summary}[]>(),seen=new Map<string,{fingerprint:string;group:string}>(),conflicts=new Set<string>();
 for(const r of input){
  const s=parse(r.payload,r.tenantId),t=Date.parse(r.observedAt);
  if(!["icamp","yard-workers","devilndove","rosiedazzlers"].includes(r.source)||!s||!id(r.workspaceId)||!id(r.tenantId)||!id(r.eventId)||!id(r.receiptId)||!["production","nonproduction"].includes(r.environment)||!Number.isFinite(t)||t>now||t<now-30*86400000){excluded++;continue;}
  const scope=[r.source,r.workspaceId,r.tenantId,r.environment],group=JSON.stringify([...scope,s.entryRef]),event=JSON.stringify([...scope,r.eventId]),fp=fingerprint(s);
  const old=seen.get(event);if(old){if(old.fingerprint===fp)duplicates++;else{conflicts.add(group);conflicts.add(old.group);if(!grouped.has(group))grouped.set(group,[{r,s}]);}continue;}
  seen.set(event,{fingerprint:fp,group});grouped.set(group,[...(grouped.get(group)??[]),{r,s}]);
 }
 const rows=[...grouped].map(([key,values])=>{
  values.sort((a,b)=>b.s.version-a.s.version||Date.parse(b.r.observedAt)-Date.parse(a.r.observedAt));
  const {r,s}=values[0],issues:string[]=[];const versions=new Map<number,string>();
  for(const v of values){const fp=fingerprint(v.s),old=versions.get(v.s.version);if(old&&old!==fp)conflicts.add(key);versions.set(v.s.version,fp);}
  if(conflicts.has(key))issues.push("CONFLICTING_SOURCE_EVIDENCE");

  if(values.some(v=>v.s.direction!==s.direction || v.s.currency!==s.currency)) issues.push("Source identity changed");
  if(s.subtotalMinor+s.taxMinor-s.creditMinor!==s.totalMinor) issues.push("Ledger total mismatch");
  if(s.status==="void" && (s.settlementRef || s.settledMinor)) issues.push("Voided entry retains settlement");
    if(s.status==="settled" && (s.totalMinor!==s.settledMinor || !s.settlementRef)) issues.push("Unmatched settlement");
    if(s.status==="open" && s.settledMinor>=s.totalMinor) issues.push("Open balance inconsistent");
    if(s.settledMinor && !s.settlementRef) issues.push("Missing settlement reference");
  return {key,source:r.source,tenantId:r.tenantId,workspaceId:r.workspaceId,environment:r.environment,observedAt:r.observedAt,receiptId:r.receiptId,eventId:r.eventId,summary:s,issues};
 });
 const references=new Map<string,string[]>();
 for(const r of rows){
   if(!r.summary.settlementRef) continue;
   const key=JSON.stringify([r.source,r.workspaceId,r.tenantId,r.environment,r.summary.settlementRef]);
   const previous=references.get(key);
   if(previous){
     if(!previous.includes("Shared settlement reference")) previous.push("Shared settlement reference");
     r.issues.push("Shared settlement reference");
   }else references.set(key,r.issues);
 }
 const totals=new Map<string,{key:string;source:string;workspace:string;tenant:string;environment:string;currency:string;netMinor:number;outstandingMinor:number}>();
 if(!excluded && !windowTruncated && !rows.some(r=>r.issues.length)){
   for(const r of rows){
     const s=r.summary;
     if(s.status==="void") continue;
     const key=JSON.stringify([r.source,r.workspaceId,r.tenantId,r.environment,s.currency]);
     const t=totals.get(key)??{key,source:r.source,workspace:r.workspaceId,tenant:r.tenantId,environment:r.environment,currency:s.currency,netMinor:0,outstandingMinor:0};
     const sign=s.direction==="inflow"?1:-1;
     t.netMinor+=sign*s.settledMinor;
     t.outstandingMinor+=sign*(s.totalMinor-s.settledMinor);
     totals.set(key,t);
   }
 }
 const results=rows.map(r=>({...r,state:r.issues.length?"Exception":windowTruncated||excluded?"Incomplete window":r.summary.status==="settled"?"Reported complete":"Open or void"}));
 return {totals:[...totals.values()],rows:results,excluded,duplicates,windowTruncated,exceptions:results.filter(r=>r.issues.length).length,
   sourceReportedComplete:results.filter(r=>r.state==="Reported complete").length,independentlyAccepted:0};
}
