// Build 473: independent read-only deployment proof; never update a signer pin or provider setting.
const sources={
 icamp:{alias:"i-camp-pi.vercel.app",projectId:"prj_h0MDMYdA0Cc3jwTz48aQ6fghaMyQ",repo:"iCamp"},
 yw:{alias:"yw-alpha.vercel.app",projectId:"prj_qqjary7NMn04Bv5epI9rOM4XM34W",repo:"yw"}
} as const;
export type Build473ProviderApp=keyof typeof sources;
export function isBuild473ProviderApp(appId:string):appId is Build473ProviderApp{return appId==="icamp"||appId==="yw";}
const SHA=/^[a-f0-9]{40}$/;
export function build473ProviderMatch(appId:string,commit:string,raw:unknown):string|null{
 if(!isBuild473ProviderApp(appId)||!SHA.test(commit)||!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const x=raw as {id?:unknown;readyState?:unknown;target?:unknown;projectId?:unknown;project?:{id?:unknown};alias?:unknown;meta?:Record<string,unknown>};
 const expected=sources[appId],m=x.meta;
 if(typeof x.id!=="string"||!/^dpl_[A-Za-z0-9]+$/.test(x.id)||x.readyState!=="READY"||x.target!=="production"||
  (x.projectId??x.project?.id)!==expected.projectId||!Array.isArray(x.alias)||!x.alias.includes(expected.alias)||
  m?.githubOrg!=="RosevearCreations"||m?.githubRepo!==expected.repo||m?.githubCommitRef!=="main"||m?.githubCommitSha!==commit)return null;
 return x.id;
}
export async function verifyBuild473ProviderRevision(appId:string,commit:string):Promise<string|null>{
 if(process.env.VERCEL_ENV!=="production"||!isBuild473ProviderApp(appId)||!SHA.test(commit))return null;
 // A dedicated provider read credential is intentionally not inferred from any other secret.
 const token=process.env.ROSEVEAR_BUILD473_VERCEL_READ_TOKEN;
 if(!token)return null;
 const source=sources[appId];
 const url=new URL("https://api.vercel.com/v13/deployments/"+source.alias);
 url.searchParams.set("teamId","team_77mBUmJKBlSKp9TZc9TP04pl");
 try{
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!response.ok){await response.body?.cancel();return null;}
  const body=await response.text();
  if(Buffer.byteLength(body,"utf8")>512000)return null;
  return build473ProviderMatch(appId,commit,JSON.parse(body));
 }catch{return null;}
}
export function build473ReleaseKey(appId:Build473ProviderApp){return appId==="icamp"?"ROSEVEAR_SYSOP_EXPECTED_COMMIT_ICAMP":"ROSEVEAR_SYSOP_EXPECTED_COMMIT_YW";}
