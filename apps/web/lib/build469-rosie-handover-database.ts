import {withUserDatabase} from "./database";
import {inspectBuild469,BUILD469_TYPES,type Build469Event,type Build469Type} from "./build469-rosie-handover";
type ReceiptRow={receipt_id:string;tenant_id:string|null;event_id:string;
 event_type:string;event_occurred_at:Date;received_at:Date;event_envelope:unknown};
const ident=(v:unknown):v is string=>
 typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
function parse(row:ReceiptRow):Build469Event|null{
 const root=row.event_envelope;
 if(!root||typeof root!=="object"||Array.isArray(root))return null;
 const data=(root as Record<string,unknown>).data;
 if(!data||typeof data!=="object"||Array.isArray(data))return null;
 const p=data as Record<string,unknown>;
 if(!ident(row.tenant_id)||!ident(row.event_id)||!ident(row.receipt_id)||
  !ident(p.companyId)||!ident(p.jobId)||
  !BUILD469_TYPES.includes(row.event_type as Build469Type)||
  typeof p.version!=="number"||!Number.isSafeInteger(p.version)||p.version<1||
  p.purpose!=="OPERATIONS_SUMMARY")return null;
 // Source financial amounts must be explicitly present on a financial event.
 const financial=row.event_type==="rosie.job.contribution.reported";
 if(financial&&(typeof p.grossRevenueCents!=="number"||
   typeof p.directCostCents!=="number"))return null;
 return {tenantId:row.tenant_id,companyId:p.companyId,jobId:p.jobId,
  eventId:row.event_id,receiptId:row.receipt_id,eventType:row.event_type as Build469Type,
  sourceVersion:p.version,occurredAt:row.event_occurred_at.toISOString(),
  observedAt:row.received_at.toISOString(),purpose:"OPERATIONS_SUMMARY",
  evidenceRef:ident(p.evidenceRef)?p.evidenceRef:null,
  grossRevenueCents:financial?p.grossRevenueCents as number:null,
  directCostCents:financial?p.directCostCents as number:null};
}
export async function readBuild469Owner(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>(
   "select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner")throw new Error("build469_owner_required");
  const receipts=await client.query<ReceiptRow>(
   "select receipt_id,tenant_id,event_id,event_type,event_occurred_at,received_at,event_envelope "+
   "from app.webhook_receipts where source_application_id='rosiedazzlers' "+
   "and event_type=any($1::text[]) "+
   "and received_at>=now()-interval '14 days' "+
   "order by received_at desc limit 1000",
   [[...BUILD469_TYPES]]);
  const normalized=receipts.rows.map(parse).filter((x):x is Build469Event=>x!==null);
  return {...inspectBuild469(normalized),
   rawSourceReceiptWindowCount:receipts.rows.length,
   sourceMappingExcluded:receipts.rows.length-normalized.length,
   sourceWindowDays:14,sourceLimit:1000,
   sourceWindowPotentiallyTruncated:receipts.rows.length===1000,
   readbackAt:new Date().toISOString()};
 });
}
