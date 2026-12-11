type ScheduleSample={scheduleId:string;workspaceId:string;canonicalTenantKey:string;sourceApplicationId:string;destinationApplicationId:string;sourceRecordId:string;status:string;startAt:Date;endAt:Date|null;staffRecordIds:string[];equipmentRecordIds:string[]};
const dayMs=86400000;
export function forecastHeldSchedule(items:readonly ScheduleSample[],start:Date,days=14,growth=0,truncated=false){
 if(![7,14,30].includes(days)||![0,25,50].includes(growth)||!Number.isFinite(start.getTime()))throw Error("invalid_schedule_forecast");
 const from=start.getTime(),to=from+days*dayMs;
 const groups=new Map<string,ScheduleSample[]>();
 let excluded=0;
 for(const x of items){
  if(x.status!=="confirmed"&&x.status!=="tentative")continue;
  const s=x.startAt.getTime(),e=x.endAt?.getTime();
  if(!Number.isFinite(s)||(e!==undefined&&(!Number.isFinite(e)||e<=s))){excluded++;continue;}
  if(s>=to||(e===undefined?s<from:e<=from))continue;
  const key=JSON.stringify([x.workspaceId,x.canonicalTenantKey,x.sourceApplicationId,x.destinationApplicationId]);
  const list=groups.get(key)??[];list.push(x);groups.set(key,list);
 }
 const rows=[...groups.entries()].map(([key,records])=>{
  const first=records[0]!;
  const buckets=Array.from({length:days},(_,i)=>{
   const lo=from+i*dayMs,hi=lo+dayMs;
   let starts=0,minutes=0,unknownDuration=0;
   for(const r of records){
    const s=r.startAt.getTime(),e=r.endAt?.getTime();
    if(s>=lo&&s<hi){starts++;if(e===undefined)unknownDuration++;}
    if(e!==undefined)minutes+=Math.max(0,Math.min(e,hi)-Math.max(s,lo))/60000;
   }
   return {date:new Date(lo).toISOString().slice(0,10),starts,knownMinutes:Math.round(minutes),scenarioMinutes:Math.round(minutes*(1+growth/100)),unknownDuration};
  });
  let conflictPairs=0;
  for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++){
   const a=records[i]!,b=records[j]!;
   if(!a.endAt||!b.endAt||a.sourceRecordId===b.sourceRecordId)continue;
   if(Math.max(a.startAt.getTime(),b.startAt.getTime(),from)>=Math.min(a.endAt.getTime(),b.endAt.getTime(),to))continue;
   if(a.staffRecordIds.some(id=>b.staffRecordIds.includes(id))||a.equipmentRecordIds.some(id=>b.equipmentRecordIds.includes(id)))conflictPairs++;
  }
  const knownMinutes=buckets.reduce((sum,b)=>sum+b.knownMinutes,0);
  return {key,workspaceId:first.workspaceId,tenantKey:first.canonicalTenantKey,source:first.sourceApplicationId,destination:first.destinationApplicationId,records:records.length,knownMinutes,scenarioMinutes:buckets.reduce((sum,b)=>sum+b.scenarioMinutes,0),unknownDuration:records.filter(r=>!r.endAt).length,conflictPairs,busiestDay:[...buckets].sort((a,b)=>b.knownMinutes-a.knownMinutes||b.starts-a.starts||a.date.localeCompare(b.date))[0],buckets};
 });
 return {rows,excluded,truncated,days,growth,from:new Date(from).toISOString(),to:new Date(to).toISOString(),peerAvailabilityKnown:false,automaticScheduleMutation:false};
}
