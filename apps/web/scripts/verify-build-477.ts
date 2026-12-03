import assert from "node:assert/strict";
import {generateKeyPairSync,sign} from "node:crypto";
import {readFileSync} from "node:fs";
import {verifyBuild477Identity} from "../lib/build477-provider-identity";
const pair=generateKeyPairSync("rsa",{modulusLength:2048}),jwk={...pair.publicKey.export({format:"jwk"}),kid:"fixture-key",alg:"RS256",use:"sig"};
const now=Date.parse("2026-12-03T15:00:00Z"),n=now/1000,team="johns-projects-8f256ece";
const claims={iss:"https://oidc.vercel.com/"+team,aud:"https://vercel.com/"+team,sub:"owner:"+team+":project:ai-data-platform:environment:production",owner:team,owner_id:"team_77mBUmJKBlSKp9TZc9TP04pl",project:"ai-data-platform",project_id:"prj_c77qYbWkCLnC2XcfZupHh3ITo1HF",environment:"production",iat:n-60,nbf:n-60,exp:n+3540};
const encode=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString("base64url");
function token(c:Record<string,unknown>,header:Record<string,unknown>={alg:"RS256",typ:"JWT",kid:"fixture-key"}){const body=encode(header)+"."+encode(c);return body+"."+sign("RSA-SHA256",Buffer.from(body),pair.privateKey).toString("base64url");}
assert.equal(verifyBuild477Identity(token(claims),{keys:[jwk]},now)?.provider,"VERCEL_OIDC");
assert.equal(verifyBuild477Identity(token({...claims,iss:"https://oidc.vercel.com"}),{keys:[jwk]},now)?.environment,"production");
for(const x of [{...claims,iss:"https://example.com"},{...claims,aud:"wrong"},{...claims,sub:"wrong"},{...claims,owner_id:"wrong"},{...claims,project_id:"wrong"},{...claims,environment:"preview"},{...claims,exp:n},{...claims,iat:n+1},{...claims,exp:n+4000},{...claims,user_id:"fixture"}])assert.equal(verifyBuild477Identity(token(x),{keys:[jwk]},now),null);
assert.equal(verifyBuild477Identity(token(claims,{alg:"none",typ:"JWT",kid:"fixture-key"}),{keys:[jwk]},now),null);
assert.equal(verifyBuild477Identity(token(claims,{alg:"RS256",typ:"JWT",kid:"fixture-key",jku:"https://example.com"}),{keys:[jwk]},now),null);
assert.equal(verifyBuild477Identity(token(claims),{keys:[jwk,jwk]},now),null);
assert.equal(verifyBuild477Identity(token(claims),{keys:[]},now),null);
const db=readFileSync(new URL("../lib/build477-provider-database.ts",import.meta.url),"utf8");assert.match(db,/on conflict\(token_digest\) do nothing/);assert.match(db,/receiverCertified:false/);assert.match(db,/current_master_sysop_role/);
console.log("Build 477 provider signature, exact project/environment/subject, expiry and no grant authority: PASS");
