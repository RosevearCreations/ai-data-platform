import {createHash,createPublicKey,verify} from "node:crypto";
import {parseBuild478Grant} from "./build478-broker-test";
import {build479ScopeDigest} from "./build479-enrollment-policy";
import {verifyBuild480Readback,type Build480Expected} from "./build480-receiver-policy";
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
const canonical=(v:Record<string,unknown>)=>JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));
const origins={yw:"yard-workers",icamp:"icamp",rosiedazzlers:"rosiedazzlers",devilndove:"devilndove"} as const;
export type DurableEvidence={expected:Build480Expected;providerLinked:boolean;ackPayload:unknown;ackSignature:string;readbackPayload:unknown;readbackSignature:string;readbackChallenge:string;readbackDigest:string;readbackRecordedAtMs:number;readbackExpiresAtMs:number};
export function verifyDurableTestReceipt(e:DurableEvidence,grantJson:string|undefined,now=Date.now()){
 try{
 const x=e.expected,g=parseBuild478Grant(grantJson,x.dispatchRecordedAtMs);
 if(!e.providerLinked||!g||g.grantId!==x.grantId||g.receiverPin!==x.receiverPin||build479ScopeDigest(g)!==x.scopeDigest||!Number.isSafeInteger(e.readbackRecordedAtMs)||e.readbackRecordedAtMs<x.ackRecordedAtMs||e.readbackRecordedAtMs>now)return false;
 const expectedAck={schema:"rosevear.comms.ql535.held-effect-ack.v1",sourceApp:"ai-data-platform",receiverApp:"rosevear-comms-hub",eventId:x.eventId,traceId:x.traceId,envelopeSha256:x.envelopeDigest,receiptId:x.receiverReceiptId,receiptSha256:hash(x.envelopeDigest+":TASK_REVIEW_HELD"),scopeSha256:hash(JSON.stringify([g.sourceShell,g.tenantId,g.childId,origins[g.sourceShell]])),effectKind:"TASK_REVIEW_HELD",receiptScope:"PRIVATE_TEST_HELD_EFFECT_ONLY",customerDataIncluded:false,operationalAck:false};
 if(!e.ackPayload||typeof e.ackPayload!=="object"||Array.isArray(e.ackPayload)||canonical(e.ackPayload as Record<string,unknown>)!==canonical(expectedAck)||expectedAck.receiptSha256!==x.receiptDigest)return false;
 const sig=Buffer.from(e.ackSignature,"base64url"),key=createPublicKey(g.receiverPublicKeyPem);
 if(sig.length!==64||sig.toString("base64url")!==e.ackSignature||!verify(null,Buffer.from(canonical(expectedAck)),key,sig)||hash('{"payload":'+canonical(expectedAck)+',"signature":'+JSON.stringify(e.ackSignature)+'}')!==x.ackDigest)return false;
 const proof=verifyBuild480Readback({payload:e.readbackPayload,signature:e.readbackSignature},x,g,e.readbackChallenge,e.readbackRecordedAtMs);
 return !!proof&&proof.digest===e.readbackDigest&&proof.expiresAtMs===e.readbackExpiresAtMs;
 }catch{return false;}
}
export function classifyDurableExchange(input:{providerLinked:boolean;ackPresent:boolean;readbackPresent:boolean;verified:boolean;expiresAtMs:number},now=Date.now()){
 if(!input.providerLinked)return "HISTORICAL_OR_UNLINKED_PROVIDER_EVIDENCE";
 if(input.readbackPresent)return input.ackPresent&&input.verified?"PROVIDER_LINKED_SIGNED_TEST_RECEIVER_READBACK_RECORDED":"HOLD_DURABLE_RECEIPT_REVERIFICATION_FAILED";
 if(input.ackPresent)return "HOLD_SIGNED_TEST_ACK_AWAITING_INDEPENDENT_READBACK";
 return input.expiresAtMs<=now?"HOLD_EXPIRED_UNCERTAIN_DISPATCH_NO_RESEND":"HOLD_RESERVED_AWAITING_TEST_ACK";
}
