import {createHash,createPublicKey,verify,randomBytes} from "node:crypto";
import {BUILD478_TEST_ROUTE,type Build478Grant} from "./build478-broker-test";
export const BUILD479_ENROLLMENT_ROUTE="https://rosevear-comms-hub.devilndovelive.workers.dev/internal/rosevear/master/broker/test-enrollment/v1";
const H=/^[a-f0-9]{64}$/,SHA=/^[a-f0-9]{40}$/;
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
const fields=["schema","audience","purpose","challenge","grantId","scopeDigest","sourcePin","receiverPin","brokerRevision","sourceRevision","providerReceiptDigest","sourceProviderTokenDigest","sourceExchangeTokenDigest","enrollmentReceiptDigest","routeDigest","issuedAtMs","expiresAtMs","enrollmentState","consentState","operationalAck"];
function obj(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v);}
function exact(v:unknown,keys:readonly string[]):v is Record<string,unknown>{return obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));}
function canonical(v:Record<string,unknown>){return JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));}
export function build479ScopeDigest(g:Build478Grant){return hash(JSON.stringify([g.grantId,g.sourceShell,g.tenantId,g.childId,g.sourceReceiptSha256,g.consentSha256,g.sourceKeyId,g.sourcePin,g.receiverPin,g.expiresAtMs]));}
export function build479Challenge(){return randomBytes(32).toString("hex");}
export function verifyBuild479Enrollment(raw:unknown,g:Build478Grant,challenge:string,sourceRevision:string,brokerRevision:string,sourceProviderTokenDigest:string,sourceExchangeTokenDigest:string,now=Date.now()){
 try{
 if(!H.test(sourceExchangeTokenDigest)||sourceExchangeTokenDigest===sourceProviderTokenDigest||!H.test(sourceProviderTokenDigest)||!H.test(challenge)||!SHA.test(sourceRevision)||!SHA.test(brokerRevision)||g.expiresAtMs<=now||!exact(raw,["payload","signature"])||!exact(raw.payload,fields)||typeof raw.signature!=="string"||!/^[A-Za-z0-9_-]{86}$/.test(raw.signature))return null;
 const p=raw.payload;
 if(p.schema!=="rosevear.comms.test-enrollment-proof.v3"||p.sourceExchangeTokenDigest!==sourceExchangeTokenDigest||p.sourceProviderTokenDigest!==sourceProviderTokenDigest||p.audience!=="ai-data-platform"||p.purpose!=="SYNTHETIC_TEST_ONLY"||p.challenge!==challenge||p.grantId!==g.grantId||p.scopeDigest!==build479ScopeDigest(g)||p.sourcePin!==g.sourcePin||p.receiverPin!==g.receiverPin||g.sourcePin===g.receiverPin||p.sourceRevision!==sourceRevision||p.brokerRevision!==brokerRevision||p.routeDigest!==hash(BUILD478_TEST_ROUTE)||p.enrollmentState!=="ACTIVE_TEST_GRANT"||p.consentState!=="CURRENT_TEST_ONLY"||p.operationalAck!==false)return null;
 for(const k of ["providerReceiptDigest","enrollmentReceiptDigest"])if(typeof p[k]!=="string"||!H.test(p[k] as string))return null;
 const i=p.issuedAtMs,e=p.expiresAtMs;
 if(typeof i!=="number"||typeof e!=="number"||!Number.isSafeInteger(i)||!Number.isSafeInteger(e)||i<=0||i>now||now-i>30000||e<=now||e<=i||e-i>60000||e>g.expiresAtMs)return null;
 const key=createPublicKey(g.receiverPublicKeyPem),sig=Buffer.from(raw.signature,"base64url");
 if(key.asymmetricKeyType!=="ed25519"||hash(key.export({format:"der",type:"spki"}))!==g.receiverPin||sig.length!==64||sig.toString("base64url")!==raw.signature||!verify(null,Buffer.from(canonical(p)),key,sig))return null;
 return {challenge,grantId:g.grantId,scopeDigest:p.scopeDigest as string,sourceRevision,brokerRevision,proofDigest:hash(canonical(p)),providerReceiptDigest:p.providerReceiptDigest as string,enrollmentReceiptDigest:p.enrollmentReceiptDigest as string,payload:p,signature:raw.signature,expiresAtMs:e};
 }catch{return null;}
}
export function classifyBuild479(row:{dispatchId:string;enrollmentId:string|null;ackId:string|null;expiresAtMs:number},now=Date.now()){
 if(row.ackId&&row.enrollmentId)return "SIGNED_TEST_ACK_WITH_ENROLLMENT_EVIDENCE";
 if(row.ackId)return "HISTORIC_TEST_ACK_WITHOUT_ENROLLMENT_PREFLIGHT";
 if(row.expiresAtMs<=now)return "EXPIRED_UNCERTAIN_DISPATCH_REVIEW_REQUIRED";
 return "RESERVED_AWAITING_RECEIPT";
}
