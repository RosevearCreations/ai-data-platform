import Link from "next/link";
import Recorder from "./recorder";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {build499JourneyAnalytics} from "@/lib/build499-journey-analytics";
import {readBuild452Site12Owner} from "@/lib/build452-site12-trace-database";
import {readBuild467Owner} from "@/lib/build467-field-weather-database";
import {readBuild468Owner} from "@/lib/build468-rosie-booking-database";
import {readBuild469Owner} from "@/lib/build469-rosie-handover-database";
import {readBuild458OwnerRegistry} from "@/lib/build458-journey-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-journey-evidence");
 const s=await readBuild458OwnerRegistry(session.user.id);
 const [camp,yw,booking,handover]=await Promise.allSettled([readBuild452Site12Owner(session.user.id),readBuild467Owner(session.user.id),readBuild468Owner(session.user.id),readBuild469Owner(session.user.id)]);
 const analytics=build499JourneyAnalytics(s.attempts,{camp:camp.status==="fulfilled"?camp.value:null,yw:yw.status==="fulfilled"?yw.value:null,booking:booking.status==="fulfilled"?booking.value:null,handover:handover.status==="fulfilled"?handover.value:null});
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 458 · Master Evidence Registry</p>
  <h1 className="b449-heading">Customer-journey evidence by release, role and device</h1>
  <p className="b449-lead">A READY deployment is not proof of a completed customer journey. This owner-only registry records reported attempts and keeps missing independent verification explicit.</p>
  <div className="b449-grid">
   <section className="b449-card"><h2>Recorded attempts</h2><strong className="b449-value">{s.summary.recordedAttempts}</strong></section>
   <section className="b449-card"><h2>Reported failures</h2><strong className="b449-value">{s.summary.ownerReportedOutcomes.FAILED}</strong></section>
   <section className="b449-card"><h2>Independently certified</h2><strong className="b449-value">Not verified</strong></section>
  </div>
  <section className="b449-section"><h2>Build 499 · Customer Journey and Service Performance Analytics</h2><p>Reported tests from the latest 200 registry entries, across releases, not commercial conversion or customer satisfaction. Source summaries cover limited 14-day receipt windows, up to 1,000 receipts per feed, and are not independent customer certification.</p><div className="b449-apps">{analytics.apps.map(a=><article className="b449-app" key={a.app}><strong>{a.app.replaceAll("_"," ")}</strong><p>Attempts: {a.reportedAttempts} · Demonstrated: {a.demonstrated} · Partial: {a.partial} · Failed: {a.failed} · Unverified: {a.unverified}</p><p>Releases: {a.releaseCount} · Device classes: {a.deviceCount} · Roles: {a.roleCount}</p><p>Independent success rate, booking conversion and customer satisfaction: UNKNOWN</p></article>)}</div><h3>Source-reported service indicators</h3><div className="b449-apps">{analytics.metrics.map(m=><article key={m.app+":"+m.label} className="b449-app"><strong>{m.app.replaceAll("_"," ")} · {m.label}</strong><p>{m.count===null?"UNKNOWN":m.count}</p><p>{m.scope}</p></article>)}</div></section>
  <Recorder/>
  <section className="b449-section"><h2>Latest recorded journey attempts</h2>
   {s.attempts.length===0?<p>No attempts have been recorded. No customer-journey success rate can be calculated.</p>:
    <div className="b449-apps">{s.attempts.map(a=><article className="b449-app" key={a.record_id}>
      <strong>{a.source_app.replaceAll("_"," ")} · {a.journey_key.replaceAll("_"," ")}</strong>
      <span className="b449-status">{a.observed_outcome}</span>
      <p>Release {a.release_sha.slice(0,12)} · {a.role_name} · {a.device_class} ({a.device_mode})</p>
      <p>Attempt {a.attempt_key} · Observation {a.observed_at} · Evidence reference {a.evidence_ref??"missing"}</p>
      <p className="b449-muted">Owner-reported, not independently certified · {a.recorded_at}</p>
     </article>)}</div>}
  </section>
  <p className="b449-muted">Record attempts using authenticated POST /api/owner-journey-evidence with the exact release SHA and source evidence reference. This interface does not seed successful results or access peer application customer data.</p>
  <nav className="b449-links"><Link href="/owner-evidence-quality">Build 461 evidence quality</Link><Link href="/owner-release-regressions">Build 460 release regressions</Link><Link href="/owner-role-journey-checks">Build 459 multi-role checks</Link><Link href="/owner-recurrence-forecast">Build 457 recurrence</Link><Link href="/owner-incident-intelligence">Build 456 incident intelligence</Link></nav>
 </main>;
}
