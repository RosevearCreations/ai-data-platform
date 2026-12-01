import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild469Owner} from "@/lib/build469-rosie-handover-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
const money=(cents:number|null)=>cents===null?"Not observed":
 new Intl.NumberFormat("en-CA",{style:"currency",currency:"CAD"}).format(cents/100);
const label=(v:string)=>v.replaceAll("_"," ").replaceAll("."," ");
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-rosie-job-handover");
 const r=await readBuild469Owner(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 469 · Rosie Dazzlers</p>
  <h1 className="b449-heading">Handover, return visits and contribution evidence</h1>
  <p className="b449-lead">Owner-only, read-only observations from previously authenticated Rosie job receipts. No customer details, payment instructions, invoice writes or automatic visit closure.</p>
  <div className="b449-grid">
   <article className="b449-card"><h2>Source-reported jobs</h2><strong className="b449-value">{r.jobCount||"Not observed"}</strong></article>
   <article className="b449-card"><h2>Source-reported customer ACKs</h2><strong className="b449-value">{r.jobCount?r.sourceReportedCustomerAcks:"Not observed"}</strong></article>
   <article className="b449-card"><h2>Return visits still open</h2><strong className="b449-value">{r.jobCount?r.openReturnVisits:"Not observed"}</strong></article>
   <article className="b449-card"><h2>Contribution source reports</h2><strong className="b449-value">{r.jobCount?r.contributionCases:"Not observed"}</strong></article>
  </div>
  <section className="b449-section">
   <h2>Acceptance: {label(r.observationStatus)}</h2>
   <p>Source event contract: <strong>{label(r.sourceEventContract)}</strong>.</p>
   <p className="b449-muted">Proposed event names require Rosie source-owner approval. A source-reported ACK is not an independent customer signature. Source-reported gross revenue minus direct costs is not settled profit or an accounting entry.</p>
  </section>
  <section className="b449-section">
   <h2>Source-reported job cases</h2>
   {!r.jobs.length?<p>No authenticated Rosie handover, return-visit or financial job receipts observed. We are not inventing original customer evidence.</p>:
    <div className="b449-apps">{r.jobs.map(job=><article className="b449-app" key={job.caseKey}>
     <strong>Job {job.jobId} · {job.companyId}</strong>
     <p>Tenant {job.tenantId}</p>
     <p>Handover: {job.handoverSourceReported?"Source-reported":"Not observed"} · Customer ACK: {job.customerAckSourceReported?"Source-reported":"Not observed"}</p>
     <p>Return visit: {job.returnVisitOpen?"Open":job.returnVisitSourceReportedClosed?"Source-reported closed":"Not observed"}</p>
     <p>Gross: {money(job.sourceReportedGrossCents)} · Direct costs: {money(job.sourceReportedDirectCostsCents)} · Source contribution: {money(job.sourceReportedContributionCents)}</p>
     <p>Evidence: <strong>{label(job.observationStatus)}</strong> · {job.issues.length?job.issues.map(label).join("; "):"No source-stage gaps detected"}</p>
     <p className="b449-muted">Independent customer ACK, return completion, payment settlement and cost ledger: NOT VERIFIED. Source receipt age: {job.sourceReceiptAgeMinutes} minutes.</p>
    </article>)}</div>}
  </section>
  <section className="b449-section">
   <h2>Receipt integrity</h2>
   <p>Authenticated source rows: {r.rawSourceReceiptWindowCount}. Accepted unique events: {r.acceptedUniqueEventCount}. Excluded rows: {r.sourceMappingExcluded+r.excludedEvents}. Suppressed duplicate events: {r.duplicateEventsSuppressed}. Conflicting IDs: {r.conflictingEventIds+r.conflictingReceiptIds}.</p>
   <p className="b449-muted">Read-only 14-day window, maximum {r.sourceLimit} rows. {r.sourceWindowPotentiallyTruncated?"Source row cap reached; older evidence may be missing.":"No source row cap detected."}</p>
  </section>
  <nav className="b449-links">
   <Link href="/owner-rosie-booking-parity">Build 468 booking parity</Link>
   <Link href="/owner-evidence-quality">Master evidence quality</Link>
   <Link href="/owner-seven-source-freshness">Signed-source freshness</Link>
  </nav>
 </main>;
}
