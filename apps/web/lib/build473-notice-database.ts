import {randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {readBuild472Protected} from "./build472-heartbeat-database";
import {build473Notices,type Build473SweepRow} from "./build473-notice-policy";
export async function runBuild473NotificationSweep(){
 // The existing authenticated daily cron owns writes. Never manufacture an external delivery.
 const heartbeat=await readBuild472Protected();
 return withProtectedDatabase(async client=>{
  const sweep=await client.query<Build473SweepRow>("select app_id,source_commit,detail,observed_at from app.master_build431_source_observations where sweep_id=(select sweep_id from app.master_build431_sweep_runs where observed_at<=$1::timestamptz order by observed_at desc limit 1)",[heartbeat.checkedAt]);
  const notices=build473Notices(heartbeat,sweep.rows);
  let inserted=0;
  for(const n of notices){
   const r=await client.query("insert into app.master_build473_notices(notice_id,app_id,kind,evidence_key,source_commit,observed_at) values($1,$2,$3,$4,$5,$6) on conflict(evidence_key) do nothing returning notice_id",[randomUUID(),n.appId,n.kind,n.evidenceKey,n.sourceCommit,n.observedAt]);
   inserted+=r.rowCount??0;
  }
  return {build:473,observations: notices.length,newNotices:inserted,externalDeliveryVerified:false};
 });
}
type NoticeRow={notice_id:string;app_id:string;kind:string;source_commit:string|null;observed_at:Date;created_at:Date;acknowledged_at:Date|null};
export async function readBuild473Dashboard(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner"&&role!=="operator")throw new Error("build473_sysop_required");
  const rows=await client.query<NoticeRow>("select n.notice_id,n.app_id,n.kind,n.source_commit,n.observed_at,n.created_at,a.acknowledged_at from app.master_build473_notices n left join app.master_build473_notice_acks a using(notice_id) order by (a.notice_id is null) desc,n.created_at desc limit 100");
  return {canAcknowledge:role==="owner",rows:rows.rows.map(r=>({...r,observed_at:r.observed_at.toISOString(),created_at:r.created_at.toISOString(),acknowledged_at:r.acknowledged_at?.toISOString()??null}))};
 });
}
export async function acknowledgeBuild473Notice(userId:string,noticeId:string){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(noticeId))throw new Error("build473_notice_invalid");
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner")throw new Error("build473_owner_required");
  const exists=await client.query("select notice_id from app.master_build473_notices where notice_id=$1",[noticeId]);
  if(!exists.rowCount)throw new Error("build473_notice_not_found");
  await client.query("insert into app.master_build473_notice_acks(notice_id,actor_user_id) values($1,$2) on conflict(notice_id) do nothing",[noticeId,userId]);
 });
}
