export const BUILD459_SCHEMA="rosevear.ai-data-platform.build459-role-journey-checks.v1";
export const ROLE_MATRIX=[
 {app:"ICAMP",journey:"SITE12_REPAIR",actor:"GUEST",target:"GUEST",action:"OWN_STAY_REQUEST",expected:"ALLOW"},
 {app:"ICAMP",journey:"SITE12_REPAIR",actor:"GUEST",target:"STAFF",action:"STAFF_CASE_RESOLVE",expected:"DENY"},
 {app:"ICAMP",journey:"SITE12_REPAIR",actor:"STAFF",target:"STAFF",action:"STAFF_CASE_RESOLVE",expected:"ALLOW"},
 {app:"YARD_WORKERS",journey:"NORTH_BED_CHANGE",actor:"CUSTOMER",target:"MANAGER",action:"APPROVE_PAID_CHANGE",expected:"DENY"},
 {app:"YARD_WORKERS",journey:"NORTH_BED_CHANGE",actor:"MANAGER",target:"MANAGER",action:"APPROVE_PAID_CHANGE",expected:"ALLOW"},
 {app:"ROSIE_DAZZLERS",journey:"VEHICLE_HANDOVER",actor:"CUSTOMER",target:"DETAILER",action:"EDIT_DETAILER_REPORT",expected:"DENY"},
 {app:"ROSIE_DAZZLERS",journey:"VEHICLE_HANDOVER",actor:"DETAILER",target:"DETAILER",action:"EDIT_DETAILER_REPORT",expected:"ALLOW"},
 {app:"DEVIL_N_DOVE",journey:"COMMISSION_PROOF",actor:"CUSTOMER",target:"MAKER",action:"MODIFY_MAKER_PRODUCTION",expected:"DENY"},
 {app:"DEVIL_N_DOVE",journey:"COMMISSION_PROOF",actor:"MAKER",target:"MAKER",action:"MODIFY_MAKER_PRODUCTION",expected:"ALLOW"}
] as const;
export const ROLES=["GUEST","CUSTOMER","STAFF","DETAILER","MAKER","MANAGER","OWNER","CREW"] as const;
export type Role=typeof ROLES[number];
export type CheckInput={attemptId:string;actorRole:Role;targetRole:Role;actionKey:string;
 expectedAccess:"ALLOW"|"DENY";observedAccess:"ALLOW"|"DENY"|"NOT_TESTED";
 sessionEvidence:"SIMULATED"|"SEPARATE_AUTHENTICATED_SESSIONS"|"OWNER_REPORT";
 evidenceRef:string|null;observationKey:string};
export function parseBuild459(input:unknown):CheckInput{
 if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("invalid_role_check");
 const p=input as Record<string,unknown>;
 if(Object.keys(p).some(k=>!["attemptId","actorRole","targetRole","actionKey","expectedAccess","observedAccess","sessionEvidence","evidenceRef","observationKey"].includes(k)))throw new Error("unexpected_role_check_field");
 const member=(items:readonly string[],v:unknown)=>typeof v==="string"&&items.includes(v);
 if(typeof p.attemptId!=="string"||!/^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(p.attemptId)||
 !member(ROLES,p.actorRole)||!member(ROLES,p.targetRole)||
 !member(["ALLOW","DENY"],p.expectedAccess)||
 !member(["ALLOW","DENY","NOT_TESTED"],p.observedAccess)||
 !member(["SIMULATED","SEPARATE_AUTHENTICATED_SESSIONS","OWNER_REPORT"],p.sessionEvidence)||
 typeof p.actionKey!=="string"||!/^[A-Z0-9_]{3,80}$/.test(p.actionKey)||
 typeof p.observationKey!=="string"||!/^[A-Za-z0-9_-]{8,100}$/.test(p.observationKey))throw new Error("invalid_role_check_field");
 const evidence=p.evidenceRef==null?null:p.evidenceRef;
 if(evidence!==null&&(typeof evidence!=="string"||!/^[A-Za-z0-9_:./-]{8,200}$/.test(evidence)))throw new Error("invalid_role_check_reference");
 if(p.observedAccess!=="NOT_TESTED"&&evidence===null)throw new Error("role_check_requires_evidence");
 return {attemptId:p.attemptId,actorRole:p.actorRole as Role,targetRole:p.targetRole as Role,
  actionKey:p.actionKey,expectedAccess:p.expectedAccess as CheckInput["expectedAccess"],
  observedAccess:p.observedAccess as CheckInput["observedAccess"],
  sessionEvidence:p.sessionEvidence as CheckInput["sessionEvidence"],
  evidenceRef:evidence,observationKey:p.observationKey};
}
export function assessBuild459(checks:readonly {expected_access:string;observed_access:string;session_evidence:string}[]){
 const tested=checks.filter(c=>c.observed_access!=="NOT_TESTED");
 const mismatches=tested.filter(c=>c.observed_access!==c.expected_access);
 const simulated=checks.filter(c=>c.session_evidence==="SIMULATED");
 const separatelySessionReported=tested.filter(c=>c.session_evidence==="SEPARATE_AUTHENTICATED_SESSIONS");
 return {recorded:checks.length,testedReported:tested.length,roleBoundaryMismatches:mismatches.length,
  simulated:simulated.length,separateSessionClaims:separatelySessionReported.length,
  independentlyVerified:0,certification:"UNVERIFIED" as const,
  warning:"Role reports and locally simulated authorization do not verify live peer session permissions"};
}
