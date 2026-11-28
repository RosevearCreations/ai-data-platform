import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild460OwnerRegressions} from "@/lib/build460-release-regression-database";
export const dynamic="force-dynamic";export const runtime="nodejs";
const noStore={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)return Response.json({error:"authentication_required"},{status:401,headers:noStore});
 try{return Response.json(await readBuild460OwnerRegressions(session.user.id),{headers:noStore});}
 catch{return Response.json({error:"release_regressions_unavailable"},{status:403,headers:noStore});}
}
