import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild460OwnerRegressions} from "@/lib/build460-release-regression-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
export default async function Page(){
 const s=await auth.api.getSession({headers:await headers()});
 if(!s)redirect("/sign-in?callbackUrl=%2Fowner-release-regressions");
 const data=await readBuild460OwnerRegressions(s.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 460 · Master Intelligence</p>
  <h1 className="b449-heading">Cross-release customer journey regression evidence</h1>
  <p className="b449-lead">Release-to-release comparison of identical app, journey, role, device class and test mode. These are owner-reported attempts—not independently verified customer outcomes. Missing evidence never counts as success.</p>
  <div className="b449-grid">
   <section className="b449-card"><h2>Recorded test contexts</h2><strong className="b449-value">{data.summary.contexts}</strong></section>
   <section className="b449-card"><h2>Reported regression signals</h2><strong className="b449-value">{data.summary.reportedRegressionSignals}</strong></section>
   <section className="b449-card"><h2>Missing or insufficient</h2><strong className="b449-value">{data.summary.insufficientOrMissing}</strong></section>
  </div>
  <section className="b449-section"><h2>Application evidence coverage</h2><div className="b449-apps">
   {data.coverage.map(c=><article className="b449-app" key={c.sourceApp}>
    <strong>{c.sourceApp.replaceAll("_"," ")}</strong>
    <p>{c.recordedContexts} recorded context(s) · {c.status.replaceAll("_"," ")}</p>
   </article>)}
  </div></section>
  <section className="b449-section"><h2>Same-task release comparisons</h2>
   {data.comparisons.length===0?<p>No journey observations recorded. Comparison and improvement percentages are unavailable.</p>:
    <div className="b449-apps">{data.comparisons.map((c,i)=><article className="b449-app" key={i}>
     <strong>{c.sourceApp.replaceAll("_"," ")} · {c.journeyKey.replaceAll("_"," ")}</strong>
     <span className="b449-status">{c.status.replaceAll("_"," ")}</span>
     <p>Role {c.roleName} · {c.deviceClass} ({c.deviceMode})</p>
     <p>Latest: {c.current.releaseSha.slice(0,12)} · {c.current.total} attempts · {c.current.demonstrated} demonstrated, {c.current.partial} partial, {c.current.failed} failed, {c.current.unverified} unverified</p>
     {c.previous?<p>Previous: {c.previous.releaseSha.slice(0,12)} · {c.previous.total} attempts · {c.previous.demonstrated} demonstrated, {c.previous.partial} partial, {c.previous.failed} failed, {c.previous.unverified} unverified</p>:<p>Previous release: no comparable baseline.</p>}
     <p>Reported change: {c.percentagePointChange===null?"Not calculable":c.percentagePointChange+" percentage points"} · independent verification not performed</p>
    </article>)}</div>}
  </section>
  <p className="b449-muted">Percentages require at least {data.summary.sampleMinimum} decisive observations per release with no unverified attempts. Latest {data.observedRows} registry rows assessed; capped at 1,000. Release ordering uses observation times, never alphabetical SHA order. This diagnostic never changes peer apps or their customer records.</p>
  <nav className="b449-links"><Link href="/owner-evidence-quality">Build 461 evidence quality</Link><Link href="/owner-journey-evidence">Build 458 journey attempts</Link><Link href="/owner-role-journey-checks">Build 459 role checks</Link></nav>
 </main>;
}
