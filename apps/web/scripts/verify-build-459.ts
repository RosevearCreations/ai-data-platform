import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseBuild459,assessBuild459,ROLE_MATRIX} from "../lib/build459-role-check-policy";
const valid={attemptId:"123e4567-e89b-42d3-a456-426614174000",actorRole:"GUEST",targetRole:"STAFF",
 actionKey:"STAFF_CASE_RESOLVE",expectedAccess:"DENY",observedAccess:"NOT_TESTED",
 sessionEvidence:"SIMULATED",evidenceRef:null,observationKey:"site12_001"};
assert.equal(parseBuild459(valid).observedAccess,"NOT_TESTED");
assert.throws(()=>parseBuild459({...valid,observedAccess:"DENY"}),/role_check_requires_evidence/);
assert.throws(()=>parseBuild459({...valid,customerAddress:"secret"}),/unexpected_role_check_field/);
assert.equal(assessBuild459([{expected_access:"DENY",observed_access:"ALLOW",session_evidence:"OWNER_REPORT"}]).roleBoundaryMismatches,1);
assert.equal(assessBuild459([{expected_access:"ALLOW",observed_access:"ALLOW",session_evidence:"SIMULATED"}]).independentlyVerified,0);
assert.ok(ROLE_MATRIX.some(x=>x.app==="ICAMP"&&x.expected==="DENY"));
assert.ok(ROLE_MATRIX.some(x=>x.app==="YARD_WORKERS"&&x.expected==="DENY"));
for(const app of ["ROSIE_DAZZLERS","DEVIL_N_DOVE"])assert.ok(ROLE_MATRIX.some(x=>x.app===app));
const sql=readFileSync(new URL("../../../db/migrations/0206_master_build459_role_journey_checks.sql",import.meta.url),"utf8");
assert.match(sql,/force row level security/);assert.match(sql,/current_master_sysop_role\(\)='owner'/);
assert.match(sql,/references app.master_build458_journey_attempts/);
assert.match(sql,/revoke update,delete/);
const db=readFileSync(new URL("../lib/build459-role-check-database.ts",import.meta.url),"utf8");
assert.match(db,/attempt_actor_role_mismatch/);assert.match(db,/role_check_idempotency_conflict/);
assert.match(db,/on conflict\(attempt_id,action_key,actor_role,target_role,observation_key\) do nothing/);
const api=readFileSync(new URL("../app/api/owner-role-journey-checks/route.ts",import.meta.url),"utf8");
assert.match(api,/cross_origin_denied/);assert.match(api,/authentication_required/);
const page=readFileSync(new URL("../app/owner-role-journey-checks/page.tsx",import.meta.url),"utf8");
assert.match(page,/independently verified/i);
console.log("Build 459 owner-only role-test matrix, mismatched privileges, role-bound attempts and fail-closed certification: PASS");
