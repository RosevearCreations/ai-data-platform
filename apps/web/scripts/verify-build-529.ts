import assert from "node:assert/strict";
import {baseline} from "../lib/build529-baseline";
const rows=["ai-data-platform","rosevear-comms-hub","rosevear-ai-hub","icamp","yw","devilndove","rosiedazzlers"].map(appId=>({appId,state:"SIGNED_TELEMETRY_COMPATIBLE",
  exactDeploymentMatched:true,fullInterfaceCompatibility:"NOT_INDEPENDENTLY_VERIFIED"}));
assert.equal(baseline(rows).outstanding,7);
assert.equal(baseline(rows).operationalCertification,false);
assert.throws(()=>baseline(rows.slice(1)));
assert.throws(()=>baseline([...rows.slice(1),rows[1]]));
rows[0].state="HOLD_DEPLOYED_REVISION_MISMATCH";
rows[0].exactDeploymentMatched=false;
assert.equal(baseline(rows).outstanding,9);
assert.match(baseline(rows).gaps[0].tasks[0],/Reconcile/);

assert.throws(()=>baseline([{...rows[0],appId:"TEST-unknown"},...rows.slice(1)]));
