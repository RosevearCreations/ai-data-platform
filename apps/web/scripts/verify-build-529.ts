import assert from "node:assert/strict";
import {baseline} from "../lib/build529-baseline";
const rows=Array.from({length:7},(_,i)=>({appId:"TEST-"+i,state:"SIGNED_TELEMETRY_COMPATIBLE",
  exactDeploymentMatched:true,fullInterfaceCompatibility:"NOT_INDEPENDENTLY_VERIFIED"}));
assert.equal(baseline(rows).outstanding,7);
assert.equal(baseline(rows).operationalCertification,false);
assert.throws(()=>baseline(rows.slice(1)));
assert.throws(()=>baseline([...rows.slice(1),rows[1]]));
rows[0].state="HOLD_DEPLOYED_REVISION_MISMATCH";
rows[0].exactDeploymentMatched=false;
assert.equal(baseline(rows).outstanding,9);
assert.match(baseline(rows).gaps[0].tasks[0],/Reconcile/);
