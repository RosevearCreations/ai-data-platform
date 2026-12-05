import {createHash,randomUUID} from "node:crypto";
import {verifyBuild477Identity,verifyLiveBuild477Identity} from "./build477-provider-identity";
import {BUILD479_ENROLLMENT_ROUTE} from "./build479-enrollment-policy";
export const BUILD481_AUDIENCE=BUILD479_ENROLLMENT_ROUTE;
export const BUILD481_ISSUER="https://oidc.vercel.com/johns-projects-8f256ece";
export const BUILD481_EXCHANGE_URL="https://oidc.vercel.com/~token";
const hash=(x:string)=>createHash("sha256").update(x).digest("hex");
function obj(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==="object"&&!Array.isArray(x);}
function claims(token:string):Record<string,unknown>{
 const p=token.split(".")[1];const c:unknown=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(p,"base64url")));if(!obj(c))throw Error("invalid_claims");return c;
}
export function verifyBuild481Exchange(native:string,exchanged:string,jti:string,jwks:unknown,now=Date.now()){
 try{
 const n=verifyBuild477Identity(native,jwks,now);if(!n)return null;
 const c=claims(native);
 const p=verifyBuild477Identity(exchanged,jwks,now,{audience:BUILD481_AUDIENCE,issuer:BUILD481_ISSUER,jti,actorIssuedAt:c.iat as number,originalExpiry:c.exp as number});
 if(!p||p.tokenDigest===n.tokenDigest)return null;
 return {nativeDigest:n.tokenDigest,exchangeDigest:p.tokenDigest,keyDigest:p.keyDigest,jtiDigest:hash(jti),issuedAt:p.issuedAt,expiresAt:p.expiresAt,issuer:p.issuer,audience:BUILD481_AUDIENCE};
 }catch{return null;}
}
async function boundedJson(r:Response,max:number){
 if(!r.ok||!r.body){await r.body?.cancel();return null;}
 const reader=r.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
 return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))) as unknown;
}
// The raw credential exists only within a verified callback. Never log, persist or return it.
export type Build481CredentialEvidence=NonNullable<ReturnType<typeof verifyBuild481Exchange>>;
export async function withBuild481VerifiedCredential<T>(native:string,use:(evidence:Build481CredentialEvidence,credential:string)=>Promise<T>):Promise<T|null>{
 try{
 if(process.env.VERCEL_ENV!=="production"||!await verifyLiveBuild477Identity(native))return null;
 const jti=randomUUID();
 const response=await fetch(BUILD481_EXCHANGE_URL,{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({token:native,aud:BUILD481_AUDIENCE,jti}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)});
 const data=await boundedJson(response,20000);if(!obj(data)||typeof data.token!=="string"||data.token.length>16000)return null;
 const jwks=await boundedJson(await fetch(BUILD481_ISSUER+"/.well-known/jwks",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)}),65536);
 const evidence=verifyBuild481Exchange(native,data.token,jti,jwks);
 if(!evidence)return null;
 return await use(evidence,data.token);
 }catch{return null;}
}

export async function requestBuild481CredentialEvidence(native:string){return withBuild481VerifiedCredential(native,async evidence=>evidence);}
