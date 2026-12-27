export type DocumentRow = {
  source:string; workspaceId:string; tenantId:string; environment:string;
  receiptId:string; eventId:string; observedAt:string; issues:string[];
  summary:{version:number}; kind:string; ref:string; state:string;
};
export function searchDocuments(rows:DocumentRow[], query:string){
  const terms=query.trim().toLowerCase().split(/\s+/);
  if(query.length>100 || terms.length>8 || terms.some(t=>!/^[-a-z0-9._:]{1,120}$/.test(t)))
    throw Error("Use up to eight words or reference numbers.");
  const index=new Map<string,Set<number>>();
  rows.forEach((r,i)=>{
    if(r.issues.length) return;
    for(const word of [r.source,r.workspaceId,r.tenantId,r.environment,r.receiptId,r.eventId,
      r.kind,r.ref,r.state].join(" ").toLowerCase().split(/\s+/)){
      const entries=index.get(word)??new Set<number>();
      entries.add(i);
      index.set(word,entries);
    }
  });
  const matches=rows.filter((_,i)=>terms.every(t=>index.get(t)?.has(i)))
    .sort((a,b)=>b.observedAt.localeCompare(a.observedAt));
  return {count:matches.length, hits:matches.slice(0,25).map(r=>({
    source:r.source, workspace:r.workspaceId, tenant:r.tenantId, environment:r.environment,
    receipt:r.receiptId, event:r.eventId, observed:r.observedAt, version:r.summary.version,
    kind:r.kind, ref:r.ref, state:r.state
  }))};
}
