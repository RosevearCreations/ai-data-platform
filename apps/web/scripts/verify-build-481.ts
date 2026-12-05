import assert from "node:assert/strict";
import {generateKeyPairSync,sign,randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {verifyBuild481Exchange,BUILD481_AUDIENCE,BUILD481_ISSUER} from "../lib/build481-provider-exchange";
const pair=generateKeyPairSync("rsa",{modulusLength:2048}),jwk={...pair.publicKey.export({format:"jwk"}),kid:"fixture-key",alg:"RS256",use:"sig"};
const now=Date.parse("2026-12-05T14:00:00Z"),n=now/1000,team="johns-projects-8f256ece",jti=randomUUID();
const c={iss:BUILD481_ISSUER,aud:"https://vercel.com/"+team,sub:"owner:"+team+":project:ai-data-platform:environment:production",owner:team,owner_id:"team_77mBUmJKBlSKp9TZc9TP04pl",project:"ai-data-platform",project_id:"prj_c77qYbWkCLnC2XcfZupHh3ITo1HF",environment:"production",iat:n-60,nbf:n-60,exp:n+3540};
const e={...c,aud:BUILD481_AUDIENCE,iat:n,jti,act:{aud:c.aud,iat:c.iat}};
const encode=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString("base64url");
function token(v:Record<string,unknown>){const s=encode({alg:"RS256",typ:"JWT",kid:"fixture-key"})+"."+encode(v);return s+"."+sign("RSA-SHA256",Buffer.from(s),pair.privateKey).toString("base64url");}
const native=token(c),check=(v:Record<string,unknown>)=>verifyBuild481Exchange(native,token(v),jti,{keys:[jwk]},now);
assert.ok(check(e));for(const v of [{...e,aud:c.aud},{...e,jti:randomUUID()},{...e,act:{aud:"wrong",iat:c.iat}},{...e,act:{aud:c.aud,iat:n}},{...e,exp:c.exp+1},{...e,environment:"preview"},{...e,iat:n-40},{...e,iss:"https://oidc.vercel.com"}])assert.equal(check(v),null);
assert.equal(verifyBuild481Exchange(native,native,jti,{keys:[jwk]},now),null);
const db=readFileSync(new URL("../lib/build481-provider-exchange-database.ts",import.meta.url),"utf8");assert.match(db,/brokerEnrolled:false/);assert.match(db,/token_digest=\$3/);assert.match(db,/READBACK_MISMATCH/);
const x=readFileSync(new URL("../lib/build481-provider-exchange.ts",import.meta.url),"utf8");assert.match(x,/https:\/\/oidc.vercel.com\/~token/);assert.match(x,/redirect:"error"/);assert.doesNotMatch(x,/fetch\(BUILD481_AUDIENCE/);
console.log("Build 481 genuine provider exchange verification, audience/JTI/actor/expiry and custody boundaries: PASS");
