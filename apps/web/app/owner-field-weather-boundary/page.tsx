import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild467Owner} from "@/lib/build467-field-weather-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
const readable=(s:string)=>s.replaceAll("_"," ").replaceAll("."," ");
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-field-weather-boundary");
 const r=await readBuild467Owner(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 467 · Yard Workers field safety evidence</p>
  <h1 className="b449-heading">Offline replay, weather delays and no-work boundaries</h1>
  <p className="b449-lead">Owner-only, read-only observations from Yard Workers signed receipt records. This dashboard does not dispatch staff, release a safety hold, send customer messages or query a weather provider.</p>
  <div className="b449-grid">
   <article className="b449-card"><h2>Field dispatch cases</h2><strong className="b449-value">{r.caseCount||"Not observed"}</strong></article>
   <article className="b449-card"><h2>Offline replays reported</h2><strong className="b449-value">{r.caseCount?r.sourceReportedReplayReceipts:"Not observed"}</strong><p>{r.pendingReplays} pending, {r.rejectedReplays} rejected</p></article>
   <article className="b449-card"><h2>Weather delay reports</h2><strong className="b449-value">{r.caseCount?r.weatherDelays:"Not observed"}</strong></article>
   <article className="b449-card"><h2>Active no-work holds</h2><strong className="b449-value">{r.caseCount?r.activeNoWorkHolds:"Not observed"}</strong><p>Field attempts during a hold: {r.unsafeAttemptReports}</p></article>
  </div>
  <section className="b449-section">
   <h2>Current observation</h2>
   <p><strong>{readable(r.observationStatus)}</strong></p>
   <p>Source event contract: {readable(r.sourceEventContract)}.</p>
   <p className="b449-muted">Existing Yard Workers source records define weather observations, supervisor workability decisions, offline field-evidence custody and dispatch holds. The Master-side event names are a candidate interface until the source owner authorizes and publishes them. No missing data is interpreted as a successful test.</p>
  </section>
  <section className="b449-section">
   <h2>Original dispatch evidence</h2>
   {r.cases.length===0?<p>No authentic eligible Yard Workers source events have arrived. No test or manual data entry is currently requested. Original field/dispatch safety acceptance remains unverified.</p>:
    <div className="b449-apps">{r.cases.map(c=><article className="b449-app" key={c.caseKey}>
     <strong>Dispatch {c.dispatchId}</strong>
     <p>Original work order: {c.workOrderId} · Site: {c.siteId} · Company: {c.companyId}</p>
     <p>Status: {readable(c.status)}</p>
     <p>Offline queue: {c.queueCount} · Replay receipts: {c.reportedReplayReceipts} · Pending: {c.pendingReplays} · Rejected: {c.replayRejections}</p>
     <p>Weather: {readable(c.weatherState)} · Decision: {c.weatherDecision??"not recorded"}</p>
     <p>No-work boundary: {readable(c.noWorkState)} · Reported attempts while held: {c.unsafeAttemptReports}</p>
     <p>Evidence gaps: {c.issues.length?c.issues.map(readable).join("; "):"No source-stage gap detected; physical proof still not established"}</p>
     <p>Most recent receipt: {c.receiptAgeMinutes} minutes old {c.stale?"(stale)":""}</p>
     <p className="b449-muted">Independent weather approval, original crew work, released dispatch and customer notice: NOT VERIFIED</p>
    </article>)}</div>}
  </section>
  <section className="b449-section">
   <h2>Safety and source-integrity boundaries</h2>
   <p>Original receipts in window: {r.rawSourceReceiptWindowCount}. Normalized: {r.acceptedUniqueEventCount}. Excluded: {r.sourceMappingExcluded+r.excludedEvents}. Duplicate event IDs: {r.duplicateIdsSuppressed}. Conflicting event IDs: {r.conflictingEventIds}. Conflicting receipt IDs: {r.conflictingReceiptIds}. Older source revisions ignored: {r.olderStageVersionsIgnored}.</p>
   <p className="b449-muted">Read-only, latest {r.sourceLimit} receipts in 14 days. {r.sourceWindowPotentiallyTruncated?"Source row limit reached: earlier evidence may be missing.":"No source-limit indication."} Recorded weather is not a live forecast. Nothing here proves permission to work, safety signoff, completed field labour or customer acceptance.</p>
  </section>
  <nav className="b449-links">
   <Link href="/owner-rosie-booking-parity">Build 468 Rosie booking and capacity parity</Link>
   <Link href="/owner-yw-north-bed-trace">Build 466 North bed change orders</Link>
   <Link href="/owner-seven-source-freshness">Build 462 signed-source freshness</Link>
   <Link href="/owner-evidence-quality">Evidence quality</Link>
  </nav>
 </main>;
}
