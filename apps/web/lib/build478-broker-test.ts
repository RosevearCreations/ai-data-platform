import {createHash,createPublicKey,createPrivateKey,sign,verify,randomUUID,randomBytes} from "node:crypto";
export const BUILD478_TEST_ROUTE="https://rosevear-comms-hub.devilndovelive.workers.dev/internal/rosevear/master/broker/test/v1";
const H=/^[a-f0-9]{64}$/,UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const SCOPE=/^[a-z0-9][a-z0-9._:-]{0,63}$/;
const shells={yw:"yard-workers",icamp:"icamp",rosiedazzlers:"rosiedazzlers",devilndove:"devilndove"} as const;
const hash=(x:string|Buffer)=>createHash("sha256").update(x).digest("hex");
function obj(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==="object"&&!Array.isArray(x);}
function exact(x:unknown,keys:readonly string[]):x is Record<string,unknown>{return obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));}
function canonical(x:Record<string,unknown>){return JSON.stringify(Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])));}
function publicPin(pem:string,pin:string){const key=createPublicKey(pem);if(key.asymmetricKeyType!=="ed25519"||hash(key.export({format:"der",type:"spki"}))!==pin)throw Error("pin_invalid");return key;}
export type Build478Grant={grantId:string;sourceShell:keyof typeof shells;tenantId:string;childId:string;sourceReceiptSha256:string;consentSha256:string;sourceKeyId:string;sourcePin:string;receiverPin:string;receiverPublicKeyPem:string;expiresAtMs:number};
export function parseBuild478Grant(raw:string|undefined,now=Date.now()):Build478Grant|null{
 try{
 if(!raw||raw.length>8000)return null;const g:unknown=JSON.parse(raw);
 if(!exact(g,["grantId","sourceShell","tenantId","childId","sourceReceiptSha256","consentSha256","sourceKeyId","sourcePin","receiverPin","receiverPublicKeyPem","expiresAtMs"]))return null;
 if(typeof g.grantId!=="string"||!UUID.test(g.grantId)||typeof g.sourceShell!=="string"||!Object.hasOwn(shells,g.sourceShell)||typeof g.tenantId!=="string"||!SCOPE.test(g.tenantId)||!g.tenantId.startsWith("test-")||typeof g.childId!=="string"||!SCOPE.test(g.childId)||!g.childId.startsWith("test-"))return null;
 for(const k of ["sourceReceiptSha256","consentSha256","sourcePin","receiverPin"])if(typeof g[k]!=="string"||!H.test(g[k] as string))return null;
 if(g.sourcePin===g.receiverPin||typeof g.sourceKeyId!=="string"||!/^broker-key-[a-z0-9-]{4,60}$/.test(g.sourceKeyId)||typeof g.receiverPublicKeyPem!=="string"||g.receiverPublicKeyPem.length>2048||typeof g.expiresAtMs!=="number"||!Number.isSafeInteger(g.expiresAtMs)||g.expiresAtMs<=now||g.expiresAtMs-now>86400000)return null;
 publicPin(g.receiverPublicKeyPem,g.receiverPin as string);return g as unknown as Build478Grant;
 }catch{return null;}
}
export function build478Packet(g:Build478Grant,privatePem:string,now=Date.now()){
 if(g.expiresAtMs<=now+1000||privatePem.length>4096)throw Error("grant_expired");
 const key=createPrivateKey(privatePem),pub=createPublicKey(key);
 if(key.asymmetricKeyType!=="ed25519"||hash(pub.export({format:"der",type:"spki"}))!==g.sourcePin)throw Error("source_pin_invalid");
 const envelope={schemaVersion:"rosevear.broker.comms.event.v1",eventId:"evt_"+randomBytes(24).toString("base64url"),eventType:"task.followup.requested",traceId:randomUUID(),sourceApplicationId:"ai-data-platform",originApplicationId:shells[g.sourceShell],destinationApplicationId:"rosevear-comms-hub",sourceShell:g.sourceShell,tenantId:g.tenantId,childId:g.childId,audience:"rosevear-comms-hub:nonproduction",environment:"TEST",sourceReceiptSha256:g.sourceReceiptSha256,consentSha256:g.consentSha256,payloadRef:"ref_"+randomBytes(24).toString("base64url"),nonce:randomBytes(24).toString("base64url"),issuedAt:new Date(now).toISOString(),expiresAt:new Date(Math.min(now+120000,g.expiresAtMs)).toISOString()};
 const data=canonical(envelope);
 return {envelope,signature:sign(null,Buffer.from(data),key).toString("base64url"),keyId:g.sourceKeyId};
}
export type Build478Packet=ReturnType<typeof build478Packet>;
export function verifyBuild478Ack(raw:unknown,packet:Build478Packet,g:Build478Grant,now=Date.now()){
 try{
 const e=packet.envelope;
 if(Date.parse(e.expiresAt)<=now||g.expiresAtMs<=now||!exact(raw,["payload","signature"])||!obj(raw.payload)||typeof raw.signature!=="string"||!/^[A-Za-z0-9_-]{86}$/.test(raw.signature))return null;
 const p=raw.payload,envelopeSha256=hash(canonical(e));
 if(typeof p.receiptId!=="string"||!UUID.test(p.receiptId))return null;
 const expected={schema:"rosevear.comms.ql535.held-effect-ack.v1",sourceApp:e.sourceApplicationId,receiverApp:e.destinationApplicationId,eventId:e.eventId,traceId:e.traceId,envelopeSha256,receiptId:p.receiptId,receiptSha256:hash(envelopeSha256+":TASK_REVIEW_HELD"),scopeSha256:hash(JSON.stringify([e.sourceShell,e.tenantId,e.childId,e.originApplicationId])),effectKind:"TASK_REVIEW_HELD",receiptScope:"PRIVATE_TEST_HELD_EFFECT_ONLY",customerDataIncluded:false,operationalAck:false};
 if(canonical(p)!==canonical(expected)||g.sourcePin===g.receiverPin)return null;
 const signature=Buffer.from(raw.signature,"base64url");
 if(signature.length!==64||signature.toString("base64url")!==raw.signature||!verify(null,Buffer.from(canonical(p)),publicPin(g.receiverPublicKeyPem,g.receiverPin),signature))return null;
 return {receiptId:p.receiptId,ackDigest:hash('{"payload":'+canonical(p)+',"signature":'+JSON.stringify(raw.signature)+'}'),receiptDigest:expected.receiptSha256,signature:raw.signature,payload:expected};
 }catch{return null;}
}
export const digestBuild478Envelope=(packet:Build478Packet)=>hash(canonical(packet.envelope));
