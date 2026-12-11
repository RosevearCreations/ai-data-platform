export type KnowledgeTopic={title:string;summary:string;steps?:readonly string[];notes?:readonly string[];manual?:readonly string[]};
export function searchKnowledgePassages(query:string,topics:Readonly<Record<string,KnowledgeTopic>>,limit=12){
 const normalized=query.trim().toLowerCase().replace(/\s+/g," ").slice(0,120);
 const terms=[...new Set(normalized.split(" ").filter(Boolean))];
 if(!terms.length)return [];
 const matches=Object.entries(topics).flatMap(([key,topic])=>{
  const passages=[{section:"Summary",index:0,excerpt:topic.summary},...(["steps","notes","manual"] as const).flatMap(section=>(topic[section]??[]).map((excerpt,index)=>({section,index:index+1,excerpt})))];
  return passages.flatMap(p=>{
   const text=p.excerpt.toLowerCase(),title=topic.title.toLowerCase();
   if(!terms.every(t=>text.includes(t)||title.includes(t)))return [];
   if(!terms.some(t=>text.includes(t)))return [];
   const score=terms.reduce((s,t)=>s+(text.includes(t)?4:0)+(title.includes(t)?2:0),0)+(text.includes(normalized)?10:0);
   return [{id:key+":"+p.section+":"+p.index,title:topic.title,href:"/help#"+encodeURIComponent(key),...p,score}];
  });
 });
 return matches.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,Math.min(30,Math.max(1,limit)));
}
