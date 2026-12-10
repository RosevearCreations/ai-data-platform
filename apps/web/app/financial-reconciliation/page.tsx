import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {withUserDatabase} from "@/lib/database";
import {readBuild452Site12Owner} from "@/lib/build452-site12-trace-database";
import {auditBuild464} from "@/lib/build464-site12-paid-addon-audit";
import {readBuild469Owner} from "@/lib/build469-rosie-handover-database";
import {build496FinancialCoverage} from "@/lib/build496-financial-coverage";
import CashFlowForecast from "./CashFlowForecast";
export const dynamic="force-dynamic";
export default async function FinancialReconciliationPage(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Ffinancial-reconciliation");
 const role=await withUserDatabase(session.user.id,async c=>(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role);
 if(role!=="owner")return <main className="shell"><h1>Financial reconciliation</h1><p>Master owner access required.</p></main>;
 const [camp,rosie]=await Promise.allSettled([readBuild452Site12Owner(session.user.id).then(auditBuild464),readBuild469Owner(session.user.id)]);
 const m=build496FinancialCoverage(camp.status==="fulfilled"?camp.value:null,rosie.status==="fulfilled"?rosie.value:null);
 const label=(n:number|null)=>n===null?"UNKNOWN":String(n);
 return <main className="shell reviewShell opsDeepScreen opsDeepScreen--management">
 <section className="hero reviewHero"><p className="eyebrow">Build 496</p><h1>Consolidated Financial Reporting and Reconciliation</h1><p>Owner-only, read-only financial evidence coverage. Source reports are not independently settled transactions.</p><Link href="/reporting">Reporting Studio</Link></section>
 <section className="reviewQueue"><h2>Reconciliation coverage</h2><p>Readable source reports: {m.sourceContractsObserved}/4. Existing reports cover a limited 14-day receipt window, not complete business accounts.</p><div className="reviewBatchList">{m.rows.map(r=><article key={r.app} className="reviewBatchSummary"><h3>{r.app}</h3><p>{r.scope}</p><p>Observed cases: {label(r.observed)} · Source-reported complete: {label(r.sourceComplete)} · Independently reconciled: {label(r.independentlyReconciled)}</p></article>)}</div></section>
 <CashFlowForecast/>
 <section className="dataQualityPolicyNote"><h2>Financial statements unavailable</h2><p>Consolidated revenue, expenses and profit remain unknown until complete currency, accounting-period, invoice, cost and settlement records are admitted. No ledger writes are authorized by this report.</p></section></main>;
}
