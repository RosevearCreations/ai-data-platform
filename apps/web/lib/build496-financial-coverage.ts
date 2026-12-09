import type {auditBuild464} from "./build464-site12-paid-addon-audit";
import type {inspectBuild469} from "./build469-rosie-handover";
export function build496FinancialCoverage(icamp:ReturnType<typeof auditBuild464>|null,rosie:ReturnType<typeof inspectBuild469>|null){
 const rows=[
 {app:"icamp",scope:"Site 12 paid add-ons only",observed:icamp?.denominator??null,sourceComplete:icamp?.sourceReportedComplete??null,independentlyReconciled:icamp?.independentlyReconciled??null},
 {app:"rosiedazzlers",scope:"Job contribution reports only",observed:rosie?.jobCount??null,sourceComplete:rosie?.contributionCases??null,independentlyReconciled:rosie?.independentlyAccepted??null},
 {app:"yw",scope:"Financial source contract not connected",observed:null,sourceComplete:null,independentlyReconciled:null},
 {app:"devilndove",scope:"Financial source contract not connected",observed:null,sourceComplete:null,independentlyReconciled:null}
 ];
 return {build:496,rows,sourceContractsObserved:rows.filter(r=>r.observed!==null).length,completeFinancialStatements:false,consolidatedRevenue:null,consolidatedExpenses:null,consolidatedProfit:null,ledgerMutation:false};
}
