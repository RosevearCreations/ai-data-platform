import type {build452Site12Trace} from "./build452-site12-trace";
export const BUILD465_SCHEMA="rosevear.ai-data-platform.build465-site12-replay-integrity.v1";
export function auditBuild465(trace:ReturnType<typeof build452Site12Trace>){
 const rows=trace.journeys.map(j=>({
  journeyKey:j.journeyKey,tenantId:j.tenantId,operationId:j.operationId,
  siteNumber:j.siteNumber,stale:j.stale,
  authoritativeCurrentCase:j.maintenanceState,
  sourceEventCount:j.sourceEvidenceCount,
  pendingStageCount:j.missingStages.length,
  sourceReadiness:j.stale?"STALE_SOURCE":j.missingStages.length?"INCOMPLETE_STAGES":"REPORTED_STAGES_PRESENT",
  duplicatesSuppressedBySourceReducer:true,
  duplicateChargesVerifiedAbsent:false,
  reconnectAuthorityVerified:false,
  acceptance:"HOLD_UNTIL_ORIGINAL_ICAMP_REPLAY_AND_LEDGER_WITNESS"
 }));
 const blockers=[
  ...(trace.conflictingEventIds>0?["CONFLICTING_EVENT_IDENTITIES"]:[]),
  ...(trace.staleJourneyCount>0?["STALE_SOURCE"]:[]),
  ...(trace.partialJourneyCount>0?["MISSING_STAGES"]:[]),
  "NO_ORIGINAL_RECONNECT_WITNESS","NO_AUTHORITATIVE_CHARGE_LEDGER_READBACK"];
 return {schema:BUILD465_SCHEMA,build:465,site:"12",source:"icamp",
  sourceEventsReceived:trace.rawEventCount,uniqueEventsAccepted:trace.acceptedUniqueEventCount,
  suppressedDuplicateEventIds:trace.duplicatesSuppressed,
  conflictingEventIds:trace.conflictingEventIds,
  olderVersionsIgnored:trace.outOfOrderIgnored,
  excludedEvents:trace.excludedEvents,
  reportedLogicalCases:trace.journeyCount,
  independentlyConfirmedZeroDuplicateCharges:false,
  rows,blockers,productionAcceptance:"HOLD",moneyMutatedByMaster:false,
  note:"Read-only replay classification does not independently prove disconnected client state or zero duplicate settlement charges. Original iCamp inventory and ledger authority is required."};
}
