import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild458OwnerRegistry,recordBuild458OwnerAttempt} from "@/lib/build458-journey-database";
export const dynamic="force-dynamic";export const runtime="nodejs";
const h={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
async function session(){return auth.api.getSession({headers:await headers()});}
export async function GET(){
 const s=await session();
 if(!s)return Response.json({error:"authentication_required"},{status:401,headers:h});
 try{return Response.json(await readBuild458OwnerRegistry(s.user.id),{headers:h});}
 catch{return Response.json({error:"owner_registry_unavailable"},{status:403,headers:h});}
}
export async function POST(request:Request){
 const s=await session();
 if(!s)return Response.json({error:"authentication_required"},{status:401,headers:h});
 const origin=request.headers.get("origin");
 if(origin&&origin!==new URL(request.url).origin)return Response.json({error:"cross_origin_denied"},{status:403,headers:h});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return Response.json({error:"json_required"},{status:415,headers:h});
 const length=Number(request.headers.get("content-length")??0);
 if(length>4096)return Response.json({error:"payload_too_large"},{status:413,headers:h});
 let body:unknown;
 try{body=await request.json();}catch{return Response.json({error:"invalid_json"},{status:400,headers:h});}
 try{const r=await recordBuild458OwnerAttempt(s.user.id,body);
  return Response.json(r,{status:r.created?201:200,headers:h});
 }catch(e){
  const msg=e instanceof Error?e.message:"registry_write_failed";
  const authFailed=msg==="build458_owner_required";
  const bad=msg.startsWith("invalid_")||msg==="unexpected_journey_field"||
   msg==="demonstration_requires_reference"||msg==="observation_time_out_of_bounds";
  return Response.json({error:authFailed?"owner_required":bad?msg:msg==="attempt_key_conflict"?"attempt_key_conflict":"registry_write_failed"},
   {status:authFailed?403:bad?400:msg==="attempt_key_conflict"?409:503,headers:h});
 }
}
