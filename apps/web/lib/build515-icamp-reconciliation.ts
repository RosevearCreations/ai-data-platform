export const BUILD515_EVENT="camp.booking.financial.reconciliation" as const;
const ID=/^[A-Za-z0-9:_-]{2,120}$/;
const cents=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0&&x<=100000000000;
export type Build515Statement={workspaceId:string;tenantId:string;environment:"production"|"nonproduction";eventId:string;receiptId:string;observedAt:string;payload:unknown};
type Statement={purpose:"FINANCIAL_SUMMARY";bookingRef:string;folioRef:string;invoiceRef:string;currency:string;version:number;bookingMinor:number;addOnMinor:number;taxMinor:number;creditMinor:number;invoiceMinor:number;depositMinor:number;paymentMinor:number;refundMinor:number;balanceMinor:number;settledGrossMinor:number;providerFeesMinor:number;settlementNetMinor:number;settlementRef:string};
const monetary=["bookingMinor","addOnMinor","taxMinor","creditMinor","invoiceMinor","depositMinor","paymentMinor","refundMinor","balanceMinor","settledGrossMinor","providerFeesMinor","settlementNetMinor"] as const;
const keys=["purpose","bookingRef","folioRef","invoiceRef","currency","version",...monetary,"settlementRef"];
function parse(raw:unknown):Statement|null{
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const p=raw as Record<string,unknown>;
 if(Object.keys(p).length!==keys.length||keys.some(k=>!Object.hasOwn(p,k))||p.purpose!=="FINANCIAL_SUMMARY"||!["CAD","USD"].includes(String(p.currency))||!Number.isSafeInteger(p.version)||Number(p.version)<1||!monetary.every(k=>cents(p[k]))||!["bookingRef","folioRef","invoiceRef","settlementRef"].every(k=>typeof p[k]==="string"&&ID.test(p[k] as string)))return null;
 return p as unknown as Statement;
}
export function reconcileBuild515(input:readonly Build515Statement[],now=Date.now(),windowTruncated=false){
 let excluded=0,duplicates=0;const groups=new Map<string,{row:Build515Statement;s:Statement}[]>(),conflicts=new Set<string>();
 const seen=new Map<string,{digest:string;group:string}>();
 for(const row of input){
  const s=parse(row.payload),time=Date.parse(row.observedAt);
  if(!s||!row.workspaceId||!row.tenantId||!row.receiptId||!row.eventId||!["production","nonproduction"].includes(row.environment)||!Number.isFinite(time)||time>now){excluded++;continue;}
  const group=JSON.stringify([row.workspaceId,row.tenantId,row.environment,s.bookingRef]),id=JSON.stringify([row.workspaceId,row.tenantId,row.environment,row.eventId]),digest=JSON.stringify(keys.map(k=>s[k as keyof Statement]));
  const old=seen.get(id);if(old){if(old.digest===digest)duplicates++;else{conflicts.add(group);conflicts.add(old.group);}continue;}seen.set(id,{digest,group});groups.set(group,[...(groups.get(group)??[]),{row,s}]);
 }
 const rows=[...groups].map(([key,values])=>{
  values.sort((a,b)=>b.s.version-a.s.version||Date.parse(b.row.observedAt)-Date.parse(a.row.observedAt));
  const {row,s}=values[0];const same=values.filter(x=>x.s.version===s.version);
  const ambiguous=conflicts.has(key)||same.some(x=>keys.some(k=>x.s[k as keyof Statement]!==s[k as keyof Statement]));
  const gross=s.bookingMinor+s.addOnMinor+s.taxMinor-s.creditMinor,netPaid=s.depositMinor+s.paymentMinor-s.refundMinor;
  const issues:string[]=[];
  if(ambiguous)issues.push("CONFLICTING_SOURCE_VERSION");
  if(gross<0||gross!==s.invoiceMinor)issues.push("INVOICE_TOTAL_MISMATCH");
  if(netPaid<0||s.invoiceMinor-netPaid!==s.balanceMinor)issues.push("FOLIO_BALANCE_MISMATCH");
  if(s.settledGrossMinor!==netPaid)issues.push("SETTLEMENT_GROSS_MISMATCH");
  if(s.settledGrossMinor-s.providerFeesMinor!==s.settlementNetMinor)issues.push("SETTLEMENT_NET_MISMATCH");
  return {key,tenantId:row.tenantId,environment:row.environment,receiptId:row.receiptId,observedAt:row.observedAt,statement:s,issues,state:issues.length?"SOURCE_RECONCILIATION_EXCEPTION":windowTruncated?"SOURCE_BALANCED_WINDOW_INCOMPLETE":"SOURCE_REPORTED_BALANCED",independentProviderVerified:false};
 });
 return {schema:"rosevear.ai-data-platform.build515-icamp-reconciliation.v1",build:515,rows,excluded,duplicates,windowTruncated,sourceBalanced:rows.filter(x=>x.state==="SOURCE_REPORTED_BALANCED").length,exceptions:rows.filter(x=>x.issues.length).length,independentlyReconciled:0,authorizesPayment:false,sourceOwnsLedger:true};
}
