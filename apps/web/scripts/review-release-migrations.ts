import {readdir} from "node:fs/promises";
import {authPool,closeDatabasePools} from "../lib/database";
import {reviewMigrations} from "../lib/release-migration-review";

async function main(){
  const files=await readdir(new URL("../../../db/migrations/",import.meta.url));
  const c=await authPool.connect();
  try {
    await c.query("begin read only");
    await c.query("set local statement_timeout='10s'");
    const result=await c.query<{name:string}>("select name from app.schema_migrations");
    const history=reviewMigrations(files,result.rows.map(r=>r.name));
    const required=["auth.\"user\"","app.workspaces","app.webhook_receipts","app.business_event_scope_reservations"];
    if(files.includes("0217_build523_inference_budget.sql")) required.push("app.inference_attempts");
    if(files.includes("0218_build525_reviews.sql")) required.push("app.ledger_reviews");
    const missing=await c.query<{relation:string}>("select relation from unnest($1::text[]) as required(relation) where to_regclass(relation) is null",[required]);
    const aligned=history.status==="MATCH" && missing.rowCount===0;
    console.log(JSON.stringify({history,missingRelations:missing.rows.map(r=>r.relation),aligned}));
    if(!aligned) process.exitCode=1;
  } finally {
    try {await c.query("rollback");} finally {c.release();}
  }
}
void main().catch(()=>{
  console.error("Release schema review unavailable. Check database access and migration table.");
  process.exitCode=1;
}).finally(()=>closeDatabasePools());
