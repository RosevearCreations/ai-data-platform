import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild461OwnerEvidenceQuality} from "@/lib/build461-evidence-scoring-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-evidence-quality");
 const r=await readBuild461OwnerEvidenceQuality(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 461 · Master Evidence Quality</p>
  <h1 className="b449-heading">Evidence quality and completion scoring</h1>
  <p className="b449-lead">Stable scope: nine named permission scenarios across four business applications. Missing and simulated checks never count as completed. Reported completion is not independently certified customer functionality.</p>
  <div className="b449-grid">
   <section className="b449-card"><h2>Reported complete</h2><strong className="b449-value">{r.reportedComplete}/{r.denominator}</strong><p>{r.reportedCompletionPercent??"Unknown"}% of fixed scope</p></section>
   <section className="b449-card"><h2>Missing observations</h2><strong className="b449-value">{r.missing}</strong></section>
   <section className="b449-card"><h2>Evidence quality</h2><strong className="b449-value">{r.qualityPoints}/{r.maxQualityPoints}</strong><p>Reported reference quality—not business completion</p></section>
  </div>
  <section className="b449-section"><h2>Scope by application</h2><div className="b449-apps">
   {r.applications.map(a=><article className="b449-app" key={a.app}>
    <strong>{a.app.replaceAll("_"," ")}</strong>
    <p>{a.reportedComplete}/{a.denominator} reported complete · {a.missing} missing · {a.recorded} recorded</p>
   </article>)}
  </div></section>
  <section className="b449-section"><h2>Fixed nine-scenario evidence checklist</h2>
   <div className="b449-apps">{r.scenarios.map(s=><article className="b449-app" key={[s.app,s.journey,s.actor,s.target,s.action].join(":")}>
    <strong>{s.app.replaceAll("_"," ")} · {s.journey.replaceAll("_"," ")}</strong>
    <span className="b449-status">{s.level.replaceAll("_"," ")}</span>
    <p>{s.actor} → {s.action.replaceAll("_"," ")} · expected {s.expected} · observed {s.observedAccess??"NOT OBSERVED"}</p>
    <p>Evidence quality score {s.qualityScore}/3 · Reported match: {s.reportedMatch?"Yes":"Not established"}</p>
    <p className="b449-muted">Independent certification: Not verified</p>
   </article>)}</div>
  </section>
  <p className="b449-muted">Denominator: {r.baseline}. Owner-only read of {r.observationsExamined} latest observations (limit {r.sourceLimit}); {r.truncatedAtLimit?"source limit reached: earlier evidence may be omitted":"no source-limit indication"}. Certified completion remains unavailable until independent evidence is admitted and verified.</p>
  <nav className="b449-links"><Link href="/owner-seven-source-freshness">Build 462 seven-source freshness</Link><Link href="/owner-release-regressions">Build 460 regression comparisons</Link><Link href="/owner-role-journey-checks">Build 459 role observations</Link><Link href="/owner-journey-evidence">Build 458 attempts</Link></nav>
 </main>;
}
