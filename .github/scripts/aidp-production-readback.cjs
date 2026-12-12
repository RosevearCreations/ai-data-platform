"use strict";
const {randomBytes}=require("node:crypto");
const DOMAIN="ai-data-platform-beryl.vercel.app";
const PROJECT="prj_c77qYbWkCLnC2XcfZupHh3ITo1HF";
const SHA=/^[a-f0-9]{40}$/;
function checkReadback({expectedSha,mainAfter,statuses,payload,challenge,httpStatus,cacheControl}){
 if(!SHA.test(expectedSha)||mainAfter!==expectedSha)return {state:"MAIN_CHANGED_OR_INVALID"};
 const vercel=statuses.filter(s=>s.context==="Vercel")[0];
 if(!vercel||vercel.state!=="success")return {state:"PROVIDER_SUCCESS_NOT_OBSERVED"};
 const match=/^https:\/\/vercel\.com\/johns-projects-8f256ece\/ai-data-platform\/([A-Za-z0-9]+)$/.exec(vercel.target_url??"");
 if(!match)return {state:"PROVIDER_DEPLOYMENT_REFERENCE_INVALID"};
 const expectedId="dpl_"+match[1];
 if(httpStatus!==200||!cacheControl?.includes("no-store")||payload?.schema!=="aidp.production-readback.v1"||payload.challenge!==challenge||payload.projectId!==PROJECT||payload.deploymentId!==expectedId||payload.commitSha!==expectedSha||payload.branch!=="main"||payload.environment!=="production"||payload.databaseReady!==true||payload.ready!==true)return {state:"RUNTIME_READBACK_UNVERIFIED"};
 return {state:"GREEN",commitSha:expectedSha,deploymentId:expectedId,domain:DOMAIN,databaseReady:true,providerStatusUrl:vercel.target_url,operationalCertification:false};
}
async function run({github,context,core,send=fetch}){
 if(context.repo.owner!=="RosevearCreations"||context.repo.repo!=="ai-data-platform")throw Error("repository_scope_denied");
 const args=context.repo;
 const branch=async()=>(await github.rest.repos.getBranch({...args,branch:"main"})).data.commit.sha;
 const expectedSha=await branch();
 let result={state:"PENDING"};
 for(let i=0;i<6;i++){
  const statuses=(await github.rest.repos.getCombinedStatusForRef({...args,ref:expectedSha})).data.statuses;
  const challenge=randomBytes(16).toString("hex");
  let payload=null,httpStatus=0,cacheControl="";
  try{
   const response=await send("https://"+DOMAIN+"/api/readiness/production-release?challenge="+challenge,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)});
   httpStatus=response.status;cacheControl=response.headers.get("cache-control")??"";
   if(httpStatus===200&&response.headers.get("content-type")?.includes("application/json")){
    const raw=await response.text();if(raw.length<=8192)payload=JSON.parse(raw);
   }
  }catch{ /* Do not log response bodies or secrets. */ }
  result=checkReadback({expectedSha,mainAfter:await branch(),statuses,payload,challenge,httpStatus,cacheControl});
  if(result.state==="GREEN"||result.state==="MAIN_CHANGED_OR_INVALID")break;
  if(i<5)await new Promise(resolve=>setTimeout(resolve,30000));
 }
 await core.summary.addHeading("AIDP exact production readback").addCodeBlock(JSON.stringify({expectedSha,...result,observedAt:new Date().toISOString()},null,2),"json").write();
 if(result.state!=="GREEN")core.setFailed("Production readback not GREEN: "+result.state);
 else core.notice("Production GREEN: "+result.commitSha+" "+result.deploymentId);
 return result;
}
module.exports={checkReadback,run};
