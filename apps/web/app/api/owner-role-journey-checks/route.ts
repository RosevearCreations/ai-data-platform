import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild459RoleChecks,recordBuild459RoleCheck} from "@/lib/build459-role-check-database";
export const dynamic="force-dynamic";export const runtime="nodejs";
const h={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
async function session(){return auth.api.getSession({headers:await headers()});}
export async function GET(){
 const s=await session();if(!s)return Response.json({error:"authentication_required"},{status:401,headers:h});
 try{return Response.json(await readBuild459RoleChecks(s.user.id),{headers:h});}
 catch{return Response.json({error:"role_checks_unavailable"},{status:403,headers:h});}
}
export async function POST(request:Request){
 const s=await session();if(!s)return Response.json({error:"authentication_required"},{status:401,headers:h});
 const origin=request.headers.get("origin");
 if(origin&&origin!==new URL(request.url).origin)return Response.json({error:"cross_origin_denied"},{status:403,headers:h});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return Response.json({error:"json_required"},{status:415,headers:h});
 if(Number(request.headers.get("content-length")??0)>4096)return Response.json({error:"payload_too_large"},{status:413,headers:h});
 let body:unknown;try{body=await request.json();}catch{return Response.json({error:"invalid_json"},{status:400,headers:h});}
 try{const result=await recordBuild459RoleCheck(s.user.id,body);return Response.json(result,{status:result.created?201:200,headers:h});}
 catch(e){
  const error=e instanceof Error?e.message:"role_check_unavailable";
  const denied=error==="build459_owner_required";
  const bad=error.startsWith("invalid_")||error==="unexpected_role_check_field"||error==="role_check_requires_evidence"||error==="attempt_actor_role_mismatch"||error==="attempt_not_found";
  return Response.json({error:denied?"owner_required":bad?error:error==="role_check_idempotency_conflict"?error:"role_check_unavailable"},
   {status:denied?403:bad?400:error==="role_check_idempotency_conflict"?409:503,headers:h});
 }
}
