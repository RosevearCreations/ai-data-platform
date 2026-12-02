import {createHash} from "node:crypto";
import type {evaluateBuild472} from "./build472-heartbeat-policy";
export type Build473Kind="HEARTBEAT_OVERDUE"|"NO_EVIDENCE"|"INVALID_LATEST_EVIDENCE"|"TELEMETRY_RESUMED"|"SIGNED_REVISION_DRIFT"|"PROVIDER_REVISION_RECONCILED";
export type Build473Notice={appId:string;kind:Build473Kind;evidenceKey:string;sourceCommit:string|null;observedAt:string};
export type Build473SweepRow={app_id:string;source_commit:string|null;detail:string;observed_at:Date};
export function build473Notices(heartbeat:ReturnType<typeof evaluateBuild472>,sweep:readonly Build473SweepRow[]):Build473Notice[]{
 const notices:Build473Notice[]=[];
 function append(appId:string,kind:Build473Kind,identity:string,commit:string|null,observedAt:string){
  if(commit!==null&&!/^[a-f0-9]{40}$/.test(commit))return;
  notices.push({appId,kind,evidenceKey:createHash("sha256").update(JSON.stringify([appId,kind,identity])).digest("hex"),sourceCommit:commit,observedAt});
 }
 for(const row of heartbeat.rows){
  if(row.state==="HEARTBEAT_OVERDUE"||row.state==="NO_EVIDENCE"||row.state==="INVALID_LATEST_EVIDENCE")append(row.appId,row.state,row.lastReceiptId??"no_admitted_receipt",row.sourceCommit,heartbeat.checkedAt);
  if(row.recoveryObserved&&row.lastReceiptId)append(row.appId,"TELEMETRY_RESUMED",row.lastReceiptId,row.sourceCommit,heartbeat.checkedAt);
  const latest=sweep.find(s=>s.app_id===row.appId);
  if(!latest||!latest.source_commit||!Number.isFinite(latest.observed_at.getTime())||latest.observed_at.getTime()>Date.parse(heartbeat.checkedAt))continue;
  if(latest.detail==="VERIFIED_SIGNATURE_COMMIT_DRIFT")append(row.appId,"SIGNED_REVISION_DRIFT",latest.source_commit,latest.source_commit,latest.observed_at.toISOString());
  if(/^v12_signed_challenge_verified_provider_revision_dpl_[A-Za-z0-9]+$/.test(latest.detail))append(row.appId,"PROVIDER_REVISION_RECONCILED",latest.source_commit,latest.source_commit,latest.observed_at.toISOString());
 }
 return notices;
}
