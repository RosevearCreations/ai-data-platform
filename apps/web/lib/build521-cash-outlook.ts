import type {reconcileBuild520} from "./build520-currency-ledger";

type Ledger=ReturnType<typeof reconcileBuild520>;
export function outlook(d:Ledger,now=Date.now()){
  if(d.windowTruncated || d.excluded || d.exceptions || !Number.isFinite(now)) return [];
  const day=86400000;
  const today=Math.floor(now/day);
  return d.totals.map(t=>{
    let overdueIn=0,overdueOut=0,incoming=0,outgoing=0,later=0;
    const schedule=new Map<number,{incoming:number;outgoing:number}>();
    for(const r of d.rows){
      const s=r.summary;
      if(r.source!==t.source || r.workspaceId!==t.workspace || r.tenantId!==t.tenant ||
         r.environment!==t.environment || s.currency!==t.currency || s.status!=="open") continue;
      const days=Math.floor(Date.parse(s.dueDate)/day)-today;
      const amount=s.totalMinor-s.settledMinor;
      const credit=s.direction==="inflow";
      if(days<0){
        if(credit) overdueIn+=amount;
        else overdueOut+=amount;
      }else if(days>=30) later++;
      else {
        const entry=schedule.get(days)??{incoming:0,outgoing:0};
        if(credit){ entry.incoming+=amount; incoming+=amount; }
        else { entry.outgoing+=amount; outgoing+=amount; }
        schedule.set(days,entry);
      }
    }
    let cumulative=-overdueOut;
    let reserve=overdueOut;
    const timeline=[...schedule].sort(([a],[b])=>a-b).map(([offset,amounts])=>{
      cumulative-=amounts.outgoing;
      reserve=Math.max(reserve,-cumulative);
      cumulative+=amounts.incoming;
      return {date:new Date((today+offset)*day).toISOString().slice(0,10),...amounts,cumulative};
    });
    return {...t,overdueIn,overdueOut,incoming,outgoing,later,reserve,timeline,projectedChange:cumulative};
  });
}
