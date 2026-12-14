import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild466NorthBedOwner} from "@/lib/build466-yw-north-bed-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
const words=(value:string)=>value.replaceAll("_"," ").replaceAll("."," ");
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-yw-north-bed-trace");
 const r=await readBuild466NorthBedOwner(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 466 · Yard Workers · Source evidence</p>
  <h1 className="b449-heading">North bed change-order journey</h1>
  <p className="b449-lead">Read-only Master view of already-authenticated Yard Workers webhook receipts. This is not a Yard Workers work-order editor and does not authorize field work, customer approval or billing.</p>
  <div className="b449-grid">
   <article className="b449-card"><h2>Observed change orders</h2><strong className="b449-value">{r.journeyCount}</strong></article>
   <article className="b449-card"><h2>Reported stages present</h2><strong className="b449-value">{r.denominator?String(r.sourceReportedComplete)+"/"+String(r.denominator):"Not observed"}</strong><p>Source reports only, not independent acceptance</p></article>
   <article className="b449-card"><h2>Missing or incomplete</h2><strong className="b449-value">{r.denominator?r.missingJourneys:"Not observed"}</strong></article>
   <article className="b449-card"><h2>Duplicate IDs suppressed</h2><strong className="b449-value">{r.duplicatesSuppressed}</strong><p>Conflicting IDs: {r.conflictingEventIds}</p></article>
  </div>
  <section className="b449-section"><h2>Production observation</h2>
   <p><strong>{words(r.observationStatus)}</strong></p>
   <p className="b449-muted">Event contract: {words(r.sourceEventContract)}. YW owns the authoritative company, property, customer consent, costs, original work order, budget and Finance records. No cross-app source event is fabricated or provisioned.</p>
  </section>
  <section className="b449-section"><h2>Field discovery to invoice evidence</h2>
   {r.journeys.length===0?<p>No qualifying signed North bed change-order events have arrived. This is a missing source-feed observation, not a passing customer journey. No user data entry is requested here.</p>:
   <div className="b449-apps">{r.journeys.map(j=><article className="b449-app" key={j.journeyKey}>
    <h3>Change order: {j.changeOrderId}</h3>
    <p>Tenant: {j.tenantId} · Original work order: {j.workOrderId}</p>
    <p>Property: {j.siteId} · Zone: {j.zoneName} ({j.zoneId})</p>
    <p>Status: <strong>{words(j.sourceStageReadiness)}</strong></p>
    <p>Customer decision: {words(j.latestCustomerDecision)}</p>
    <p>Observed stages: {j.stages.map(words).join(", ")||"none"}</p>
    <p>Missing / out-of-order: {j.missingStages.map(words).join(", ")||"none reported"}</p>
    <p>Last source receipt: {j.sourceAgeMinutes} minutes old {j.stale?"(STALE)":""}</p>
    <p className="b449-muted">Independent customer signature, actual scope/budget mutation, completed field work and invoice posting: NOT VERIFIED</p>
   </article>)}</div>}
  </section>
  <section className="b449-section"><h2>Source quality</h2>
   <p>Received in window: {r.rawSourceReceiptWindowCount}; normalized North bed events: {r.acceptedUniqueEventCount}; mapping exclusions: {r.sourceMappingExcluded}; duplicate suppressions: {r.duplicatesSuppressed}; conflicting IDs: {r.conflictingEventIds}; older stages ignored: {r.outOfOrderIgnored}.</p>
   <p className="b449-muted">Read-only 14-day source window; latest {r.sourceLimit} matched receipts. {r.sourceWindowPotentiallyTruncated?"Source limit reached; historical rows may be missing.":"No source-limit indication."} Independent production acceptance remains HOLD until original YW company and customer evidence is checked.</p>
  </section>
  <nav className="b449-links"><Link href="/yw-job-reconciliation">Build 516 job, schedule and invoice reconciliation</Link>
   <Link href="/owner-field-weather-boundary">Build 467 offline replay and weather holds</Link>
   <Link href="/owner-connection-validation">Source connection validation</Link>
   <Link href="/owner-seven-source-freshness">Seven-source freshness</Link>
   <Link href="/owner-evidence-quality">Evidence quality</Link>
  </nav>
 </main>;
}
