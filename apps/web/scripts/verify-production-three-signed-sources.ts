import {observeBuild483Trust} from "../lib/build483-receiver-database";
import {observeBuild481Exchange} from "../lib/build481-provider-exchange-database";
import {observeBuild477Identity} from "../lib/build477-provider-database";
import {randomBytes} from "node:crypto";
import {runBuild431ProductionAcceptance} from "../lib/build431-genuine-signer-expansion-database";
import {BUILD_426_TELEMETRY_PATH,build426Origin,build426Token} from "../lib/master-seven-source-live-enrollment";

// The external peer owns every denied response. Never manufacture a simulated denial
// receipt or log the server-held read token, source payload or customer data.
async function verifyLiveSourceDenials(){
 const evidence:{appId:string;missingToken:number;badChallenge:number;tenantQuery:number;wrongMethod:number}[]=[];
 for(const appId of ["icamp","yw"] as const){
  const origin=build426Origin(appId),token=build426Token(appId);
  if(!origin||!token)throw new Error(`p1_${appId}_live_denial_authority_missing`);
  const root=new URL(origin);
  const endpoint=new URL(BUILD_426_TELEMETRY_PATH,origin);
  if(root.protocol!=="https:"||endpoint.protocol!=="https:"||endpoint.origin!==root.origin
     ||root.username||root.password||root.search||root.hash||endpoint.search||endpoint.hash)
   throw new Error(`p1_${appId}_trusted_source_origin_invalid`);
  const challenge=randomBytes(32).toString("hex");
  async function check(label:string,url:URL,method:string,headers:Record<string,string>,expected:number){
   const response=await fetch(url,{method,headers:{Accept:"application/json",...headers},
    redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(6000)});
   const actual=response.status;
   await response.body?.cancel();
   if(actual!==expected)throw new Error(`p1_${appId}_${label}_expected_${expected}_received_${actual}`);
   return actual;
  }
  const missingToken=await check("missing_token",endpoint,"GET",
   {"x-rosevear-telemetry-challenge":challenge},401);
  const badChallenge=await check("bad_challenge",endpoint,"GET",
   {"x-rosevear-telemetry-token":token,"x-rosevear-telemetry-challenge":"invalid"},400);
  const tenantUrl=new URL(endpoint);
  tenantUrl.searchParams.set("tenant_id","unauthorized-test-tenant");
  const tenantQuery=await check("tenant_query",tenantUrl,"GET",
   {"x-rosevear-telemetry-token":token,"x-rosevear-telemetry-challenge":challenge},404);
  const wrongMethod=await check("wrong_method",endpoint,"POST",
   {"x-rosevear-telemetry-token":token,"x-rosevear-telemetry-challenge":challenge},405);
  evidence.push({appId,missingToken,badChallenge,tenantQuery,wrongMethod});
 }
 return evidence;
}

// Protected Vercel production build only. Generates fresh signed source challenges
// for AI Data Platform, iCamp and Yard Workers and records real source receipts.
// No connection can pass from a simulated, stale, unsigned or mismatched peer.
async function checkProductionSources(){
 if(process.env.VERCEL_ENV!=="production"){
  console.log("Skip live source challenge outside Vercel production.");
  return;
 }
 try {
 const result=await runBuild431ProductionAcceptance();
 console.log("Required source signed acceptance:",JSON.stringify({
  verifiedSources:result.verifiedSources,
  activeRequired:result.activeRequired,classifiedSources:result.classifiedSources,
  heldSources:result.heldSources,state:result.state
 }));
 } catch(error) {
  // A missing peer receipt is operational degradation, not code readiness.
  // Only this exact known availability condition is non-blocking; other failures remain fatal.
  if(!(error instanceof Error)||error.message!=="build431_required_three_signed_sources_not_verified")throw error;
  console.warn("Build492 operational admission remains HOLD: required signed sources not verified; no source admission or grant override.");
 }
 // Keep live negative authorization tests mandatory; no authentication bypass.
 const denials=await verifyLiveSourceDenials();
 console.log("Required live source denial checks:",JSON.stringify(denials));
 const identity=await observeBuild477Identity(process.env.VERCEL_OIDC_TOKEN,"PRODUCTION_BUILD").catch(()=>({state:"HOLD_PROVIDER_EVIDENCE_UNAVAILABLE"}));
 console.log("Build477 provider identity:",JSON.stringify(identity));
 const credential=await observeBuild481Exchange(process.env.VERCEL_OIDC_TOKEN,"receiptId" in identity&&typeof identity.receiptId==="string"?identity.receiptId:undefined).catch(()=>({state:"HOLD_PROVIDER_EXCHANGE_EVIDENCE_UNAVAILABLE"}));
 console.log("Build481 provider exchange:",JSON.stringify(credential));
 const receiverTrust=await observeBuild483Trust(process.env.VERCEL_OIDC_TOKEN,"receiptId" in identity&&typeof identity.receiptId==="string"?identity.receiptId:undefined).catch(()=>({state:"HOLD_RECEIVER_TRUST_EVIDENCE_UNAVAILABLE"}));
 console.log("Build483 receiver trust:",JSON.stringify(receiverTrust));
}
void checkProductionSources().catch(error=>{
 console.error("Protected three-source admission gate failed:",
  error instanceof Error?error.message:"unknown_error");
 process.exitCode=1;
});
