import assert from "node:assert/strict";
import {generateKeyPairSync,createHash,sign} from "node:crypto";
import {readFileSync} from "node:fs";
import {canonical476,parseBuild476Grants,verifyBuild476Proof,BUILD476_SCHEMA} from "../lib/build476-operational-proof";
function key(){const pair=generateKeyPairSync("ed25519");return {...pair,pin:{publicKeyPem:pair.publicKey.export({type:"spki",format:"pem"}).toString(),fingerprint:createHash("sha256").update(pair.publicKey.export({type:"spki",format:"der"})).digest("hex")}};}
const s=key(),b=key(),d=key(),now=Date.parse("2026-12-03T12:00:00Z"),digest=(x:string)=>x.repeat(64);
const grant={sourceApp:"ai-data-platform",destinationApp:"icamp",tenantDigest:digest("a"),source:s.pin,broker:b.pin,destination:d.pin};
const grants=parseBuild476Grants(JSON.stringify([grant]));assert.equal(grants.length,1);
assert.equal(parseBuild476Grants(undefined).length,0);assert.equal(parseBuild476Grants(JSON.stringify([{...grant,destination:s.pin}])).length,0);
assert.equal(parseBuild476Grants(JSON.stringify([grant,grant])).length,0);
const p={schema:BUILD476_SCHEMA,audience:"ai-data-platform",purpose:"SYNTHETIC_OPERATIONAL_TEST",sourceApp:grant.sourceApp,destinationApp:grant.destinationApp,tenantDigest:grant.tenantDigest,messageDigest:digest("b"),correlationDigest:digest("c"),providerReceiptDigest:digest("d"),nonce:digest("e"),queuedAtMs:now-5000,deliveredAtMs:now-4000,acknowledgedAtMs:now-3000,issuedAtMs:now-1000,expiresAtMs:now+5000};
function proof(payload:Record<string,unknown>){const data=Buffer.from(canonical476(payload));return {payload,sourceSignature:sign(null,data,s.privateKey).toString("hex"),brokerSignature:sign(null,data,b.privateKey).toString("hex"),destinationSignature:sign(null,data,d.privateKey).toString("hex")};}
const valid=proof(p);assert.equal(verifyBuild476Proof(valid,grants,now)?.deliveryToAckMs,1000);
assert.equal(verifyBuild476Proof(valid,[],now),null);
for(const wrong of [{...p,tenantDigest:digest("f")},{...p,destinationApp:"yw"},{...p,audience:"icamp"},{...p,purpose:"CUSTOMER"},{...p,expiresAtMs:now},{...p,issuedAtMs:now+1},{...p,deliveredAtMs:now-6000},{...p,rawCustomer:"not allowed"}])assert.equal(verifyBuild476Proof(proof(wrong),grants,now),null);
assert.equal(verifyBuild476Proof({...valid,destinationSignature:valid.brokerSignature},grants,now),null);
assert.equal(verifyBuild476Proof({...valid,payload:{...p,nonce:digest("f")}},grants,now),null);
const db=readFileSync(new URL("../lib/build476-operational-database.ts",import.meta.url),"utf8");assert.match(db,/on conflict do nothing/);assert.match(db,/operationalDeliveryCertified:false/);assert.doesNotMatch(db,/insert into app\.master_build417/);
const migration=readFileSync(new URL("../../../db/migrations/0208_master_build476_operational_proofs.sql",import.meta.url),"utf8");assert.match(migration,/nonce text not null unique/);assert.match(migration,/force row level security/);assert.match(migration,/revoke update,delete/);
console.log("Build 476 three distinct signatures, explicit scope, chronology, expiry, custody and no false provider certification: PASS");
