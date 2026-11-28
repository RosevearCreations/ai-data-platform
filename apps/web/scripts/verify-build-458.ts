import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validateBuild458,countBuild458} from "../lib/build458-journey-policy";
const now=new Date("2026-11-28T18:00:00Z");
const input={sourceApp:"ICAMP",journeyKey:"SITE12_REPAIR",releaseSha:"a".repeat(40),
 roleName:"GUEST",deviceClass:"MOBILE",deviceMode:"EMULATED",attemptKey:"site12_001",
 observedOutcome:"FAILED",provenance:"AUTOMATED_TEST",evidenceRef:null,observedAt:"2026-11-28T17:00:00Z"};
assert.equal(validateBuild458(input,now).observedOutcome,"FAILED");
assert.throws(()=>validateBuild458({...input,observedOutcome:"DEMONSTRATED"},now),/demonstration_requires_reference/);
assert.throws(()=>validateBuild458({...input,observedOutcome:"DEMONSTRATED",evidenceRef:"test-run:1234"},now),/./);
assert.equal(validateBuild458({...input,observedOutcome:"DEMONSTRATED",evidenceRef:"test-run:12345678"},now).observedOutcome,"DEMONSTRATED");
assert.throws(()=>validateBuild458({...input,roleName:"GUEST",rawCustomerAddress:"secret"},now),/unexpected_journey_field/);
assert.throws(()=>validateBuild458({...input,observedAt:"2027-01-01T00:00:00Z"},now),/observation_time_out_of_bounds/);
assert.equal(countBuild458([{observed_outcome:"DEMONSTRATED"},{observed_outcome:"FAILED"}]).independentlyVerifiedSuccessRate,null);
const migration=readFileSync(new URL("../../../db/migrations/0205_master_build458_journey_evidence_registry.sql",import.meta.url),"utf8");
assert.match(migration,/force row level security/);
assert.match(migration,/current_master_sysop_role\(\)='owner'/);
assert.match(migration,/revoke update,delete/);
assert.match(migration,/b458_unique_attempt/);
const database=readFileSync(new URL("../lib/build458-journey-database.ts",import.meta.url),"utf8");
assert.match(database,/attempt_key_conflict/);
assert.match(database,/on conflict\(source_app,journey_key,release_sha,role_name,device_class,attempt_key\) do nothing/);
const api=readFileSync(new URL("../app/api/owner-journey-evidence/route.ts",import.meta.url),"utf8");
assert.match(api,/authentication_required/);
assert.match(api,/recordBuild458OwnerAttempt/);
const page=readFileSync(new URL("../app/owner-journey-evidence/page.tsx",import.meta.url),"utf8");
assert.match(page,/not independently certified/);
console.log("Build 458 evidence contract, owner RLS, idempotency and no-fabrication controls: PASS");
