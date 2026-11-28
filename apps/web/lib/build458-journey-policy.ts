export const BUILD458_SCHEMA="rosevear.ai-data-platform.build458-journey-evidence.v1";
export const JOURNEY_APPS=["ICAMP","YARD_WORKERS","ROSIE_DAZZLERS","DEVIL_N_DOVE"] as const;
export const JOURNEY_ROLES=["GUEST","CUSTOMER","STAFF","DETAILER","MAKER","MANAGER","OWNER","CREW"] as const;
export const JOURNEY_DEVICES=["MOBILE","TABLET","DESKTOP","SERVER"] as const;
export const JOURNEY_MODES=["EMULATED","PHYSICAL","API_TEST"] as const;
export const JOURNEY_OUTCOMES=["DEMONSTRATED","PARTIAL","FAILED","UNVERIFIED"] as const;
export const JOURNEY_PROVENANCE=["AUTOMATED_TEST","OWNER_WITNESS","EXTERNAL_REFERENCE"] as const;
export type JourneyInput={
 sourceApp:typeof JOURNEY_APPS[number];journeyKey:string;releaseSha:string;
 roleName:typeof JOURNEY_ROLES[number];deviceClass:typeof JOURNEY_DEVICES[number];
 deviceMode:typeof JOURNEY_MODES[number];attemptKey:string;
 observedOutcome:typeof JOURNEY_OUTCOMES[number];provenance:typeof JOURNEY_PROVENANCE[number];
 evidenceRef:string|null;observedAt:string;
};
function member<T extends string>(allowed:readonly T[],value:unknown):value is T{
 return typeof value==="string"&&allowed.includes(value as T);
}
export function validateBuild458(payload:unknown,now=new Date()):JourneyInput{
 if(!payload||typeof payload!=="object"||Array.isArray(payload))throw new Error("invalid_journey_payload");
 const p=payload as Record<string,unknown>;
 const keys=["sourceApp","journeyKey","releaseSha","roleName","deviceClass","deviceMode",
  "attemptKey","observedOutcome","provenance","evidenceRef","observedAt"];
 if(Object.keys(p).some(k=>!keys.includes(k)))throw new Error("unexpected_journey_field");
 if(!member(JOURNEY_APPS,p.sourceApp)||!member(JOURNEY_ROLES,p.roleName)||
  !member(JOURNEY_DEVICES,p.deviceClass)||!member(JOURNEY_MODES,p.deviceMode)||
  !member(JOURNEY_OUTCOMES,p.observedOutcome)||!member(JOURNEY_PROVENANCE,p.provenance))
  throw new Error("invalid_journey_enum");
 if(typeof p.journeyKey!=="string"||!/^[A-Z0-9_]{3,80}$/.test(p.journeyKey)||
  typeof p.releaseSha!=="string"||!/^[a-f0-9]{40}$/.test(p.releaseSha)||
  typeof p.attemptKey!=="string"||!/^[A-Za-z0-9_-]{8,100}$/.test(p.attemptKey))
  throw new Error("invalid_journey_identity");
 const evidence=p.evidenceRef===null||p.evidenceRef===undefined?null:p.evidenceRef;
 if(evidence!==null&&(typeof evidence!=="string"||!/^[A-Za-z0-9_:./-]{8,200}$/.test(evidence)))
  throw new Error("invalid_evidence_reference");
 if(p.observedOutcome==="DEMONSTRATED"&&evidence===null)throw new Error("demonstration_requires_reference");
 if(typeof p.observedAt!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(p.observedAt))
  throw new Error("invalid_observation_time");
 const when=Date.parse(p.observedAt);
 if(!Number.isFinite(when)||when>now.getTime()+300_000||when<now.getTime()-365*86400_000)
  throw new Error("observation_time_out_of_bounds");
 return {sourceApp:p.sourceApp,journeyKey:p.journeyKey,releaseSha:p.releaseSha,
  roleName:p.roleName,deviceClass:p.deviceClass,deviceMode:p.deviceMode,attemptKey:p.attemptKey,
  observedOutcome:p.observedOutcome,provenance:p.provenance,evidenceRef:evidence,observedAt:new Date(when).toISOString()};
}
export function countBuild458(attempts:readonly {observed_outcome:string}[]){
 const byOutcome={DEMONSTRATED:0,PARTIAL:0,FAILED:0,UNVERIFIED:0};
 for(const row of attempts){if(row.observed_outcome in byOutcome)byOutcome[row.observed_outcome as keyof typeof byOutcome]++;}
 return {recordedAttempts:attempts.length,ownerReportedOutcomes:byOutcome,
  independentlyVerifiedAttempts:0,independentlyVerifiedSuccessRate:null,
  reason:"OWNER_REPORTED_ATTEMPTS_ARE_NOT_INDEPENDENT_CUSTOMER_JOURNEY_CERTIFICATION"};
}
