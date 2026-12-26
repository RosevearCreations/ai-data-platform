// Disposable GitHub Actions service only. No production secrets or external web requests.
const assert=require("node:assert/strict");
const {randomUUID,randomBytes,createHash}=require("node:crypto");
const {spawn,execFileSync}=require("node:child_process");
const {mkdtempSync,rmSync}=require("node:fs");
const {tmpdir}=require("node:os");
const path=require("node:path");
const {Client}=require("pg");
const origin="http://localhost:3000";

async function main(){
  assert.equal(process.env.GITHUB_ACTIONS,"true");
  assert.equal(process.env.BETTER_AUTH_URL,origin);
  assert.equal(process.env.DATABASE_URL,"postgresql://postgres:postgres@127.0.0.1:5432/ai_data_platform_test?sslmode=verify-full&sslrootcert=/tmp/ql467-ci-postgres.crt");
  const db=new Client({connectionString:process.env.DATABASE_URL});
  await db.connect();
  const dir=mkdtempSync(path.join(tmpdir(),"browser527-"));
  let server;
  try {
    assert.equal((await db.query("select current_database() as db")).rows[0].db,"ai_data_platform_test");
    execFileSync("npm",["install","--prefix",dir,"--no-audit","--no-fund","--ignore-scripts","playwright-core@1.55.1"],{timeout:60000});
    const email="test-"+randomUUID()+"@example.invalid",password=randomBytes(32).toString("hex");
    server=spawn(process.execPath,[require.resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p","3000"],{stdio:"inherit"});
    for(let i=0;i<60;i++){
      if(server.exitCode!==null) throw Error("Local server exited");
      if(await fetch(origin+"/sign-in",{redirect:"error"}).then(r=>r.ok).catch(()=>false))break;
      await new Promise(r=>setTimeout(r,500));
    }
    const signup=await fetch(origin+"/api/auth/sign-up/email",{method:"POST",redirect:"error",
      headers:{origin,"content-type":"application/json"},body:JSON.stringify({name:"TEST Journey",email,password})});
    assert.equal(signup.ok,true,"Synthetic signup status "+signup.status);
    const actor=(await signup.json()).user.id;
    const workspace=randomUUID(),endpoint=randomUUID(),key="whk_"+randomBytes(12).toString("hex");
    const receipt="whr_"+randomBytes(16).toString("hex"),event="evt_"+randomUUID();
    const type="rosiedazzlers.booking.handover.summary";
    const now=Date.now();
    const data={purpose:"OPERATIONS_SUMMARY",companyId:"TEST-shop",version:2,currency:"CAD",
      subtotalMinor:10000,taxMinor:1300,creditMinor:0,totalMinor:11300,bookingId:"TEST-appointment",
      vehicleRef:"TEST-car",handoverRef:"TEST-release",accepted:true,status:"handed_over",
      startUtc:new Date(now-8*3600000).toISOString(),endUtc:new Date(now-3600000).toISOString(),
      depositMinor:2000,additionalPaidMinor:9300,refundedMinor:0,balanceMinor:0};
    const body=JSON.stringify({data});
    await db.query("begin");
    await db.query("insert into app.workspaces(id,slug,name,type,profile_key) values($1,$2,'TEST journey','business','rosie-detailing')",[workspace,"test-"+workspace]);
    await db.query("insert into app.workspace_members(workspace_id,user_id,role) values($1,$2,'owner')",[workspace,actor]);
    await db.query("insert into app.master_sysop_members(user_id,role,granted_by,note) values($1,'owner',$1,'Synthetic CI only') on conflict do nothing",[actor]);
    await db.query(`insert into app.webhook_endpoints(endpoint_id,endpoint_key,workspace_id,source_application_id,
      environment,tenant_id,display_name,key_id,secret_env_var,enabled,allowed_event_types,created_by,updated_by)
      values($1,$2,$3,'rosiedazzlers','nonproduction','TEST-shop','TEST journey','whk-key-test527','TEST_ONLY_527',true,$4,$5,$5)`,
      [endpoint,key,workspace,JSON.stringify([type]),actor]);
    await db.query("select set_config('app.webhook_endpoint_key',$1,true)",[key]);
    await db.query(`insert into app.webhook_receipts(receipt_id,endpoint_id,workspace_id,source_application_id,
      environment,tenant_id,event_id,event_type,event_occurred_at,request_timestamp_ms,body_sha256,
      payload_size_bytes,event_envelope,receipt_payload,receipt_signature)
      values($1,$2,$3,'rosiedazzlers','nonproduction','TEST-shop',$4,$5,now(),$6,$7,$8,$9,'{"synthetic":true}',repeat('T',43))`,
      [receipt,endpoint,workspace,event,type,now,createHash("sha256").update(body).digest("hex"),Buffer.byteLength(body),body]);
    await db.query("commit");
    console.log("Synthetic booking committed to disposable service");
    execFileSync(process.execPath,["scripts/owner-journey.cjs"],{timeout:150000,stdio:"inherit",
      env:{...process.env,NODE_PATH:path.join(dir,"node_modules"),TEST_OWNER_EMAIL:email,
        TEST_OWNER_PASSWORD:password,TEST_RECEIPT_ID:receipt,TEST_WORKSPACE_ID:workspace}});
    const reviewed=await db.query(`select outcome,checked,attempts,
      due_at-last_run between interval '23 hours 59 minutes' and interval '24 hours 1 minute' as scheduled
      from app.ledger_reviews where actor=$1`,[actor]);
    assert.deepEqual(reviewed.rows,[{outcome:"review",checked:0,attempts:0,scheduled:true}]);
    await db.query("begin");
    await db.query("set local role ai_data_runtime");
    await db.query("select set_config('app.user_id','TEST-unrelated',true)");
    for(const sql of ["select actor from app.ledger_reviews where actor=$1",
      "update app.ledger_reviews set attempts=1 where actor=$1",
      "select receipt_id from app.webhook_receipts where receipt_id=$1"]){
      const check=await db.query(sql,[sql.includes("receipt")?receipt:actor]);
      assert.equal(check.rowCount,0);
    }
    await db.query("rollback");
    console.log("Synthetic schedule and receipt isolation passed");
  } finally {
    server?.kill();
    await db.end();
    rmSync(dir,{recursive:true,force:true});
  }
}
main().catch(e=>{console.error(e.code??e.name,e.constraint??"",e.stack?.split("\n").filter(l=>l.includes("ci-owner-journey.cjs")));process.exitCode=1;});
