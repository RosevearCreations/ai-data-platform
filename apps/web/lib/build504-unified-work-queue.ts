import type {OperatorAttentionItem} from "./operator-attention";
type Task={taskId:string;workspaceId:string;title:string;priority:string;dueAt:Date|null;assigneeHint:string|null;canonicalTenantKey:string;sourceApplicationId:string;destinationApplicationId:string};
type Package={packageId:string;workspaceId:string;taskId:string;title:string;priority:string;reviewDecision:string|null;createdAt:Date;destinationApplicationId:string;destinationTenantKey:string};
export type WorkQueueRow={id:string;workspaceId:string|null;kind:"task"|"approval"|"exception";title:string;detail:string;state:string;rank:number;dueAt:string|null;href:string};
const priorityRank=(p:string)=>p==="urgent"?0:p==="high"?1:2;
export function buildUnifiedWorkQueue(tasks:readonly Task[],packages:readonly Package[],attention:readonly OperatorAttentionItem[],now=new Date()){
 const rows:WorkQueueRow[]=[];
 for(const t of tasks){
  const due=t.dueAt&&Number.isFinite(t.dueAt.getTime())?t.dueAt:null;
  const overdue=due!==null&&due.getTime()<now.getTime();
  rows.push({id:"task:"+t.workspaceId+":"+t.taskId,workspaceId:t.workspaceId,kind:"task",title:t.title,detail:[t.sourceApplicationId+" → "+t.destinationApplicationId,t.canonicalTenantKey,t.assigneeHint?"Assignee hint: "+t.assigneeHint:"No assignee hint"].join(" · "),state:overdue?"HELD · DEADLINE PASSED":"HELD · COMPLETION UNKNOWN",rank:overdue?0:priorityRank(t.priority),dueAt:due?.toISOString()??null,href:"/shared-task-exchange"});
 }
 for(const p of packages){
  if(p.reviewDecision!==null)continue;
  rows.push({id:"approval:"+p.workspaceId+":"+p.packageId,workspaceId:p.workspaceId,kind:"approval",title:p.title,detail:"Destination: "+p.destinationApplicationId+" · "+p.destinationTenantKey,state:"REVIEW REQUIRED",rank:priorityRank(p.priority),dueAt:null,href:"/shared-task-exchange"});
 }
 for(const a of attention){
  if(!a.href.startsWith("/")||a.href.startsWith("//")||a.href.includes("\\"))continue;
  rows.push({id:"attention:"+a.id,workspaceId:a.workspaceId,kind:"exception",title:a.title,detail:a.detail,state:a.statusLabel,rank:a.severity==="critical"?0:a.severity==="attention"?1:2,dueAt:null,href:a.href});
 }
 return [...new Map(rows.map(r=>[r.id,r])).values()].sort((a,b)=>a.rank-b.rank||(a.dueAt??"9999").localeCompare(b.dueAt??"9999")||a.id.localeCompare(b.id));
}
