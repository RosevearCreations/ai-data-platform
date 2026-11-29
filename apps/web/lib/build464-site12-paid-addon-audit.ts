import type {build452Site12Trace} from "./build452-site12-trace";
export const BUILD464_SCHEMA="rosevear.ai-data-platform.build464-site12-paid-addon.v1";
export function auditBuild464(trace:ReturnType<typeof build452Site12Trace>){
 const addons=trace.journeys.filter(j=>j.addonState!=="NO_ADDON_EVENTS");
 const rows=addons.map(j=>{
  const required=["addon.requested","addon.approved","addon.delivered","payment.captured","folio.posted"];
  const missing=required.filter(stage=>!j.stages.includes(stage));
  if(!j.folioReference)missing.push("folio.reference");
  // The existing source event contract does not carry amounts, inventory decrements or ledger balance.
  missing.push("inventory.readback","folio.amount_and_balance","provider_settlement_readback");
  return {journeyKey:j.journeyKey,tenantId:j.tenantId,operationId:j.operationId,
   siteNumber:j.siteNumber,sourceStagesPresent:required.length-required.filter(s=>!j.stages.includes(s)).length,
   sourceStagesRequired:required.length,folioReference:j.folioReference,
   missing,reportedSourceStageComplete:required.every(s=>j.stages.includes(s))&&!!j.folioReference,
   inventoryVerified:false,amountReconciled:false,settlementVerified:false,
   stale:j.stale,status:j.stale?"STALE_SOURCE":"HOLD_MISSING_INDEPENDENT_FINANCIAL_READBACK"};
 });
 return {schema:BUILD464_SCHEMA,build:464,site:"12",source:"icamp",
  denominator:rows.length,sourceReportedComplete:rows.filter(r=>r.reportedSourceStageComplete).length,
  independentlyReconciled:0,rows,moneyPostedByMaster:false,
  note:"The Master has no authorized inventory quantity, provider settlement, charge amount or folio balance. A source-reported folio stage is not proof of posted revenue or one charge."};
}
