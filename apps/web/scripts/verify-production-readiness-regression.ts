import "./check-migration-review";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {authPool,checkProductionDatabaseReadiness,closeDatabasePools} from "../lib/database";
import {verifyForegroundRefresh} from "./check-foreground-refresh";
async function main(){
 await verifyForegroundRefresh();
 const source=readFileSync(new URL("../lib/database.ts",import.meta.url),"utf8");
 assert.ok(source.includes(`to_regclass('auth."user"') is not null as user_table_exists`));
 assert.ok(source.includes("to_regclass('app.schema_migrations') is not null as migration_table_exists"));
 assert.ok(source.includes("authSchema.rows[0]?.user_table_exists === true"));
 assert.ok(!source.includes('user_table === "auth.user"'));
 if(process.env.GITHUB_ACTIONS==="true"){
  try{
   execFileSync(process.execPath,["--import","tsx","scripts/review-release-migrations.ts"],{stdio:"inherit"});
   const target=new URL(process.env.DATABASE_URL??"");
   assert.equal(target.hostname,"127.0.0.1");
   assert.equal(target.pathname,"/ai_data_platform_test");
   assert.equal(target.port,"5432");
   assert.equal(target.searchParams.get("sslmode"),"verify-full");
   const snapshot=()=>authPool.query("select name,applied_at::text as stamp from app.schema_migrations order by name");
   const before=await snapshot();
   const output=execFileSync(process.execPath,["--import","tsx","scripts/migrate.ts"],{encoding:"utf8",timeout:60000});
   assert.ok(output.includes(`Migration inventory: ${before.rows.length} files, 0 pending`));
   assert.doesNotMatch(output,/^Applied /m);
   assert.deepEqual((await snapshot()).rows,before.rows);
   console.log("Repeat migration left all applied names and timestamps unchanged",before.rows.length);
   const actual=await checkProductionDatabaseReadiness();
   assert.equal(actual.authSchemaReady,true,"existing quoted auth.user relation must be detected");
   assert.equal(actual.applicationSchemaReady,true);
   assert.equal(actual.ready,true);
   assert.ok(actual.migrationCount>0);
   const q=await authPool.query<{missing:boolean}>(`select to_regclass('auth.aidp_nonexistent_readiness_fixture_516') is not null as missing`);
   assert.equal(q.rows[0]?.missing,false,"absent relation must remain unavailable");
  }finally{await closeDatabasePools();}
 }
 console.log("Build 516 readiness correction: PostgreSQL relation existence and live CI database check PASS");
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
