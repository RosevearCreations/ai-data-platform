import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild468Owner} from "@/lib/build468-rosie-booking-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
const money=(cents:number)=>new Intl.NumberFormat("en-CA",{style:"currency",currency:"CAD"}).format(cents/100);
const label=(value:string)=>value.replaceAll("_"," ").replaceAll("."," ");
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-rosie-booking-parity");
 const r=await readBuild468Owner(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 468 · Rosie Dazzlers</p>
  <h1 className="b449-heading">Smart and Manual booking parity</h1>
  <p className="b449-lead">Owner-only, read-only capacity and deposit comparison from signed source receipts. This page cannot reserve a slot, charge a deposit, or override Rosie booking rules.</p>
  <div className="b449-grid">
   <article className="b449-card"><h2>Original source cases</h2><strong className="b449-value">{r.caseCount||"Not observed"}</strong></article>
   <article className="b449-card"><h2>Matching quote cases</h2><strong className="b449-value">{r.caseCount?r.sourceReportedMatchingCases:"Not observed"}</strong></article>
   <article className="b449-card"><h2>Source-reported one-winner races</h2><strong className="b449-value">{r.caseCount?r.sourceReportedOneWinnerCases:"Not observed"}</strong></article>
   <article className="b449-card"><h2>Possible double-bookings</h2><strong className="b449-value">{r.caseCount?r.sourceReportedDoubleBookingRisks:"Not observed"}</strong></article>
  </div>
  <section className="b449-section">
   <h2>Acceptance status: {label(r.observationStatus)}</h2>
   <p>Source event contract: <strong>{label(r.sourceEventContract)}</strong>.</p>
   <p className="b449-muted">Rosie retains booking and financial authority. Proposed event names are only candidates until Rosie publishes them through an authorized signed source contract. Even a complete source report is not an independent last-slot or payment witness.</p>
  </section>
  <section className="b449-section">
   <h2>Vehicle and slot cases</h2>
   {!r.cases.length?<p>No eligible authenticated Rosie booking receipts observed. No operator data entry or fabricated sample receipts are requested. Real Smart/Manual and contested half-day acceptance remains unverified.</p>:
    <div className="b449-apps">{r.cases.map(c=><article className="b449-app" key={c.caseKey}>
     <strong>{c.serviceDate} · {c.slotId} · {c.vehicleClass}</strong>
     <p>Tenant: {c.tenantId} · Company: {c.companyId} · Service: {c.serviceCode}</p>
     <p>Smart quote: {c.smartQuote?money(c.smartQuote.priceCents)+" · "+c.smartQuote.durationMinutes+" min · deposit "+money(c.smartQuote.depositCents):"Not observed"}</p>
     <p>Manual quote: {c.manualQuote?money(c.manualQuote.priceCents)+" · "+c.manualQuote.durationMinutes+" min · deposit "+money(c.manualQuote.depositCents):"Not observed"}</p>
     <p>Source-reported confirmations: {c.sourceReportedConfirmedCount} · Rejections: {c.sourceReportedRejectedCount} · Deposit receipt records: {c.sourceReportedDepositEntries}</p>
     <p>One winner demonstrated by source report: {c.sourceReportedOneWinner?"Reported, not independently witnessed":"NOT OBSERVED"}</p>
     <p>Evidence: <strong>{label(c.observationStatus)}</strong>. {c.issues.length?c.issues.map(label).join("; "):"No source-stage gap detected"}</p>
     <p className="b449-muted">Original customer confirmation, slot lock and payment settlement: NOT VERIFIED. Last receipt: {c.sourceReceiptAgeMinutes} minutes ago.</p>
    </article>)}</div>}
  </section>
  <section className="b449-section">
   <h2>Intake integrity and safety</h2>
   <p>Authenticated receipt rows: {r.rawSourceReceiptWindowCount}. Normalized: {r.acceptedUniqueEventCount}. Excluded: {r.sourceMappingExcluded+r.excludedEvents}. Duplicate events: {r.duplicateEventsSuppressed}. Conflicting event IDs: {r.conflictingEventIds}. Conflicting receipt IDs: {r.conflictingReceiptIds}.</p>
   <p className="b449-muted">Last 14 days, maximum {r.sourceLimit} receipts. {r.sourceWindowPotentiallyTruncated?"Limit reached: older evidence may be missing.":"No source-limit indication."} No customer names, contact details, VINs or payment credentials are returned.</p>
  </section>
  <nav className="b449-links">
   <Link href="/owner-rosie-job-handover">Build 469 handover and return-visit evidence</Link>
   <Link href="/owner-field-weather-boundary">Build 467 field and weather evidence</Link>
   <Link href="/owner-evidence-quality">Master evidence quality</Link>
   <Link href="/owner-seven-source-freshness">Signed-source freshness</Link>
  </nav>
 </main>;
}
