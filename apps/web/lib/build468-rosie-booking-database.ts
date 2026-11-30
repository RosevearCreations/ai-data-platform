import {withUserDatabase} from "./database";
import {inspectBuild468,BUILD468_SOURCE_TYPES,
 type Build468Event,type Build468SourceType} from "./build468-rosie-booking-parity";
type ReceiptRow={receipt_id:string;tenant_id:string|null;event_id:string;
 event_type:string;event_occurred_at:Date;received_at:Date;event_envelope:unknown};
const id=(v:unknown):v is string=>
 typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
function parse(row:ReceiptRow):Build468Event|null{
 const root=row.event_envelope;
 if(!root||typeof root!=="object"||Array.isArray(root))return null;
 const data=(root as Record<string,unknown>).data;
 if(!data||typeof data!=="object"||Array.isArray(data))return null;
 const p=data as Record<string,unknown>;
 if(!id(row.tenant_id)||!id(row.event_id)||!id(row.receipt_id)||
  !id(p.companyId)||!id(p.slotId)||!id(p.vehicleClass)||!id(p.serviceCode)||
  typeof p.serviceDate!=="string"||
  (p.bookingPath!=="SMART"&&p.bookingPath!=="MANUAL")||
  (p.bookingId!==null&&p.bookingId!==undefined&&!id(p.bookingId))||
  !BUILD468_SOURCE_TYPES.includes(row.event_type as Build468SourceType)||
  typeof p.version!=="number"||!Number.isSafeInteger(p.version)||p.version<1||
  typeof p.priceCents!=="number"||typeof p.durationMinutes!=="number"||
  typeof p.depositCents!=="number"||p.purpose!=="OPERATIONS_SUMMARY")return null;
 return {sourceApplicationId:"rosiedazzlers",tenantId:row.tenant_id,
  companyId:p.companyId,serviceDate:p.serviceDate,slotId:p.slotId,
  vehicleClass:p.vehicleClass,serviceCode:p.serviceCode,
  eventId:row.event_id,receiptId:row.receipt_id,
  eventType:row.event_type as Build468SourceType,sourceVersion:p.version,
  occurredAt:row.event_occurred_at.toISOString(),observedAt:row.received_at.toISOString(),
  bookingPath:p.bookingPath,bookingId:id(p.bookingId)?p.bookingId:null,
  priceCents:p.priceCents,durationMinutes:p.durationMinutes,
  depositCents:p.depositCents,purpose:"OPERATIONS_SUMMARY",
  evidenceRef:id(p.evidenceRef)?p.evidenceRef:null};
}
export async function readBuild468Owner(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>(
   "select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner")throw new Error("build468_owner_required");
  // Read only receipts previously admitted by the signed intake. No direct
  // Rosie credentials, customer PII, booking writes or payment-provider calls.
  const receipts=await client.query<ReceiptRow>(
   "select receipt_id,tenant_id,event_id,event_type,event_occurred_at,received_at,event_envelope "+
   "from app.webhook_receipts where source_application_id='rosiedazzlers' "+
   "and event_type=any($1::text[]) "+
   "and received_at>=now()-interval '14 days' "+
   "order by received_at desc limit 1000",
   [[...BUILD468_SOURCE_TYPES]]);
  const normalized=receipts.rows.map(parse).filter((x):x is Build468Event=>x!==null);
  return {...inspectBuild468(normalized),
   rawSourceReceiptWindowCount:receipts.rows.length,
   sourceMappingExcluded:receipts.rows.length-normalized.length,
   sourceWindowDays:14,sourceLimit:1000,
   sourceWindowPotentiallyTruncated:receipts.rows.length===1000,
   readbackAt:new Date().toISOString()};
 });
}
