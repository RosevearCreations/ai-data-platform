import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild462OwnerFreshness} from "@/lib/build462-source-freshness-database";
export const runtime="nodejs";export const dynamic="force-dynamic";
const h={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(){
 const s=await auth.api.getSession({headers:await headers()});
 if(!s)return Response.json({error:"authentication_required"},{status:401,headers:h});
 try{return Response.json(await readBuild462OwnerFreshness(s.user.id),{headers:h});}
 catch{return Response.json({error:"owner_source_freshness_unavailable"},{status:403,headers:h});}
}
