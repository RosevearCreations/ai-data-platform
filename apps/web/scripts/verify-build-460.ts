import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {assessBuild460} from "../lib/build460-release-regression-policy";
const base={source_app:"ICAMP",journey_key:"SITE12_REPAIR",role_name:"GUEST",
 device_class:"MOBILE",device_mode:"EMULATED",verification_state:"OWNER_REPORTED_NOT_INDEPENDENTLY_VERIFIED"};
const old="a".repeat(40),current="b".repeat(40);
const rows=[
 ...Array.from({length:3},(_,i)=>({...base,release_sha:old,observed_outcome:"DEMONSTRATED",observed_at:"2026-11-27T12:00:00Z"})),
 ...Array.from({length:3},(_,i)=>({...base,release_sha:current,observed_outcome:i===0?"DEMONSTRATED":"FAILED",observed_at:"2026-11-28T12:00:00Z"}))
];
const r=assessBuild460(rows);
assert.equal(r.comparisons[0].status,"REPORTED_REGRESSION");
assert.equal(r.comparisons[0].current.total,3);
assert.equal(r.comparisons[0].previous?.total,3);
assert.equal(r.comparisons[0].independentlyCertified,false);
assert.equal(r.summary.independentlyCertified,0);
assert.equal(r.coverage.find(x=>x.sourceApp==="YARD_WORKERS")?.status,"NO_OBSERVATIONS");
assert.equal(assessBuild460(rows.slice(3)).comparisons[0].status,"MISSING_BASELINE");
assert.equal(assessBuild460(rows.slice(0,2).concat(rows.slice(3))).comparisons[0].status,"INSUFFICIENT_EVIDENCE");
assert.equal(assessBuild460(rows.concat({...base,release_sha:current,observed_outcome:"UNVERIFIED",observed_at:"2026-11-28T12:00:00Z"})).comparisons[0].status,"INCOMPLETE_EVIDENCE");
assert.equal(assessBuild460(rows.concat({...base,release_sha:current,device_class:"TABLET",observed_outcome:"DEMONSTRATED",observed_at:"2026-11-28T12:00:00Z"})).comparisons.length,2);
const newestLexicalReverse=assessBuild460(rows.map(x=>({...x,release_sha:x.release_sha===old?"f".repeat(40):"0".repeat(40)})));
assert.equal(newestLexicalReverse.comparisons[0].current.releaseSha,"0".repeat(40));
const db=readFileSync(new URL("../lib/build460-release-regression-database.ts",import.meta.url),"utf8");
assert.match(db,/current_master_sysop_role/);assert.match(db,/from app.master_build458_journey_attempts/);
assert.match(db,/limit 1000/);assert.doesNotMatch(db,/insert into|update app\.master_build458/);
const api=readFileSync(new URL("../app/api/owner-release-regressions/route.ts",import.meta.url),"utf8");
assert.match(api,/authentication_required/);assert.match(api,/readBuild460OwnerRegressions/);
const page=readFileSync(new URL("../app/owner-release-regressions/page.tsx",import.meta.url),"utf8");
assert.match(page,/Missing evidence never counts as success/);
console.log("Build 460 cross-release role/device regression, missing baseline, bounded evidence and owner-only read-only policy: PASS");
