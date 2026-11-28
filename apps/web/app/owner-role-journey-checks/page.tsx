import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild459RoleChecks} from "@/lib/build459-role-check-database";
import {ROLE_MATRIX} from "@/lib/build459-role-check-policy";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-role-journey-checks");
 const s=await readBuild459RoleChecks(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 459 · Role-separated customer journey evidence</p>
  <h1 className="b449-heading">Multi-role testing and permission boundaries</h1>
  <p className="b449-lead">Compare expected actions to observed access for separate guest, customer, crew, staff and owner contexts. These are owner-submitted observations, not live authorization certification.</p>
  <div className="b449-grid">
   <section className="b449-card"><h2>Recorded checks</h2><strong className="b449-value">{s.summary.recorded}</strong></section>
   <section className="b449-card"><h2>Access mismatches</h2><strong className="b449-value">{s.summary.roleBoundaryMismatches}</strong></section>
   <section className="b449-card"><h2>Independently verified</h2><strong className="b449-value">0</strong></section>
  </div>
  <section className="b449-section"><h2>Recommended role test scenarios</h2><div className="b449-apps">
   {ROLE_MATRIX.map((r,i)=><article className="b449-app" key={i}>
    <strong>{r.app.replaceAll("_"," ")} · {r.journey.replaceAll("_"," ")}</strong>
    <p>{r.actor} attempts {r.action.replaceAll("_"," ")} — expected {r.expected} (target: {r.target})</p>
   </article>)}
  </div></section>
  <section className="b449-section"><h2>Owner-recorded permission observations</h2>
   {s.checks.length===0?<p>No role observations recorded. Peer application permissions have not been verified.</p>:
    <div className="b449-apps">{s.checks.map(c=><article key={c.check_id} className="b449-app">
     <strong>{c.source_app.replaceAll("_"," ")} · {c.journey_key.replaceAll("_"," ")}</strong>
     <p>{c.actor_role} → {c.action_key.replaceAll("_"," ")}: expected {c.expected_access}, observed {c.observed_access}</p>
     <p>Session mode: {c.session_evidence} · device {c.device_class} · release {c.release_sha.slice(0,12)}</p>
     <p>Evidence: {c.evidence_ref??"None"} · Certification: UNVERIFIED</p>
    </article>)}</div>}
  </section>
  <p className="b449-muted">Role checks are append-only and can be submitted via authenticated POST /api/owner-role-journey-checks using an existing Build 458 attempt ID. A matching owner report cannot certify a real guest session or a tenant's authorization policy.</p>
  <nav className="b449-links"><Link href="/owner-release-regressions">Build 460 release regressions</Link><Link href="/owner-journey-evidence">Build 458 source attempts</Link><Link href="/owner-recurrence-forecast">Build 457 recurrence</Link></nav>
 </main>;
}
