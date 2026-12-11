import {withUserDatabase} from "./database";
export async function listBuild503HeldSchedule(userId:string,from:Date,to:Date){
 return withUserDatabase(userId,async client=>{
  const result=await client.query(`select * from (
   select distinct on (workspace_id,canonical_tenant_key,source_application_id,destination_application_id,source_record_id)
   schedule_id,workspace_id,canonical_tenant_key,source_application_id,destination_application_id,source_record_id,status,start_at,end_at,staff_record_ids,equipment_record_ids
   from app.shared_schedule_items
   order by workspace_id,canonical_tenant_key,source_application_id,destination_application_id,source_record_id,created_at desc,schedule_id desc
  ) latest where status in ('confirmed','tentative') and start_at < $2 and (end_at > $1 or (end_at is null and start_at >= $1))
  order by start_at,schedule_id limit 501`,[from.toISOString(),to.toISOString()]);
  return {truncated:result.rows.length>500,items:result.rows.slice(0,500).map(row=>({
   scheduleId:String(row.schedule_id),workspaceId:String(row.workspace_id),canonicalTenantKey:String(row.canonical_tenant_key),sourceApplicationId:String(row.source_application_id),destinationApplicationId:String(row.destination_application_id),sourceRecordId:String(row.source_record_id),status:String(row.status),startAt:new Date(String(row.start_at)),endAt:row.end_at?new Date(String(row.end_at)):null,staffRecordIds:Array.isArray(row.staff_record_ids)?row.staff_record_ids.map(String):[],equipmentRecordIds:Array.isArray(row.equipment_record_ids)?row.equipment_record_ids.map(String):[]
  }))};
 });
}
