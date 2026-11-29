import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild461OwnerEvidenceQuality} from "@/lib/build461-evidence-scoring-database";
export const dynamic="force-dynamic";export const runtime="nodejs";
const h={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)return Response.json({error:"authentication_required"},{status:401,headers:h});
 try{return Response.json(await readBuild461OwnerEvidenceQuality(session.user.id),{headers:h});}
 catch{return Response.json({error:"owner_evidence_quality_unavailable"},{status:403,headers:h});}
}
