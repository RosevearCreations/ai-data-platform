import {BUILD_438_PROFILES} from "./build438-interface-drift-observatory";
type Evidence={appId:string;state:string;exactDeploymentMatched:boolean;fullInterfaceCompatibility:string};
export function baseline(rows:Evidence[]){
  const ids=new Set(rows.map(r=>r.appId));
  if(rows.length!==7||ids.size!==7||BUILD_438_PROFILES.some(profile=>!ids.has(profile.appId)))
    throw Error("Incomplete application inventory");
  const gaps=rows.map(r=>{
    const tasks:string[]=[];
    if(r.state!=="SIGNED_TELEMETRY_COMPATIBLE")
      tasks.push(r.state==="HOLD_DEPLOYED_REVISION_MISMATCH"?"Reconcile deployed and signed revisions":"Refresh and verify signed telemetry");
    if(!r.exactDeploymentMatched) tasks.push("Obtain independent deployment readback");
    if(r.fullInterfaceCompatibility!=="INDEPENDENTLY_VERIFIED") tasks.push("Verify source-owned interfaces");
    return {appId:r.appId,tasks};
  });
  return {gaps,outstanding:gaps.reduce((sum,r)=>sum+r.tasks.length,0),
    operationalCertification:false};
}
