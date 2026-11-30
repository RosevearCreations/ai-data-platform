import {withUserDatabase} from "./database";
import {build467FieldWeatherBoundary,BUILD467_SOURCE_TYPES,
 type Build467Event,type Build467EventType,type Build467WeatherDecision}
 from "./build467-field-weather-boundary";

type SourceRow={receipt_id:string;tenant_id:string|null;event_id:string;event_type:string;
 event_occurred_at:Date;received_at:Date;event_envelope:unknown};
const safeId=(v:unknown):v is string=>
 typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
const isDecision=(v:unknown):v is Build467WeatherDecision=>
 v==="workable"||v==="caution"||v==="postpone"||
 v==="reschedule"||v==="blocked";
function parseSource(row:SourceRow):Build467Event|null{
 const root=row.event_envelope;
 if(!root||typeof root!=="object"||Array.isArray(root))return null;
 const data=(root as Record<string,unknown>).data;
 if(!data||typeof data!=="object"||Array.isArray(data))return null;
 const p=data as Record<string,unknown>;
 if(!safeId(row.tenant_id)||!safeId(row.event_id)||!safeId(row.receipt_id)||
  !safeId(p.companyId)||!safeId(p.siteId)||
  !safeId(p.workOrderId)||!safeId(p.dispatchId)||
  p.purpose!=="OPERATIONS_SUMMARY"||
  !BUILD467_SOURCE_TYPES.includes(row.event_type as Build467EventType)||
  typeof p.version!=="number"||!Number.isSafeInteger(p.version)||p.version<1)return null;
 const replayKey=safeId(p.replayKey)?p.replayKey:null;
 const decisionCode=isDecision(p.decisionCode)?p.decisionCode:null;
 const evidenceRef=safeId(p.evidenceRef)?p.evidenceRef:null;
 return {sourceApplicationId:"yard-workers",tenantId:row.tenant_id,companyId:p.companyId,
  siteId:p.siteId,workOrderId:p.workOrderId,dispatchId:p.dispatchId,
  eventId:row.event_id,eventType:row.event_type as Build467EventType,
  sourceReceiptId:row.receipt_id,sourceVersion:p.version,
  occurredAt:row.event_occurred_at.toISOString(),
  observedAt:row.received_at.toISOString(),purpose:"OPERATIONS_SUMMARY",
  replayKey,decisionCode,evidenceRef};
}
export async function readBuild467Owner(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>(
   "select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner")throw new Error("build467_owner_required");
  // The source of record is an already authenticated HMAC webhook receipt, not browser weather,
  // a raw Supabase tenant read or a synthetic client outbox acknowledgement.
  const r=await client.query<SourceRow>(`select receipt_id,tenant_id,event_id,
   event_type,event_occurred_at,received_at,event_envelope
   from app.webhook_receipts
   where source_application_id='yard-workers'
     and event_type=any($1::text[])
     and received_at>=now()-interval '14 days'
   order by received_at desc limit 1000`,[[...BUILD467_SOURCE_TYPES]]);
  const normalized=r.rows.map(parseSource).filter((e):e is Build467Event=>e!==null);
  return {...build467FieldWeatherBoundary(normalized),
   rawSourceReceiptWindowCount:r.rows.length,
   sourceMappingExcluded:r.rows.length-normalized.length,
   sourceWindowDays:14,sourceLimit:1000,sourceWindowPotentiallyTruncated:r.rows.length===1000,
   sourceSystem:"existing_authenticated_webhook_receipts",
   ownerOnly:true,readOnly:true,readbackAt:new Date().toISOString()};
 });
}
