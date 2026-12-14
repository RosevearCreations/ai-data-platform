export const BUILD516_EVENT="yw.job.schedule.invoice.summary" as const;
const id=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
const minor=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=100000000000;
const instant=(v:unknown):v is string=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)&&Number.isFinite(Date.parse(v));
const states=["planned","scheduled","in_progress","completed","cancelled","weather_delayed"] as const;
const invoices=["none","draft","issued","void"] as const;
type Status=typeof states[number];type InvoiceStatus=typeof invoices[number];
export type JobSummary={purpose:"OPERATIONS_SUMMARY";companyId:string;workOrderId:string;propertyRef:string;version:number;status:Status;crewRef:string|null;scheduledStart:string|null;scheduledEnd:string|null;completedAt:string|null;completionApproved:boolean;invoiceRef:string|null;invoiceStatus:InvoiceStatus;currency:"CAD"|"USD";subtotalMinor:number|null;taxMinor:number|null;creditMinor:number|null;invoiceMinor:number|null};
const fields=["purpose","companyId","workOrderId","propertyRef","version","status","crewRef","scheduledStart","scheduledEnd","completedAt","completionApproved","invoiceRef","invoiceStatus","currency","subtotalMinor","taxMinor","creditMinor","invoiceMinor"] as const;
export type SourceRow={workspaceId:string;tenantId:string;environment:"production"|"nonproduction";eventId:string;receiptId:string;observedAt:string;payload:unknown};
function parse(v:unknown,tenant:string):JobSummary|null{
 if(!v||typeof v!=="object"||Array.isArray(v))return null;const x=v as Record<string,unknown>;
 if(Object.keys(x).length!==fields.length||fields.some(k=>!Object.hasOwn(x,k))||x.purpose!=="OPERATIONS_SUMMARY"||x.companyId!==tenant||!id(x.companyId)||!id(x.workOrderId)||!id(x.propertyRef)||typeof x.version!=="number"||!Number.isSafeInteger(x.version)||x.version<1||!states.includes(x.status as Status)||!invoices.includes(x.invoiceStatus as InvoiceStatus)||!["CAD","USD"].includes(String(x.currency))||typeof x.completionApproved!=="boolean")return null;
 if(!["crewRef","invoiceRef"].every(k=>x[k]===null||id(x[k]))||!["scheduledStart","scheduledEnd","completedAt"].every(k=>x[k]===null||instant(x[k]))||!["subtotalMinor","taxMinor","creditMinor","invoiceMinor"].every(k=>x[k]===null||minor(x[k])))return null;
 return x as unknown as JobSummary;
}
const fingerprint=(s:JobSummary)=>JSON.stringify(fields.map(k=>s[k]));
export function reconcileBuild516(input:readonly SourceRow[],now=Date.now(),windowTruncated=false){
 let excluded=0,duplicates=0;const grouped=new Map<string,{r:SourceRow;s:JobSummary}[]>(),seen=new Map<string,{fingerprint:string;group:string}>(),conflicts=new Set<string>();
 for(const r of input){
  const s=parse(r.payload,r.tenantId),t=Date.parse(r.observedAt);
  if(!s||!id(r.workspaceId)||!id(r.tenantId)||!id(r.eventId)||!id(r.receiptId)||!["production","nonproduction"].includes(r.environment)||!Number.isFinite(t)||t>now){excluded++;continue;}
  const scope=[r.workspaceId,r.tenantId,r.environment],group=JSON.stringify([...scope,s.workOrderId]),event=JSON.stringify([...scope,r.eventId]),fp=fingerprint(s);
  const old=seen.get(event);if(old){if(old.fingerprint===fp)duplicates++;else{conflicts.add(group);conflicts.add(old.group);if(!grouped.has(group))grouped.set(group,[{r,s}]);}continue;}
  seen.set(event,{fingerprint:fp,group});grouped.set(group,[...(grouped.get(group)??[]),{r,s}]);
 }
 const rows=[...grouped].map(([key,values])=>{
  values.sort((a,b)=>b.s.version-a.s.version||Date.parse(b.r.observedAt)-Date.parse(a.r.observedAt));
  const {r,s}=values[0],issues:string[]=[];const versions=new Map<number,string>();
  for(const v of values){const fp=fingerprint(v.s),old=versions.get(v.s.version);if(old&&old!==fp)conflicts.add(key);versions.set(v.s.version,fp);}
  if(conflicts.has(key))issues.push("CONFLICTING_SOURCE_EVIDENCE");
  if(values.some(v=>v.s.propertyRef!==s.propertyRef||v.s.currency!==s.currency))issues.push("WORK_ORDER_IDENTITY_CHANGED");
  const active=s.status==="scheduled"||s.status==="in_progress",needsSchedule=active||s.status==="completed";
  if(needsSchedule&&(!s.crewRef||!s.scheduledStart||!s.scheduledEnd))issues.push("SCHEDULE_OR_CREW_MISSING");
  if((s.scheduledStart===null)!==(s.scheduledEnd===null)||(s.scheduledStart&&s.scheduledEnd&&Date.parse(s.scheduledStart)>=Date.parse(s.scheduledEnd)))issues.push("SCHEDULE_INTERVAL_INVALID");
  if(s.status==="completed"&&(!s.completedAt||Date.parse(s.completedAt)>Date.parse(r.observedAt)||!s.completionApproved))issues.push("COMPLETION_NOT_APPROVED_OR_INVALID");
  if(s.status!=="completed"&&(s.completedAt!==null||s.completionApproved))issues.push("COMPLETION_STATE_INCONSISTENT");
  const amounts=[s.subtotalMinor,s.taxMinor,s.creditMinor,s.invoiceMinor];
  if(s.invoiceStatus==="none"&&(s.invoiceRef!==null||amounts.some(v=>v!==null)))issues.push("UNEXPECTED_INVOICE_DATA");
  if(s.invoiceStatus!=="none"&&(!s.invoiceRef||amounts.some(v=>v===null)))issues.push("INVOICE_EVIDENCE_INCOMPLETE");
  if(amounts.every(v=>v!==null)&&(s.subtotalMinor!+s.taxMinor!-s.creditMinor!)!==s.invoiceMinor)issues.push("INVOICE_TOTAL_MISMATCH");
  if(s.invoiceStatus==="issued"&&(s.status!=="completed"||!s.completionApproved||!s.completedAt))issues.push("INVOICE_BEFORE_APPROVED_COMPLETION");
  return {key,workspaceId:r.workspaceId,tenantId:r.tenantId,environment:r.environment,receiptId:r.receiptId,observedAt:r.observedAt,summary:s,active,issues};
 });
 const overlap=(a:JobSummary,b:JobSummary)=>!!a.scheduledStart&&!!a.scheduledEnd&&!!b.scheduledStart&&!!b.scheduledEnd&&Date.parse(a.scheduledStart)<Date.parse(b.scheduledEnd)&&Date.parse(b.scheduledStart)<Date.parse(a.scheduledEnd);
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(a.workspaceId!==b.workspaceId||a.tenantId!==b.tenantId||a.environment!==b.environment)continue;
  if(a.active&&b.active&&a.summary.crewRef&&a.summary.crewRef===b.summary.crewRef&&overlap(a.summary,b.summary)){a.issues.push("CREW_SCHEDULE_OVERLAP");b.issues.push("CREW_SCHEDULE_OVERLAP");}
  // A shared invoice can be legitimate; no allocation contract is present, so do not count it twice.
  if(a.summary.invoiceRef&&a.summary.invoiceRef===b.summary.invoiceRef&&a.summary.invoiceStatus!=="void"&&b.summary.invoiceStatus!=="void"){a.issues.push("SHARED_INVOICE_ALLOCATION_UNVERIFIED");b.issues.push("SHARED_INVOICE_ALLOCATION_UNVERIFIED");}
 }
 const results=rows.map(r=>({...r,issues:[...new Set(r.issues)],state:r.issues.length?"SOURCE_EXCEPTION":windowTruncated||excluded?"SOURCE_WINDOW_INCOMPLETE":r.summary.status==="completed"&&r.summary.invoiceStatus==="issued"?"SOURCE_REPORTED_JOB_AND_INVOICE":"SOURCE_REPORTED_OPEN_OR_UNBILLED",independentFieldVerified:false,independentInvoiceVerified:false}));
 return {schema:"rosevear.ai-data-platform.build516-yw-job-summary.v1",build:516,rows:results,excluded,duplicates,windowTruncated,exceptions:results.filter(r=>r.issues.length).length,sourceReportedComplete:results.filter(r=>r.state==="SOURCE_REPORTED_JOB_AND_INVOICE").length,independentlyAccepted:0,authorizesDispatch:false,authorizesFinancialPosting:false};
}
