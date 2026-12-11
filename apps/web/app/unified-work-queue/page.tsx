import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {listSharedTaskExchangeForUser} from "@/lib/shared-task-exchange-database";
import {buildOperatorAttentionCenter} from "@/lib/operator-attention";
import {buildUnifiedWorkQueue} from "@/lib/build504-unified-work-queue";
export const dynamic="force-dynamic";
export default async function UnifiedWorkQueuePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Funified-work-queue");
 const params=await searchParams;
 const kind=params.kind==="task"||params.kind==="approval"||params.kind==="exception"?params.kind:"all";
 const [tasks,attention]=await Promise.allSettled([listSharedTaskExchangeForUser(session.user.id),buildOperatorAttentionCenter(session.user.id)]);
 const taskModel=tasks.status==="fulfilled"?tasks.value:null;
 const attentionModel=attention.status==="fulfilled"?attention.value:null;
 const rows=buildUnifiedWorkQueue(taskModel?.tasks??[],taskModel?.packages??[],attentionModel?.items??[]);
 const visible=rows.filter(r=>kind==="all"||r.kind===kind);
 return <main className="shell reviewShell opsCommandScreen opsCommandScreen--management"><section className="hero"><p className="eyebrow">Build 504</p><h1>Unified Task, Approval and Exception Management</h1><p>Prioritized authorized work items and source-linked decisions. Held records are not proof of peer completion, and a passed deadline is not a verified service-level breach.</p><div className="heroActions"><Link href="/shared-task-exchange">Manage tasks and approvals</Link><Link href="/attention">Manage operational exceptions</Link></div></section>
 <section className="reviewQueue"><h2>Work queue</h2><p>Task source: {taskModel?"Available (up to 500 tasks and 500 packages)":"Unavailable"} · Attention source: {attentionModel?"Available (up to 100 findings)":"Unavailable"}. Counts are limited to returned records; unavailable sources are unknown, not clear.</p><nav className="heroActions" aria-label="Work categories">{(["all","task","approval","exception"] as const).map(k=><Link className={kind===k?"primaryLink":"secondaryButton"} key={k} href={"/unified-work-queue?kind="+k}>{k} ({rows.filter(r=>k==="all"||r.kind===k).length})</Link>)}</nav>
 {visible.length?visible.map(r=><article className="reviewBatchSummary" key={r.id}><h3>{r.title}</h3><p>{r.kind} · {r.state}</p><p>{r.detail}</p><p>{r.workspaceId?taskModel?.workspaces.find(w=>w.id===r.workspaceId)?.name??attentionModel?.workspaces.find(w=>w.id===r.workspaceId)?.name??"Authorized workspace":"Aggregate attention finding"}</p>{r.dueAt&&<p>Recorded due time (UTC): {r.dueAt}</p>}<Link href={r.href}>Open governed workbench</Link></article>):<p>No matching records returned from available sources. This does not establish that all tasks or exceptions are resolved.</p>}</section></main>;
}
