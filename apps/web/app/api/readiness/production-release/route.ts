import {checkProductionDatabaseReadiness} from "@/lib/database";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=15;
const PROJECT="prj_c77qYbWkCLnC2XcfZupHh3ITo1HF";
export async function GET(request:Request){
 const nonce=new URL(request.url).searchParams.get("challenge");
 const sha=process.env.VERCEL_GIT_COMMIT_SHA??"";
 const id=process.env.VERCEL_DEPLOYMENT_ID??"";
 const identity=process.env.VERCEL_ENV==="production"&&process.env.VERCEL_GIT_COMMIT_REF==="main"&&process.env.VERCEL_PROJECT_ID===PROJECT&&process.env.VERCEL_GIT_REPO_OWNER==="RosevearCreations"&&process.env.VERCEL_GIT_REPO_SLUG==="ai-data-platform"&&/^[a-f0-9]{40}$/.test(sha)&&/^dpl_[A-Za-z0-9]+$/.test(id);
 const headers={"Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"};
 if(!nonce||!/^[a-f0-9]{32}$/.test(nonce))return Response.json({schema:"aidp.production-readback.v1",ready:false},{status:400,headers});
 if(!identity)return Response.json({schema:"aidp.production-readback.v1",ready:false},{status:503,headers});
 const health=await checkProductionDatabaseReadiness().then(x=>x.ready===true&&x.authSchemaReady===true&&x.applicationSchemaReady===true).catch(()=>false);
 return Response.json({schema:"aidp.production-readback.v1",challenge:nonce,projectId:PROJECT,deploymentId:id,commitSha:sha,branch:"main",environment:"production",databaseReady:health,ready:health},{status:health?200:503,headers});
}
