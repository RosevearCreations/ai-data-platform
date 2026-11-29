import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild462OwnerFreshness} from "@/lib/build462-source-freshness-database";
import "../owner-field-enrollment/build449.css";
export const dynamic="force-dynamic";
export default async function Page(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fowner-seven-source-freshness");
 const s=await readBuild462OwnerFreshness(session.user.id);
 return <main className="shell b449-wrapper">
  <p className="eyebrow">Build 462 · Seven-source signed evidence</p>
  <h1 className="b449-heading">Current source freshness and receipt reconciliation</h1>
  <p className="b449-lead">Read-only reconciliation of the last saved signed closure sweep. A past seven-of-seven result is not automatically live or physically witnessed.</p>
  <div className="b449-grid">
   <section className="b449-card"><h2>Current signed snapshots</h2><strong className="b449-value">{s.freshSignedSnapshots}/{s.denominator}</strong></section>
   <section className="b449-card"><h2>Not current</h2><strong className="b449-value">{s.notCurrent}</strong></section>
   <section className="b449-card"><h2>Historically signed</h2><strong className="b449-value">{s.historicalEverSigned}/{s.denominator}</strong></section>
  </div>
  <section className="b449-section"><h2>Latest saved sweep</h2>
   <p>Readback status: <strong>{s.admissionStatus.replaceAll("_"," ")}</strong></p>
   <p>Sweep date: {s.latestSweepAt??"Unavailable"} · age: {s.ageSeconds===null?"unknown":s.ageSeconds+" seconds"} · mode: {s.lastSweepMode??"none"}</p>
   <p>Receipt count and sweep state consistent: {s.latestSweepConsistent?"Yes":"No / unverified"} · historical closure samples examined: {s.snapshotsExamined}</p>
  </section>
  <section className="b449-section"><h2>Seven registered sources</h2><div className="b449-apps">
   {s.rows.map(r=><article className="b449-app" key={r.appId}>
    <strong>{r.appId}</strong><span className="b449-status">{r.state.replaceAll("_"," ")}</span>
    <p>Receipt: {r.receiptId??"not available"} · recorded source commit: {r.sourceCommit?.slice(0,12)??"not available"}</p>
    <p className="b449-muted">Source diagnostic: {r.sourceDetail??"none"} · Independent original-device certificate: not established</p>
   </article>)}
  </div></section>
  <p className="b449-muted">Freshness threshold: 15 minutes current, 15–60 minutes aging, over 60 minutes stale. This page does not run live challenges, rotate keys, change pins, admit fresh receipts or authorize remote recovery. Signed source snapshots and original-device field evidence use different acceptance gates.</p>
  <nav className="b449-links"><Link href="/owner-signer-authority">Source signer diagnostics</Link><Link href="/continuous-production-assurance">Source assurance history</Link><Link href="/owner-evidence-quality">Build 461 evidence quality</Link></nav>
 </main>;
}
