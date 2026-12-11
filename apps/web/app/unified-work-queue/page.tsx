import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {listSharedTaskExchangeForUser} from "@/lib/shared-task-exchange-database";
import {buildOperatorAttentionCenter} from "@/lib/operator-attention";
import {paginateOperations} from "@/lib/build506-operations-pagination";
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
 const pagination=paginateOperations(visible,params.page);
 const pageHref=(page:number)=>"/unified-work-queue?kind="+kind+"&page="+page+"#work-queue-results";
 return <main className="shell reviewShell opsCommandScreen opsCommandScreen--management ownerOperations506"><section className="hero"><p className="eyebrow">Build 504</p><h1>Unified Task, Approval and Exception Management</h1><p>Prioritized authorized work items and source-linked decisions. Held records are not proof of peer completion, and a passed deadline is not a verified service-level breach.</p><div className="heroActions"><Link href="/shared-task-exchange">Manage tasks and approvals</Link><Link href="/attention">Manage operational exceptions</Link></div></section>
 <section className="reviewQueue" aria-labelledby="work-queue-results"><h2 id="work-queue-results">Work queue</h2><p>Task source: {taskModel?"Available (up to 500 tasks and 500 packages)":"Unavailable"} · Attention source: {attentionModel?"Available (up to 100 findings)":"Unavailable"}. Counts are limited to returned records; unavailable sources are unknown, not clear.</p><nav className="heroActions" aria-label="Work categories">{(["all","task","approval","exception"] as const).map(k=><Link className={kind===k?"primaryLink":"secondaryButton"} key={k} aria-current={kind===k?"page":undefined} href={"/unified-work-queue?kind="+k+"#work-queue-results"}>{k} ({rows.filter(r=>k==="all"||r.kind===k).length})</Link>)}</nav>
 <p>Showing {pagination.first}–{pagination.last} of {pagination.total} returned items.</p>
 {pagination.items.length?pagination.items.map(r=><article className="reviewBatchSummary workQueueCard506" key={r.id}><h3>{r.title}</h3><p>{r.kind} · {r.state}</p><p>{r.detail}</p><p>{r.workspaceId?taskModel?.workspaces.find(w=>w.id===r.workspaceId)?.name??attentionModel?.workspaces.find(w=>w.id===r.workspaceId)?.name??"Authorized workspace":"Aggregate attention finding"}</p>{r.dueAt&&<p>Recorded due time (UTC): {r.dueAt}</p>}<Link href={r.href} aria-label={"Open governed workbench for "+r.title}>Open governed workbench</Link></article>):<p>No matching records returned from available sources. This does not establish that all tasks or exceptions are resolved.</p>}{pagination.pages>1&&<nav className="heroActions" aria-label="Work queue pages">{pagination.page>1&&<Link className="secondaryButton" href={pageHref(pagination.page-1)}>Previous page</Link>}<span>Page {pagination.page} of {pagination.pages}</span>{pagination.page<pagination.pages&&<Link className="secondaryButton" href={pageHref(pagination.page+1)}>Next page</Link>}</nav>}</section></main>;
}
