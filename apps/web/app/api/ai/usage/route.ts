import {auth} from "@/lib/auth";
import {readAttempts} from "@/lib/build523-database";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const session=await auth.api.getSession({headers:request.headers});
 const headers={"Cache-Control":"private, no-store"};
 if(!session) return Response.json({error:"Unauthorized"},{status:401,headers});
 return Response.json({attempts:await readAttempts(session.user.id)},{headers});
}
