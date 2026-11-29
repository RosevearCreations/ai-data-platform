import {readBuild452Site12Owner} from "./build452-site12-trace-database";
import {auditBuild463} from "./build463-site12-repair-audit";
import {auditBuild464} from "./build464-site12-paid-addon-audit";
import {auditBuild465} from "./build465-site12-replay-integrity";
export async function readBuild463465Site12Batch(userId:string){
 // Reuse current authenticated, owner-only, 14-day bounded webhook source readback.
 // No new tenant or operator privileges, no financial changes, no synthetic receipts.
 const trace=await readBuild452Site12Owner(userId);
 return {schema:"rosevear.ai-data-platform.build463-465-site12-batch.v1",builds:[463,464,465],
  at:new Date().toISOString(),sourceReceiptWindow:trace.rawSourceReceiptWindowCount,
  sourceSystem:trace.sourceSystem,repair:auditBuild463(trace),addon:auditBuild464(trace),
  replay:auditBuild465(trace),originalIcampProductionAcceptance:"UNVERIFIED",
  masterReadOnly:true};
}
