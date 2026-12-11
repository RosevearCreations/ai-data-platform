import {MASTER_INSTRUMENT_MODULES} from "./master-instrument-navigation";
import {MASTER_SHELL_SOURCE_DEFINITIONS} from "./master-shell-contract-v1";
const businessLabels={yw:"Yard Workers",icamp:"iCamp",rosiedazzlers:"Rosie Dazzlers",devilndove:"Devil n Dove"} as const;
export function ownerApplicationDirectory(){
 const masters=MASTER_INSTRUMENT_MODULES.map(m=>({id:m.id,label:m.displayName,description:m.label,href:m.href,group:"master" as const}));
 const businesses=MASTER_SHELL_SOURCE_DEFINITIONS.flatMap(s=>{
  const label=businessLabels[s.sourceId as keyof typeof businessLabels];
  return label?[{id:s.sourceId,label,description:s.tenancyModel==="platform-shell-with-child-tenants"?"Product shell · independent business tenants":"Independent business shell",href:"/master-application-inventory#source-"+s.sourceId,group:"business" as const}]:[];
 });
 return [...masters,...businesses];
}
export const OWNER_WORK_AREAS=[
 {label:"Today's work",description:"Prioritized tasks, pending decisions and exceptions",href:"/unified-work-queue"},
 {label:"Business intelligence",description:"Reports and workspace performance",href:"/reporting"},
 {label:"Finance",description:"Financial reconciliation and cash-flow scenarios",href:"/financial-reconciliation"},
 {label:"Scheduling",description:"Upcoming held workload and resource conflicts",href:"/scheduling-forecast"},
 {label:"Automation",description:"Design and simulate reviewed workflow rules",href:"/workflow-automation"},
 {label:"Knowledge",description:"Authorized record and documentation search",href:"/search"},
 {label:"Procurement",description:"Catalogue and replenishment planning",href:"/catalogue-exchange"},
 {label:"Infrastructure",description:"Capacity, workload and operating pressure",href:"/capacity-workload-forecasting"}
] as const;
