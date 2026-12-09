import {BUILD_405_APPLICATION_IDS} from "./master-assurance-renewal-security-comms-recertification";
import type {evaluateBuild418RecoveryRollback} from "./master-cross-application-recovery-rollback";

export function build493RecoveryCoverage(model:ReturnType<typeof evaluateBuild418RecoveryRollback>){
 const rows=BUILD_405_APPLICATION_IDS.map(appId=>{
  const slot=appId+"::DATABASE_RECOVERY";
  const databaseRecovery=model.missingExerciseSlots.includes(slot)?"MISSING":model.invalidExerciseSlots.includes(slot)?"INVALID":"VERIFIED";
  const rollback=model.missingRollbackApps.includes(appId)?"MISSING":model.invalidRollbackApps.includes(appId)?"INVALID":"VERIFIED";
  return {appId,databaseRecovery,rollback,backupFreshness:"UNKNOWN" as const,restorePointAgeMinutes:null,measuredRpoMinutes:null};
 });
 return {build:493,rows,verifiedDatabaseRecovery:rows.filter(r=>r.databaseRecovery==="VERIFIED").length,verifiedRollback:rows.filter(r=>r.rollback==="VERIFIED").length,denominator:rows.length,backupCertification:false,automaticRestoreAuthorized:false};
}
