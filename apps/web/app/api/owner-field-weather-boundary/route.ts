import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild467Owner} from "@/lib/build467-field-weather-database";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const h={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)return Response.json({error:"authentication_required"},{status:401,headers:h});
 try{return Response.json(await readBuild467Owner(session.user.id),{headers:h});}
 catch{return Response.json({error:"owner_field_weather_source_unavailable"},{status:403,headers:h});}
}
