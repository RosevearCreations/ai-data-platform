import {createHash,createPublicKey,verify} from "node:crypto";
import {BUILD_405_COMMUNICATION_RELATIONSHIPS} from "./master-assurance-renewal-security-comms-recertification";
export const BUILD476_SCHEMA="rosevear.operational-delivery-proof.v1";
export const BUILD476_MAX_BYTES=8192;
const hash=/^[a-f0-9]{64}$/,sig=/^[a-f0-9]{128}$/;
const keys=["schema","audience","purpose","sourceApp","destinationApp","tenantDigest","messageDigest","correlationDigest","providerReceiptDigest","nonce","queuedAtMs","deliveredAtMs","acknowledgedAtMs","issuedAtMs","expiresAtMs"];
type Pin={publicKeyPem:string;fingerprint:string};
export type Build476Grant={sourceApp:string;destinationApp:string;tenantDigest:string;source:Pin;broker:Pin;destination:Pin};
function object(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==="object"&&!Array.isArray(x);}
function exact(x:Record<string,unknown>,fields:readonly string[]){return Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));}
function digest(x:string|Buffer){return createHash("sha256").update(x).digest("hex");}
export function canonical476(p:Record<string,unknown>){return JSON.stringify(Object.fromEntries([...keys].sort().map(k=>[k,p[k]])));}
function pinValid(p:unknown):p is Pin{
 if(!object(p)||!exact(p,["publicKeyPem","fingerprint"])||typeof p.publicKeyPem!=="string"||p.publicKeyPem.length>2048||typeof p.fingerprint!=="string"||!hash.test(p.fingerprint))return false;
 try{const k=createPublicKey(p.publicKeyPem);return k.asymmetricKeyType==="ed25519"&&digest(k.export({type:"spki",format:"der"}))===p.fingerprint;}catch{return false;}
}
function permitted(source:unknown,destination:unknown){
 // Initial pilot requires three separately controlled application identities.
 return typeof source==="string"&&typeof destination==="string"&&source!=="rosevear-comms-hub"&&destination!=="rosevear-comms-hub"&&BUILD_405_COMMUNICATION_RELATIONSHIPS.some(([l,r])=>(l===source&&r===destination)||(r===source&&l===destination));
}
export function parseBuild476Grants(raw:string|undefined):Build476Grant[]{
 try{if(!raw||raw.length>64000)return [];const a:unknown=JSON.parse(raw);if(!Array.isArray(a)||a.length>24||a.length===0)return [];
 const seen=new Set<string>();const result:Build476Grant[]=[];
 for(const g of a){if(!object(g)||!exact(g,["sourceApp","destinationApp","tenantDigest","source","broker","destination"])||!permitted(g.sourceApp,g.destinationApp)||typeof g.tenantDigest!=="string"||!hash.test(g.tenantDigest)||!pinValid(g.source)||!pinValid(g.broker)||!pinValid(g.destination)||new Set([g.source.fingerprint,g.broker.fingerprint,g.destination.fingerprint]).size!==3)return [];
 const key=JSON.stringify([g.sourceApp,g.destinationApp,g.tenantDigest]);if(seen.has(key))return [];seen.add(key);result.push(g as unknown as Build476Grant);}
 return result;}catch{return [];}
}
export function configuredBuild476Grants(){return process.env.VERCEL_ENV==="production"?parseBuild476Grants(process.env.ROSEVEAR_BUILD476_OPERATIONAL_TEST_GRANTS_JSON):[];}
export function verifyBuild476Proof(raw:unknown,grants:readonly Build476Grant[],now=Date.now()){
 if(!object(raw)||!exact(raw,["payload","sourceSignature","brokerSignature","destinationSignature"])||!object(raw.payload)||!exact(raw.payload,keys))return null;
 const p=raw.payload;
 if(p.schema!==BUILD476_SCHEMA||p.audience!=="ai-data-platform"||p.purpose!=="SYNTHETIC_OPERATIONAL_TEST"||!permitted(p.sourceApp,p.destinationApp))return null;
 for(const k of ["tenantDigest","messageDigest","correlationDigest","providerReceiptDigest","nonce"])if(typeof p[k]!=="string"||!hash.test(p[k] as string))return null;
 const times=[p.queuedAtMs,p.deliveredAtMs,p.acknowledgedAtMs,p.issuedAtMs,p.expiresAtMs];
 if(!times.every(t=>typeof t==="number"&&Number.isSafeInteger(t)&&t>0))return null;
 const [q,d,a,i,e]=times as number[];
 if(!(q<=d&&d<=a&&a<=i&&i<=now&&now<e&&e-i<=90000&&now-i<=90000&&i-q<=3600000))return null;
 const g=grants.find(g=>g.sourceApp===p.sourceApp&&g.destinationApp===p.destinationApp&&g.tenantDigest===p.tenantDigest);
 if(!g||!pinValid(g.source)||!pinValid(g.broker)||!pinValid(g.destination)||new Set([g.source.fingerprint,g.broker.fingerprint,g.destination.fingerprint]).size!==3)return null;
 const body=canonical476(p);
 try{for(const [role,key] of [["sourceSignature",g.source],["brokerSignature",g.broker],["destinationSignature",g.destination]] as const){
 const s=raw[role];if(typeof s!=="string"||!sig.test(s)||!verify(null,Buffer.from(body),createPublicKey(key.publicKeyPem),Buffer.from(s,"hex")))return null;}
 return {sourceApp:g.sourceApp,destinationApp:g.destinationApp,tenantDigest:g.tenantDigest,messageDigest:p.messageDigest as string,correlationDigest:p.correlationDigest as string,providerReceiptDigest:p.providerReceiptDigest as string,nonce:p.nonce as string,issuedAtMs:i,expiresAtMs:e,queueToDeliveryMs:d-q,deliveryToAckMs:a-d,payloadDigest:digest(body),sourcePin:g.source.fingerprint,brokerPin:g.broker.fingerprint,destinationPin:g.destination.fingerprint,payload:p,sourceSignature:raw.sourceSignature as string,brokerSignature:raw.brokerSignature as string,destinationSignature:raw.destinationSignature as string};
 }catch{return null;}
}
