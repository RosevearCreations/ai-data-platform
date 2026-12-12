"use strict";
const SHA=/^[a-f0-9]{40}$/;
const OWNER="RosevearCreations";
const REPO=OWNER+"/ai-data-platform";
function candidate(p,base){
 const match=/^build\/(\d+)-([a-z0-9-]+)-(dev|main)$/.exec(p.head?.ref??"");
 if(!match||Number(match[1])<509||match[3]!==base||p.base?.ref!==base||p.head?.repo?.full_name!==REPO||p.base?.repo?.full_name!==REPO||p.user?.login!==OWNER||p.draft||!SHA.test(p.head?.sha??""))return null;
 if(!new RegExp("^Build "+match[1]+"\\b","i").test(p.title??""))return null;
 if(!(p.body??"").split(/\r?\n/).includes("AIDP_RELEASE_AUTHORIZED: "+p.head.sha))return null;
 return {build:Number(match[1]),stem:match[1]+"-"+match[2],sha:p.head.sha};
}
function filesSignature(files,expected){
 if(!Number.isInteger(expected)||expected<1||expected>100||files.length!==expected)return null;
 const safe=files.every(f=>typeof f.filename==="string"&&f.filename.startsWith("apps/web/")&&!f.filename.includes("..")&&["added","modified","removed"].includes(f.status)&&SHA.test(f.sha??"")&&typeof f.patch==="string"&&f.patch.length>0);
 if(!safe)return null;
 return JSON.stringify(files.map(f=>[f.filename,f.status,f.sha,f.patch]).sort((a,b)=>a[0].localeCompare(b[0])));
}
function verifyRun(run,p){
 return run.event==="pull_request"&&run.path===".github/workflows/verify.yml"&&run.name==="Verify"&&run.head_sha===p.head.sha&&run.head_branch===p.head.ref&&run.head_repository?.full_name===REPO&&run.status==="completed"&&run.conclusion==="success";
}
async function coordinate({github,context,core}){
 const {owner,repo}=context.repo;
 if(owner+"/"+repo!==REPO)throw Error("repository_scope_denied");
 const args={owner,repo};
 const get=async n=>(await github.rest.pulls.get({...args,pull_number:n})).data;
 const branch=async b=>(await github.rest.repos.getBranch({...args,branch:b})).data.commit.sha;
 const all=await github.paginate(github.rest.pulls.list,{...args,state:"all",sort:"updated",direction:"desc",per_page:100},(r,done)=>{done();return r.data;});
 const open=await github.paginate(github.rest.pulls.list,{...args,state:"open",per_page:100});
 const ordered=open.map(p=>({p,c:candidate(p,"main")})).filter(x=>x.c).sort((a,b)=>a.c.build-b.c.build||a.p.number-b.p.number);
 const result=[];
 if(!ordered.length){await core.summary.addHeading("AIDP release coordination").addRaw("No explicitly authorized pending main candidate.").write();return;}
 // Only one numbered release per execution. Never skip an older open numbered release.
 const target=ordered[0];
 if(open.some(p=>p.base?.ref==="main"&&/^Build\s+(\d+)\b/i.test(p.title??"")&&Number(/^Build\s+(\d+)\b/i.exec(p.title)[1])<=target.c.build&&p.number!==target.p.number)){core.notice("Earlier or competing main candidate requires reconciliation");return;}
 const peers=[...new Map([...open,...all].map(p=>[p.number,p])).values()].filter(p=>candidate(p,"dev")?.stem===target.c.stem&&(p.state==="open"||p.merged_at));
 if(peers.length!==1){core.notice("Missing or ambiguous paired dev candidate");return;}
 const main=await get(target.p.number),dev=await get(peers[0].number);
 const m=candidate(main,"main"),d=candidate(dev,"dev");
 if(!m||!d||m.stem!==d.stem||main.state!=="open"||(!dev.merged&&dev.state!=="open"))return;
 const files=async p=>github.paginate(github.rest.pulls.listFiles,{...args,pull_number:p.number,per_page:100});
 const ms=filesSignature(await files(main),main.changed_files),ds=filesSignature(await files(dev),dev.changed_files);
 if(!ms||ms!==ds){core.notice("Candidate file parity or supported change scope not established");return;}
 const currentMain=await branch("main");
 const currentDev=await branch("dev");
 async function ahead(base,head){
  const r=await github.rest.repos.compareCommitsWithBasehead({...args,basehead:base+"..."+head});
  return r.data.status==="ahead"&&r.data.behind_by===0;
 }
 if(main.mergeable!==true||!await ahead(currentMain,m.sha)){core.notice("Main candidate is not mergeable against current main");return;}
 if(dev.merged){
  if(!SHA.test(dev.merge_commit_sha??""))return;
  const r=await github.rest.repos.compareCommitsWithBasehead({...args,basehead:dev.merge_commit_sha+"..."+currentDev});
  if(!["ahead","identical"].includes(r.data.status))return;
 }else if(dev.mergeable!==true||!await ahead(currentDev,d.sha)){core.notice("Dev candidate needs reconciliation");return;}
 const runs=(await github.rest.actions.listWorkflowRuns({...args,workflow_id:"verify.yml",head_sha:m.sha,event:"pull_request",per_page:30})).data.workflow_runs;
 const latest=runs.filter(r=>r.head_sha===m.sha&&r.head_branch===main.head.ref).sort((a,b)=>b.id-a.id)[0];
 if(!latest||!verifyRun(latest,main)){core.notice("Exact main Verify run is not successful");return;}
 const jobs=await github.paginate(github.rest.actions.listJobsForWorkflowRun,{...args,run_id:latest.id,filter:"latest",per_page:100});
 if(!jobs.some(j=>j.conclusion==="success"&&j.steps?.some(s=>s.name==="Run authoritative compact promotion gate"&&s.conclusion==="success"))){core.notice("Required promotion step not demonstrated");return;}
 async function unchanged(p,base,expectedBase){
  const fresh=await get(p.number);
  return fresh.state==="open"&&fresh.mergeable===true&&candidate(fresh,base)?.sha===p.head.sha&&await branch(base)===expectedBase;
 }
 if(!dev.merged){
  if(!await unchanged(dev,"dev",currentDev)||!await unchanged(main,"main",currentMain))return;
  const r=await github.rest.pulls.merge({...args,pull_number:dev.number,sha:d.sha,merge_method:"merge"});
  if(!r.data.merged)throw Error("dev_merge_not_confirmed");
  result.push("Dev merged: "+r.data.sha);
 }
 if(!await unchanged(main,"main",currentMain)){core.notice("Main changed after dev; recheck required");return;}
 const r=await github.rest.pulls.merge({...args,pull_number:main.number,sha:m.sha,merge_method:"merge"});
 if(!r.data.merged)throw Error("main_merge_not_confirmed");
 result.push("Main merged: "+r.data.sha);
 await core.summary.addHeading("AIDP release coordination").addRaw(result.join("\n")+"\nExact production deployment and operational acceptance remain unverified. No rollback executed.").write();
}
module.exports={candidate,filesSignature,verifyRun,coordinate};
