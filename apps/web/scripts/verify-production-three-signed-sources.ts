import {runBuild431ProductionAcceptance} from "../lib/build431-genuine-signer-expansion-database";
// Protected Vercel production build only. Generates real source-signed challenges
// for AI Data Platform, iCamp and Yard Workers, records source receipts, and
// refuses promotion on missing authority. Other peer holds remain explicitly held.
if(process.env.VERCEL_ENV==="production"){
 const result=await runBuild431ProductionAcceptance();
 console.log("Required source signed acceptance:",JSON.stringify({
  verifiedSources:result.verifiedSources,
  activeRequired:result.activeRequired,classifiedSources:result.classifiedSources,
  heldSources:result.heldSources,state:result.state
 }));
}else{
 console.log("Skip live source challenge outside Vercel production.");
}
