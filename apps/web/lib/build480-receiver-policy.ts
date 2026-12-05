import {createHash,createPublicKey,verify,randomBytes} from "node:crypto";
import type {Build478Grant} from "./build478-broker-test";
export const BUILD480_READBACK_ROUTE="https://rosevear-comms-hub.devilndovelive.workers.dev/internal/rosevear/master/broker/test-receipt/v1";
const H=/^[a-f0-9]{64}$/,SHA=/^[a-f0-9]{40}$/,UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
function obj(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v);}
function exact(v:unknown,keys:readonly string[]):v is Record<string,unknown>{return obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));}
function canonical(v:Record<string,unknown>){return JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));}
export type Build480Expected={dispatchId:string;grantId:string;eventId:string;traceId:string;envelopeDigest:string;ackDigest:string;receiverReceiptId:string;receiptDigest:string;scopeDigest:string;brokerRevision:string;sourceRevision:string;providerTokenDigest:string;receiverPin:string;ackRecordedAtMs:number;dispatchRecordedAtMs:number};
export function build480Challenge(){return randomBytes(32).toString("hex");}
export function verifyBuild480Readback(raw:unknown,x:Build480Expected,g:Build478Grant,challenge:string,now=Date.now()){
 try{
 if(!H.test(challenge)||!UUID.test(x.dispatchId)||!UUID.test(x.grantId)||!UUID.test(x.receiverReceiptId)||!UUID.test(x.traceId)||!/^evt_[A-Za-z0-9_-]{12,80}$/.test(x.eventId)||!SHA.test(x.brokerRevision)||!SHA.test(x.sourceRevision)||![x.envelopeDigest,x.ackDigest,x.receiptDigest,x.scopeDigest,x.providerTokenDigest,x.receiverPin].every(v=>H.test(v))||g.grantId!==x.grantId||g.receiverPin!==x.receiverPin||g.sourcePin===g.receiverPin||g.expiresAtMs<=now||!Number.isSafeInteger(x.dispatchRecordedAtMs)||!Number.isSafeInteger(x.ackRecordedAtMs)||x.dispatchRecordedAtMs>x.ackRecordedAtMs||x.ackRecordedAtMs>now)return null;
 if(!exact(raw,["payload","signature"])||!obj(raw.payload)||typeof raw.signature!=="string"||!/^[A-Za-z0-9_-]{86}$/.test(raw.signature))return null;
 const p=raw.payload,i=p.issuedAtMs,e=p.expiresAtMs,committed=p.committedAtMs;
 if(typeof i!=="number"||typeof e!=="number"||typeof committed!=="number"||![i,e,committed].every(Number.isSafeInteger)||committed<x.dispatchRecordedAtMs||committed>x.ackRecordedAtMs||i<x.ackRecordedAtMs||i>now||now-i>30000||e<=now||e<=i||e-i>60000||e>g.expiresAtMs)return null;
 const expected={schema:"rosevear.comms.test-receipt-readback.v1",audience:"ai-data-platform",purpose:"SYNTHETIC_TEST_ONLY",challenge,grantId:x.grantId,eventId:x.eventId,traceId:x.traceId,envelopeDigest:x.envelopeDigest,ackDigest:x.ackDigest,receiverReceiptId:x.receiverReceiptId,receiptDigest:x.receiptDigest,scopeDigest:x.scopeDigest,brokerRevision:x.brokerRevision,sourceRevision:x.sourceRevision,providerTokenDigest:x.providerTokenDigest,receiverPin:x.receiverPin,committedAtMs:committed,issuedAtMs:i,expiresAtMs:e,receiptState:"COMMITTED_TEST_HELD_EFFECT",effectCount:1,operationalAck:false,customerDataIncluded:false};
 if(canonical(p)!==canonical(expected))return null;
 const key=createPublicKey(g.receiverPublicKeyPem),sig=Buffer.from(raw.signature,"base64url");
 if(key.asymmetricKeyType!=="ed25519"||hash(key.export({format:"der",type:"spki"}))!==x.receiverPin||sig.length!==64||sig.toString("base64url")!==raw.signature||!verify(null,Buffer.from(canonical(p)),key,sig))return null;
 return {digest:hash(canonical(p)),payload:expected,signature:raw.signature,expiresAtMs:e};
 }catch{return null;}
}
