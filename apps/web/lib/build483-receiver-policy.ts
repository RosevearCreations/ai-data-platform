import {createHash,createPublicKey,verify} from "node:crypto";
import {BUILD481_AUDIENCE,type Build481CredentialEvidence} from "./build481-provider-exchange";
const H=/^[a-f0-9]{64}$/,SHA=/^[a-f0-9]{40}$/,UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const canonical=(v:Record<string,unknown>)=>JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));
export function build483ReceiverKey(spki:string|undefined){
 try{
 if(!spki||spki.length>2048||!/^[A-Za-z0-9+/]+={0,2}$/.test(spki))return null;
 const b=Buffer.from(spki,"base64");if(b.toString("base64")!==spki)return null;
 const key=createPublicKey({key:b,format:"der",type:"spki"});if(key.asymmetricKeyType!=="ed25519")return null;
 return {key,pin:hash(b)};
 }catch{return null;}
}
export function verifyBuild483TrustReceipt(raw:unknown,p:Build481CredentialEvidence,challenge:string,source:string,broker:string,spki:string,now=Date.now()){
 try{
 const receiver=build483ReceiverKey(spki);
 if(!receiver||p.audience!==BUILD481_AUDIENCE||!H.test(challenge)||!SHA.test(source)||!SHA.test(broker)||!obj(raw)||Object.keys(raw).length!==2||!obj(raw.payload)||typeof raw.signature!=="string"||!/^[A-Za-z0-9_-]{86}$/.test(raw.signature))return null;
 const x=raw.payload,i=x.issuedAtMs,e=x.expiresAtMs;
 if(typeof x.receiptId!=="string"||!UUID.test(x.receiptId)||typeof i!=="number"||typeof e!=="number"||![i,e].every(Number.isSafeInteger)||i<Date.parse(p.issuedAt)||i>now||now-i>30000||e<=now||e<=i||e-i>30000||e>Date.parse(p.expiresAt))return null;
 const expected={schema:"rosevear.comms.provider-trust-probe.v1",audience:"ai-data-platform",purpose:"PROVIDER_TRUST_PROBE_ONLY",challenge,sourceRevisionContext:source,brokerRevision:broker,exchangeDigest:p.exchangeDigest,jtiDigest:p.jtiDigest,receiverPin:receiver.pin,receiptId:x.receiptId,issuedAtMs:i,expiresAtMs:e,grantsCreated:0,customerDataIncluded:false,operationalAck:false};
 const sig=Buffer.from(raw.signature,"base64url");
 if(canonical(x)!==canonical(expected)||sig.length!==64||sig.toString("base64url")!==raw.signature||!verify(null,Buffer.from(canonical(expected)),receiver.key,sig))return null;
 return {receiverReceiptId:x.receiptId,proofDigest:hash(canonical(expected)),payload:expected,signature:raw.signature,expiresAtMs:e};
 }catch{return null;}
}
