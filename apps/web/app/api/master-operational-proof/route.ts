import {admitBuild476} from "@/lib/build476-operational-database";
import {BUILD476_MAX_BYTES,configuredBuild476Grants} from "@/lib/build476-operational-proof";
export const runtime="nodejs";export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const respond=(body:unknown,status:number)=>Response.json(body,{status,headers});
export async function POST(request:Request){
 if(!configuredBuild476Grants().length)return respond({error:"operational_test_grants_unavailable"},503);
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return respond({error:"json_required"},415);
 const length=request.headers.get("content-length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>BUILD476_MAX_BYTES))return respond({error:"body_too_large"},413);
 if(!request.body)return respond({error:"invalid_body"},400);
 let bytes=0;const chunks:Uint8Array[]=[];const reader=request.body.getReader();
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>BUILD476_MAX_BYTES){await reader.cancel();return respond({error:"body_too_large"},413);}chunks.push(value);}}
 catch{return respond({error:"invalid_body"},400);}finally{reader.releaseLock();}
 let raw:unknown;try{raw=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));}catch{return respond({error:"invalid_json"},400);}
 try{const r=await admitBuild476(raw);return respond(r.body,r.status);}catch{return respond({error:"operational_receipt_unavailable"},503);}
}
