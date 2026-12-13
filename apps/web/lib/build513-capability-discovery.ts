import {BUILD_438_PROFILES} from "./build438-interface-drift-observatory";
const SHA=/^[a-f0-9]{40}$/;
export type CapabilityObservation={appId:string;commit:string|null;protocol:string|null;receiptId:string|null;recordedAtMs:number;expiresAtMs:number;signatureVerified:boolean;challengeVerified:boolean;identityVerified:boolean;privacyVerified:boolean;replayVerified:boolean;closureMatched:boolean;metrics:unknown;buildLabel:string|null};
export type DeploymentObservation={commit:string;deploymentId:string};
const metricNames=["requests","serverErrors","jobsCompleted","jobsFailed","queueDepth","latencyP95Ms","activeSessions"];
export function evaluateBuild513(observations:readonly CapabilityObservation[],deployments:Readonly<Record<string,DeploymentObservation|null>>,now=Date.now()){
 const rows=BUILD_438_PROFILES.map(profile=>{
  const matches=observations.filter(x=>x.appId===profile.appId),o=matches.length===1?matches[0]:null;
  const d=deployments[profile.appId],deployment=d&&SHA.test(d.commit)&&/^dpl_[A-Za-z0-9]+$/.test(d.deploymentId)?d:null;
  const identity=!!o&&!!o.receiptId&&!!o.commit&&SHA.test(o.commit)&&o.signatureVerified&&o.identityVerified&&o.privacyVerified&&o.replayVerified;
  const fresh=!!o&&Number.isFinite(o.recordedAtMs)&&Number.isFinite(o.expiresAtMs)&&o.recordedAtMs<=now&&o.expiresAtMs>now;
  const signed=identity&&fresh&&!!o?.closureMatched&&o.challengeVerified&&o.protocol==="1.2";
  const mismatch=identity&&fresh&&!!deployment&&o!.commit!==deployment.commit;
  const unsupported=identity&&fresh&&o!.protocol!=="1.2";
  const state=mismatch?"HOLD_DEPLOYED_REVISION_MISMATCH":unsupported?"HOLD_UNSUPPORTED_TELEMETRY_PROTOCOL":signed?"SIGNED_TELEMETRY_COMPATIBLE":matches.length>1?"HOLD_AMBIGUOUS_EVIDENCE":!o?"NO_SOURCE_EVIDENCE":!fresh?"STALE_SOURCE_EVIDENCE":"SOURCE_EVIDENCE_NOT_ADMITTED";
  const metrics=o?.metrics&&typeof o.metrics==="object"&&!Array.isArray(o.metrics)?o.metrics as Record<string,unknown>:{};
  const reportedMetrics=signed?metricNames.filter(k=>typeof metrics[k]==="number"&&Number.isSafeInteger(metrics[k])&&Number(metrics[k])>=0):[];
  return {appId:profile.appId,repository:profile.repository,state,sourceCommit:identity?o!.commit:null,sourceBuildLabel:identity?o!.buildLabel:null,observedProtocol:identity?o!.protocol:null,receiptId:identity?o!.receiptId:null,observedAt:identity&&Number.isFinite(o!.recordedAtMs)?new Date(o!.recordedAtMs).toISOString():null,deploymentCommit:deployment?.commit??null,deploymentId:deployment?.deploymentId??null,exactDeploymentMatched:!!deployment&&signed&&o!.commit===deployment.commit,reportedMetrics,discoveredCapabilities:signed&&!mismatch?["signed-telemetry-v1.2"]:[],requiredCapabilities:profile.requiredCapabilities,requiredEndpoints:profile.requiredEndpoints,requiredSchemas:profile.schemas,authorityBoundary:profile.authorityBoundary,fullInterfaceCompatibility:"NOT_INDEPENDENTLY_VERIFIED",authorizesAction:false};
 });
 return {schema:"rosevear.ai-data-platform.build513-capability-discovery.v1",build:513,capturedAt:new Date(now).toISOString(),denominator:7,telemetryCompatible:rows.filter(x=>x.state==="SIGNED_TELEMETRY_COMPATIBLE").length,exactDeploymentsMatched:rows.filter(x=>x.exactDeploymentMatched).length,incompatible:rows.filter(x=>x.state.startsWith("HOLD_")).length,fullInterfaceCertification:false,rows};
}
const projects={ "ai-data-platform":{alias:"ai-data-platform-beryl.vercel.app",project:"prj_c77qYbWkCLnC2XcfZupHh3ITo1HF",repo:"ai-data-platform"},icamp:{alias:"i-camp-pi.vercel.app",project:"prj_h0MDMYdA0Cc3jwTz48aQ6fghaMyQ",repo:"iCamp"},yw:{alias:"yw-alpha.vercel.app",project:"prj_qqjary7NMn04Bv5epI9rOM4XM34W",repo:"yw"}} as const;
export function parseBuild513Deployment(appId:keyof typeof projects,raw:unknown):DeploymentObservation|null{
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const p=projects[appId],x=raw as {id?:unknown;readyState?:unknown;target?:unknown;projectId?:unknown;project?:{id?:unknown};alias?:unknown;meta?:Record<string,unknown>},m=x.meta;
 if(typeof x.id!=="string"||!/^dpl_[A-Za-z0-9]+$/.test(x.id)||x.readyState!=="READY"||x.target!=="production"||(x.projectId??x.project?.id)!==p.project||!Array.isArray(x.alias)||!x.alias.includes(p.alias)||m?.githubOrg!=="RosevearCreations"||m?.githubRepo!==p.repo||m?.githubCommitRef!=="main"||typeof m.githubCommitSha!=="string"||!SHA.test(m.githubCommitSha))return null;
 return {commit:m.githubCommitSha,deploymentId:x.id};
}
export async function discoverBuild513Deployments(){
 const token=process.env.ROSEVEAR_BUILD473_VERCEL_READ_TOKEN;
 const ids=Object.keys(projects) as (keyof typeof projects)[];
 return Object.fromEntries(await Promise.all(ids.map(async appId=>{
  if(!token||process.env.VERCEL_ENV!=="production")return [appId,null] as const;
  try{
   const u=new URL("https://api.vercel.com/v13/deployments/"+projects[appId].alias);u.searchParams.set("teamId","team_77mBUmJKBlSKp9TZc9TP04pl");
   const r=await fetch(u,{headers:{authorization:"Bearer "+token,accept:"application/json"},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
   if(!r.ok||!r.body){await r.body?.cancel();return [appId,null] as const;}
   const reader=r.body.getReader(),chunks:Uint8Array[]=[];let size=0;
   try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512000){await reader.cancel();return [appId,null] as const;}chunks.push(value);}}finally{reader.releaseLock();}
   return [appId,parseBuild513Deployment(appId,JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))))] as const;
  }catch{return [appId,null] as const;}
 })));
}
