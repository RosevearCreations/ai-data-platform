import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild463465Site12Batch} from "@/lib/build463-465-site12-batch-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
const human=(v:string)=>v.replaceAll("_"," ").replaceAll("."," ");
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-site12-backlog");
 const r=await readBuild463465Site12Batch(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Builds 463–465 · Site 12 evidence closure</p>
  <h1 className="b449-heading">iCamp Site 12 · Three-journey backlog</h1>
  <p className="b449-lead">Owner-only source evidence for repair, paid add-on, and reconnect/replay integrity. A production-ready Master release is not proof that iCamp has finished these journeys.</p>
  <div className="b449-grid">
   <article className="b449-card"><h2>463 · Free repairs</h2><strong className="b449-value">{r.repair.reportedResolved}/{r.repair.denominator}</strong><p>Source-reported resolutions; independently accepted: 0</p></article>
   <article className="b449-card"><h2>464 · Paid add-ons</h2><strong className="b449-value">{r.addon.sourceReportedComplete}/{r.addon.denominator}</strong><p>Source stages complete; verified settlement: 0</p></article>
   <article className="b449-card"><h2>465 · Duplicate deliveries</h2><strong className="b449-value">{r.replay.suppressedDuplicateEventIds}</strong><p>Conflicts: {r.replay.conflictingEventIds}; zero-duplicate-charges proof not supplied</p></article>
  </div>
  <section className="b449-section"><h2>463 — Free repair lifecycle</h2>
   {r.repair.rows.length===0?<p>No real guest repair lifecycle events received. Status: UNVERIFIED.</p>:
    <div className="b449-apps">{r.repair.rows.map(j=><article className="b449-app" key={j.journeyKey}>
     <strong>{j.operationId}</strong><p>Guest request: {j.requested?"reported":"missing"} · staff acknowledgement: {j.acknowledged?"reported":"missing"} · resolution: {j.resolved?"reported":"not reported"}</p>
     <p>Missing: {j.missing.map(human).join(", ")}</p>
     <p>Source: {j.status.replaceAll("_"," ")} · independent guest/map verification not established</p>
    </article>)}</div>}
  </section>
  <section className="b449-section"><h2>464 — Paid add-on, inventory and folio</h2>
   {r.addon.rows.length===0?<p>No paid add-on source journey received. No amount or inventory use can be verified.</p>:
    <div className="b449-apps">{r.addon.rows.map(j=><article className="b449-app" key={j.journeyKey}>
     <strong>{j.operationId}</strong><p>Reported stages: {j.sourceStagesPresent}/{j.sourceStagesRequired} · folio reference {j.folioReference??"missing"}</p>
     <p>Missing: {j.missing.map(human).join(", ")}</p>
     <p>Source settlement, stock decrement and balance: NOT VERIFIED</p>
    </article>)}</div>}
  </section>
  <section className="b449-section"><h2>465 — Offline and duplicate replay</h2>
   <p>Unique events: {r.replay.uniqueEventsAccepted}; duplicate IDs suppressed: {r.replay.suppressedDuplicateEventIds}; out-of-order versions: {r.replay.olderVersionsIgnored}; conflicts: {r.replay.conflictingEventIds}.</p>
   <p>Readback holds: {r.replay.blockers.map(human).join(", ")}</p>
   <p>Independent zero-duplicate-charge and offline reconnect evidence: NOT VERIFIED</p>
  </section>
  <p className="b449-muted">Source data window: latest 14 days, bounded 1,000 webhook receipts. Master does not post folio lines, issue payments, edit reservations, actuate campsite maps or resolve staff work orders. iCamp remains the authoritative source.</p>
  <nav className="b449-links"><Link href="/icamp-reconciliation">Build 515 iCamp financial reconciliation</Link><Link href="/owner-yw-north-bed-trace">Build 466 Yard Workers North bed trace</Link><Link href="/owner-site12-trace">Original Build 452 Site 12 trace</Link><Link href="/owner-intake-readiness">Master intake source health</Link><Link href="/owner-seven-source-freshness">Signed-source freshness</Link></nav>
 </main>;
}
