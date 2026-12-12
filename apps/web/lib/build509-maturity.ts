import {BUILD_405_APPLICATION_IDS} from "./master-assurance-renewal-security-comms-recertification";
import {BUILD_424_LOCAL_DOMAINS,type evaluateBuild424} from "./master-operational-maturity-closure";
import type {evaluateBuild425} from "./master-live-operational-evidence-control-plane";
import type {readBuild471LiveSignedSources} from "./build435-peer-release-ledger-database";
import type {evaluateBuild418RecoveryRollback} from "./master-cross-application-recovery-rollback";
type Maturity=ReturnType<typeof evaluateBuild424>;
type Operational=ReturnType<typeof evaluateBuild425>;
type Signed=Awaited<ReturnType<typeof readBuild471LiveSignedSources>>;
type Recovery=ReturnType<typeof evaluateBuild418RecoveryRollback>;
type State="VERIFIED"|"MISSING"|"INVALID"|"UNKNOWN";
const slot=(missing:readonly string[],invalid:readonly string[],id:string):State=>missing.includes(id)?"MISSING":invalid.includes(id)?"INVALID":"VERIFIED";
export function build509Maturity(input:{maturity:Maturity|null;operational:Operational|null;signed:Signed|null;recovery:Recovery|null},now=new Date()){
 const rows=BUILD_405_APPLICATION_IDS.map(appId=>{
  const local=BUILD_424_LOCAL_DOMAINS.map(domain=>({domain,state:input.maturity?slot(input.maturity.missingLocal,input.maturity.invalidLocal,appId+"::"+domain):"UNKNOWN" as const}));
  const source=input.operational?.sources.find(s=>s.appId===appId);
  const receipts=input.signed?.rows.filter(s=>s.appId===appId)??[];
  const receipt=receipts.length===1?receipts[0]:null;
  const fresh=!!receipt&&Date.parse(receipt.recordedAt)<=now.getTime()&&Date.parse(receipt.expiresAt)>now.getTime();
  const signedTransport:State=!input.signed?"UNKNOWN":!receipts.length?"MISSING":receipt&&fresh&&receipt.signedVerified&&receipt.challengeWindowActive&&receipt.transportVerified?"VERIFIED":"INVALID";
  const acceptance:State=!input.operational?"UNKNOWN":!source?.review?"MISSING":source.accepted&&source.enrolled?"VERIFIED":"INVALID";
  const databaseRecovery:State=input.recovery?slot(input.recovery.missingExerciseSlots,input.recovery.invalidExerciseSlots,appId+"::DATABASE_RECOVERY"):"UNKNOWN";
  const rollback:State=input.recovery?slot(input.recovery.missingRollbackApps,input.recovery.invalidRollbackApps,appId):"UNKNOWN";
  return {appId,local,signedTransport,acceptance,databaseRecovery,rollback,observedSourceRevision:receipt?.sourceCommit??null,sourceRevisionIsCurrentMain:false};
 });
 const local=rows.flatMap(r=>r.local);
 return {rows,localCoverage:{verified:local.filter(x=>x.state==="VERIFIED").length,missing:local.filter(x=>x.state==="MISSING").length,invalid:local.filter(x=>x.state==="INVALID").length,unknown:local.filter(x=>x.state==="UNKNOWN").length,total:local.length},relationshipCoverage:input.maturity?{total:input.maturity.counts.requiredDirectionalSlots,verified:input.maturity.counts.requiredDirectionalSlots-input.maturity.missingRelationships.length-input.maturity.invalidRelationships.length}:null,signedTransportCount:input.signed?rows.filter(r=>r.signedTransport==="VERIFIED").length:null,liveAcceptanceCount:input.operational?rows.filter(r=>r.acceptance==="VERIFIED").length:null,rebootWitness:input.operational?.summary.independentOriginalHostRebootWitness??null,overallCompletionPercent:null,independentSuiteCertification:false};
}
