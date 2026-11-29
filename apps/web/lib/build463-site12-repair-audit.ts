import type {build452Site12Trace} from "./build452-site12-trace";
export const BUILD463_SCHEMA="rosevear.ai-data-platform.build463-site12-free-repair.v1";
export function auditBuild463(trace:ReturnType<typeof build452Site12Trace>){
 const repairs=trace.journeys.filter(j=>j.maintenanceState!=="NO_REPAIR_EVENTS");
 const rows=repairs.map(j=>{
  const requested=j.stages.includes("maintenance.requested");
  const acknowledged=j.stages.includes("maintenance.acknowledged");
  const resolved=j.maintenanceState==="REPORTED_RESOLVED";
  const missing=[...(!requested?["guest.request"]:[]),...(!acknowledged?["staff.acknowledgement"]:[]),
   ...(!resolved?["staff.resolution"]:[]),"site.map.overlay","independent.guest.confirmation"];
  return {journeyKey:j.journeyKey,tenantId:j.tenantId,siteNumber:j.siteNumber,
   operationId:j.operationId,requested,acknowledged,resolved,
   sourceAgeMinutes:j.sourceAgeMinutes,stale:j.stale,missing,
   overlayVerified:false,guestWitnessVerified:false,fullyAccepted:false,
   status:j.stale?"STALE_SOURCE":missing.length?"PARTIAL_UNVERIFIED":"READY_FOR_INDEPENDENT_REVIEW"};
 });
 return {schema:BUILD463_SCHEMA,build:463,site:"12",source:"icamp",denominator:repairs.length,
  reportedResolved:rows.filter(r=>r.resolved).length,independentlyAccepted:0,
  noRepairEventObserved:rows.length===0,
  rows,sourceIsAuthoritative:false,masterMutation:false,
  note:"Existing source receipts do not include independently verified map overlay, guest confirmation or staff browser session. Missing evidence remains HOLD."};
}
