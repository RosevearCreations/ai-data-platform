import {runBuild431ProductionAcceptance} from "../lib/build431-genuine-signer-expansion-database";
// Protected Vercel production build only. Generates fresh signed source challenges
// for AI Data Platform, iCamp and Yard Workers and records real source receipts.
// No connection can pass from a simulated, stale, unsigned or mismatched peer.
async function checkProductionSources(){
 if(process.env.VERCEL_ENV!=="production"){
  console.log("Skip live source challenge outside Vercel production.");
  return;
 }
 const result=await runBuild431ProductionAcceptance();
 console.log("Required source signed acceptance:",JSON.stringify({
  verifiedSources:result.verifiedSources,
  activeRequired:result.activeRequired,classifiedSources:result.classifiedSources,
  heldSources:result.heldSources,state:result.state
 }));
}
void checkProductionSources().catch(error=>{
 console.error("Protected three-source admission gate failed:",
  error instanceof Error?error.message:"unknown_error");
 process.exitCode=1;
});
