import {createHash,createPublicKey,verify} from "node:crypto";
const TEAM="johns-projects-8f256ece",TEAM_ID="team_77mBUmJKBlSKp9TZc9TP04pl";
const PROJECT="ai-data-platform",PROJECT_ID="prj_c77qYbWkCLnC2XcfZupHh3ITo1HF";
const ISSUERS=["https://oidc.vercel.com/"+TEAM,"https://oidc.vercel.com"] as const;
const AUDIENCE="https://vercel.com/"+TEAM;
const SUBJECT="owner:"+TEAM+":project:"+PROJECT+":environment:production";
const sha=(x:string|Buffer)=>createHash("sha256").update(x).digest("hex");
function obj(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==="object"&&!Array.isArray(x);}
function bytes(s:string){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error("bad_encoding");const b=Buffer.from(s,"base64url");if(b.toString("base64url")!==s)throw Error("bad_encoding");return b;}
function decode(s:string):unknown{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes(s)));}
function parse(token:string){
 if(!token||token.length>16000)throw Error("bad_token");const segments=token.split(".");if(segments.length!==3)throw Error("bad_token");
 const [h,p,s]=segments,header=decode(h),claims=decode(p);
 if(!obj(header)||!obj(claims)||Object.keys(header).some(k=>!["alg","kid","typ"].includes(k))||header.alg!=="RS256"||typeof header.kid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(header.kid)||typeof header.typ!=="string"||header.typ.toLowerCase()!=="jwt")throw Error("bad_header");
 if(typeof claims.iss!=="string"||!ISSUERS.some(i=>i===claims.iss))throw Error("bad_issuer");
 return {h,p,s,header,claims,issuer:claims.iss};
}
type Build477ExchangeScope={audience:string;issuer:string;jti:string;actorIssuedAt:number;originalExpiry:number};
export function verifyBuild477Identity(token:string,jwks:unknown,now=Date.now(),exchange?:Build477ExchangeScope){
 try{
 const {h,p,s,header,claims:c,issuer}=parse(token);
 if(c.aud!==(exchange?.audience??AUDIENCE)||c.sub!==SUBJECT||c.owner!==TEAM||c.owner_id!==TEAM_ID||c.project!==PROJECT||c.project_id!==PROJECT_ID||c.environment!=="production"||c.user_id!==undefined)return null;
 const n=Math.floor(now/1000),iat=c.iat,exp=c.exp,nbf=c.nbf;
 if(typeof iat!=="number"||typeof exp!=="number"||!Number.isSafeInteger(iat)||!Number.isSafeInteger(exp)||iat<=0||iat>n||exp<=n||exp-iat>3600||exp<=iat||n-iat>3600||(nbf!==undefined&&(typeof nbf!=="number"||!Number.isSafeInteger(nbf)||nbf>n||nbf>=exp)))return null;
 if(exchange){
 if(issuer!==exchange.issuer||c.jti!==exchange.jti||!obj(c.act)||c.act.aud!==AUDIENCE||c.act.iat!==exchange.actorIssuedAt||exp!==exchange.originalExpiry||iat<exchange.actorIssuedAt||n-iat>30)return null;
 }else if(c.act!==undefined)return null;
 if(!obj(jwks)||!Array.isArray(jwks.keys)||jwks.keys.length>64)return null;
 const matches=jwks.keys.filter(x=>obj(x)&&x.kid===header.kid);
 if(matches.length!==1)return null;
 const j=matches[0];if(j.kty!=="RSA"||(j.alg!==undefined&&j.alg!=="RS256")||(j.use!==undefined&&j.use!=="sig")||typeof j.n!=="string"||typeof j.e!=="string"||j.d!==undefined)return null;
 const k=createPublicKey({key:{kty:"RSA",n:j.n,e:j.e},format:"jwk"});
 if(k.asymmetricKeyType!=="rsa"||(k.asymmetricKeyDetails?.modulusLength??0)<2048||!verify("RSA-SHA256",Buffer.from(h+"."+p),k,bytes(s)))return null;
 return {provider:"VERCEL_OIDC" as const,issuer,subjectDigest:sha(SUBJECT),tokenDigest:sha(token),keyDigest:sha(k.export({format:"der",type:"spki"})),issuedAt:new Date(iat*1000).toISOString(),expiresAt:new Date(exp*1000).toISOString(),providerProjectId:PROJECT_ID,environment:"production" as const};
 }catch{return null;}
}
export async function verifyLiveBuild477Identity(token:string){
 try{
 const {issuer}=parse(token);
 // Both fixed provider-owned URLs are documented; never fetch a token-supplied host.
 const url=issuer+"/.well-known/jwks";
 const r=await fetch(url,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!r.ok||!r.body)return null;
 const reader=r.body.getReader();let size=0;const chunks:Uint8Array[]=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
 return verifyBuild477Identity(token,JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))));
 }catch{return null;}
}
