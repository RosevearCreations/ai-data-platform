export type ProcurementInput={onHand:number;committed:number;incoming:number;dailyDemand:number;leadDays:number;bufferDays:number;packSize:number;unitCostCents:number};
export function planProcurement(input:ProcurementInput){
 for(const k of ["onHand","committed","incoming","dailyDemand","leadDays","bufferDays","packSize","unitCostCents"] as const){if(!Number.isSafeInteger(input[k])||input[k]<0||input[k]>1000000)throw Error("invalid_procurement_input");}
 if(input.packSize===0||input.leadDays>365||input.bufferDays>365)throw Error("invalid_procurement_policy");
 const available=input.onHand-input.committed;
 const target=input.dailyDemand*(input.leadDays+input.bufferDays);
 const projected=available+input.incoming;
 const shortage=Math.max(0,target-projected);
 const order=Math.ceil(shortage/input.packSize)*input.packSize;
 const estimatedCostCents=order*input.unitCostCents;
 if(!Number.isSafeInteger(estimatedCostCents))throw Error("procurement_cost_overflow");
 return {available,projected,target,order,estimatedCostCents,daysCover:input.dailyDemand>0?Math.max(0,available)/input.dailyDemand:null,leadTimeRisk:available<input.dailyDemand*input.leadDays,automaticPurchase:false};
}
export function catalogueCoverage(items:readonly {sourceApplicationId:string;workspaceId:string;canonicalTenantKey:string;sourceRecordId:string;itemKind:string;recordedAt:Date}[]){
 const apps=["devilndove","rosiedazzlers","yard-workers","icamp"];
 const unique=new Map<string,typeof items[number]>();
 for(const item of items){const key=JSON.stringify([item.workspaceId,item.sourceApplicationId,item.canonicalTenantKey,item.sourceRecordId]);const prev=unique.get(key);if(!prev||prev.recordedAt.getTime()<item.recordedAt.getTime())unique.set(key,item);}
 return apps.map(app=>{const rows=[...unique.values()].filter(i=>i.sourceApplicationId===app);return {app,catalogueRecords:rows.length,productRecords:rows.filter(i=>i.itemKind==="product").length,stockQuantity:null,supplierSpend:null};});
}
