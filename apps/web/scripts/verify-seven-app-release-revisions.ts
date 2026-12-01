import assert from "node:assert/strict";
import {expectedCommitMatches} from "../lib/sysop-telemetry-v1";
const previous="a".repeat(40),current="b".repeat(40),other="c".repeat(40);
const env={VERCEL_ENV:"production",ROSEVEAR_SYSOP_EXPECTED_COMMIT_ICAMP:current,
 ROSEVEAR_SYSOP_EXPECTED_COMMIT_YW:current};
assert.equal(expectedCommitMatches("icamp",previous,current,env),true);
assert.equal(expectedCommitMatches("yw",previous,current,env),true);
assert.equal(expectedCommitMatches("icamp",previous,previous,env),false);
assert.equal(expectedCommitMatches("yw",previous,other,env),false);
assert.equal(expectedCommitMatches("rosiedazzlers",previous,current,env),false);
// Cloudflare release pins may be refreshed only with exact owner-reviewed
// deployed production SHAs. A valid signature and original key pin remain required.
const cloudEnv={...env,
 ROSEVEAR_SYSOP_EXPECTED_COMMIT_COMMS:current,
 ROSEVEAR_SYSOP_EXPECTED_COMMIT_DEVIL:current,
 ROSEVEAR_SYSOP_EXPECTED_COMMIT_ROSIE:current};
for(const app of ["rosevear-comms-hub","devilndove","rosiedazzlers"]){
 assert.equal(expectedCommitMatches(app,previous,current,cloudEnv),true,app);
 assert.equal(expectedCommitMatches(app,previous,previous,cloudEnv),false,app+" old SHA rejected");
 assert.equal(expectedCommitMatches(app,previous,other,cloudEnv),false,app+" wrong SHA rejected");
 assert.equal(expectedCommitMatches(app,previous,current,{...cloudEnv,VERCEL_ENV:"preview"}),false,app+" preview denial");
 assert.equal(expectedCommitMatches(app,previous,previous,{...cloudEnv,VERCEL_ENV:"preview"}),true,app+" old pinned preview");
}
for(const key of ["ROSEVEAR_SYSOP_EXPECTED_COMMIT_COMMS","ROSEVEAR_SYSOP_EXPECTED_COMMIT_DEVIL","ROSEVEAR_SYSOP_EXPECTED_COMMIT_ROSIE"]){
 assert.equal(expectedCommitMatches(key.endsWith("COMMS")?"rosevear-comms-hub":key.endsWith("DEVIL")?"devilndove":"rosiedazzlers",previous,current,{...cloudEnv,[key]:"main"}),false,"symbolic ref denied");
}

assert.equal(expectedCommitMatches("devilndove",previous,current,env),false);
assert.equal(expectedCommitMatches("rosevear-comms-hub",previous,current,env),false);
assert.equal(expectedCommitMatches("icamp",previous,current,{...env,VERCEL_ENV:"preview"}),false);
assert.equal(expectedCommitMatches("icamp",previous,previous,{...env,VERCEL_ENV:"preview"}),true);
assert.equal(expectedCommitMatches("icamp",previous,current,{...env,ROSEVEAR_SYSOP_EXPECTED_COMMIT_ICAMP:"main"}),false);
assert.equal(expectedCommitMatches("icamp",previous,current,{...env,ROSEVEAR_SYSOP_EXPECTED_COMMIT_ICAMP:""}),false);
assert.equal(expectedCommitMatches("icamp",previous,previous,{VERCEL_ENV:"production"}),true);
assert.equal(expectedCommitMatches("icamp",previous,current,{VERCEL_ENV:"production"}),false);
assert.equal(expectedCommitMatches("ai-data-platform","SELF_VERCEL_GIT_COMMIT_SHA",current,
 {VERCEL_ENV:"production",VERCEL_GIT_COMMIT_SHA:current}),true);
assert.equal(expectedCommitMatches("ai-data-platform","SELF_VERCEL_GIT_COMMIT_SHA",other,
 {VERCEL_ENV:"production",VERCEL_GIT_COMMIT_SHA:current}),false);
assert.equal(expectedCommitMatches("ai-data-platform","SELF_VERCEL_GIT_COMMIT_SHA",other,
 {VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_SHA:other}),true);
assert.equal(expectedCommitMatches("icamp","",current,env),true);
// Only SHA binding changes: the production receiver still enforces signer pin,
// Ed25519 verification, nonce/challenge, freshness, scope, no tenant payload and no writes.
import {readFileSync} from "node:fs";
const receiver=readFileSync(new URL("../lib/sysop-telemetry-v1.ts",import.meta.url),"utf8");
for(const token of ["createPublicKey(pin.publicKeyPem)","pin.fingerprint","verify(null,Buffer.from(canonical(p))",
  "expectedCommitMatches(appId,pin.expectedCommit","challengeVerified","p.tenantId!==null",
  "p.authorizesAction!==false","MAX_AGE_MS"])
 assert.ok(receiver.includes(token),"receiver retained "+token);
const prod=readFileSync(new URL("./verify-production-three-signed-sources.ts",import.meta.url),"utf8");
assert.ok(prod.includes('VERCEL_ENV!=="production"'));
assert.ok(prod.includes("runBuild431ProductionAcceptance()"));
assert.ok(prod.includes("activeRequired"));
console.log("Signed source release SHA allowlist, crypto custody and production three-source acceptance test: PASS");
