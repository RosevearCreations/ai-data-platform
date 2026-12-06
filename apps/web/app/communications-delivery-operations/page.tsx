import {headers} from "next/headers";
import Link from "next/link";
import {redirect} from "next/navigation";
import {auth} from "@/lib/auth";
import {readBuild417CommunicationsOperations} from "@/lib/build417-communications-database";

import {readBuild474Dashboard} from "@/lib/build474-operational-ack-database";
import {readBuild476Dashboard} from "@/lib/build476-operational-database";
import {readBuild477Dashboard} from "@/lib/build477-provider-database";
import {readBuild478Dashboard} from "@/lib/build478-broker-database";
import {readBuild479Dashboard} from "@/lib/build479-enrollment-database";
import {readBuild480Dashboard} from "@/lib/build480-receiver-database";
import {readBuild481Dashboard} from "@/lib/build481-provider-exchange-database";
import {readBuild482Dashboard} from "@/lib/build482-recovery-database";
import {readBuild483Dashboard} from "@/lib/build483-receiver-database";
export const dynamic="force-dynamic";

function pretty(value:string){return value.replaceAll("_"," ");}
function seconds(value:number|null){return value===null?"UNKNOWN":value+"s";}

export default async function CommunicationsDeliveryOperationsPage(){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session)redirect("/sign-in?callbackUrl=%2Fcommunications-delivery-operations");
  const model=await readBuild417CommunicationsOperations(session.user.id,new Date().toISOString());
  const current=await readBuild474Dashboard(session.user.id);
  const proofs=await readBuild476Dashboard(session.user.id);
  const identity=await readBuild477Dashboard(session.user.id);
  const broker=await readBuild478Dashboard(session.user.id);
 const reconciled=await readBuild479Dashboard(session.user.id);
 const readback=await readBuild480Dashboard(session.user.id);
 const credential=await readBuild481Dashboard(session.user.id);
 const recovery=await readBuild482Dashboard(session.user.id);
 const trust=await readBuild483Dashboard(session.user.id);

  return <main className="shell reviewShell masterInstrumentShell opsCommandScreen opsCommandScreen--status">
    <section className="hero reviewHero">
      <p className="eyebrow">Build 417 · Communications Operations</p>
      <h1>Delivery SLA, ACK Latency, Replay Quality & Dead-Letter Recovery</h1>
      <p className="lead">
        Rosevear Comms Hub remains message authority. This dashboard measures only independently
        admitted delivery evidence; missing receipts remain HOLD and never become synthetic zero-latency success.
      </p>
      <div className="heroActions">
        <Link className="secondaryButton" href="/event-recovery">Dead-Letter Console</Link>
        <Link className="secondaryButton" href="/delivery-guarantees">Delivery Guarantees</Link>
        <Link className="secondaryButton" href="/comms-complementary-plane">Comms Plane</Link>
        <Link className="secondaryButton" href="/master-suite">Server Shell</Link>
      </div>
    </section>

    <section className="dataQualityPolicyNote">
      <strong>{pretty(model.governanceState)}</strong>
      <p>
        Target ACK ≤ {model.policy.ackSlaSeconds}s · queue-to-delivery ≤ {model.policy.queueToDeliverySlaSeconds}s ·
        dead-letter recovery ≤ {model.policy.deadLetterRecoveryHours}h · at most {model.policy.maxReplayAttempts} replay attempts.
      </p>
    </section>

    <section className="reviewSummary">
      <div className="commandMetrics">
        <article><strong>{model.counts.relationshipReceipts}/{model.counts.relationships}</strong><span>relationship receipts</span></article>
        <article><strong>{seconds(model.metrics.averageAckLatencySeconds)}</strong><span>average ACK latency</span></article>
        <article><strong>{model.counts.duplicateSuppressions}</strong><span>duplicates suppressed</span></article>
        <article><strong>{model.counts.deadLetters}</strong><span>dead letters observed</span></article>
      </div>
    </section>

    <section className="reviewQueue"><h2>Build 483 · Actual provider receiver trust</h2><p>Explicit owner configuration {trust.enabled?"present; live proof required":"absent — HOLD"}. {trust.rows.length} recent independently signed and committed trust-probe receipts. Trust admission does not create a scoped broker grant or certify an operational exchange.</p>{trust.rows.map(r=><article className="reviewBatchSummary" key={r.receipt_id}><p>Source receipt {r.receipt_id} · Receiver receipt {r.receiver_receipt_id} · {r.recorded_at}</p></article>)}</section><section className="reviewQueue"><h2>Build 482 · Provider-bound TEST admission and recovery</h2><p>Provider-based enrollment {recovery.enabled?"explicitly enabled; receiver proof required":"disabled — HOLD"}. No automatic resend. Linked synthetic TEST receipts are not operational delivery certification.</p>{recovery.rows.map(r=><article className="reviewBatchSummary" key={r.dispatchId}><p>{r.dispatchId} · {r.state}</p><p>ACK {r.ackId??"not established"} · independent readback {r.readbackId??"not established"}</p></article>)}</section><section className="reviewQueue"><h2>Build 481 · Actual provider credential issuance evidence</h2><p>{credential.rows.length} recent audience-specific Vercel exchange receipts. Issuance and cryptographic verification only; credentials discarded, no broker grant or customer delivery certified.</p>{credential.rows.map(r=><article className="reviewBatchSummary" key={r.receipt_id}><p>{r.receipt_id} · {r.source_revision} · issued evidence {r.recorded_at} · token expiry {r.expires_at}</p></article>)}</section><section className="reviewQueue"><h2>Build 480 · Independent receiver TEST readback</h2><p>Separate challenge-bound signed receiver receipt readback; {readback.rows.length} recorded proofs in the latest 50. Historical synthetic held-effect evidence is not live operational delivery certification.</p>{readback.rows.map(r=><article className="reviewBatchSummary" key={r.receipt_id}><p>Dispatch {r.dispatch_id} · Readback {r.receipt_id} · {r.recorded_at}</p></article>)}</section><section className="reviewQueue"><h2>Build 479 · Broker enrollment reconciliation</h2><p>Fresh provider identity receipts: {reconciled.counts.provider} · fresh signed broker enrollment proofs: {reconciled.counts.preflights} · stored TEST acknowledgements: {reconciled.counts.testAcks} · existing operational evidence records: {reconciled.counts.liveAcks}. Counts are not certification. Each new test requires a current challenge-bound broker enrollment proof; old receipts without a linked preflight remain historical. No automatic resend or live customer delivery.</p><div className="masterGovernanceGrid">{reconciled.rows.map(r=><article className="reviewBatchSummary" key={r.id}><h3>{r.state}</h3><p>{r.id}</p><p>Receiver receipt: {r.receiverReceipt??"not established"}</p></article>)}</div><p>Operational integration certification: NOT VERIFIED.</p></section><section className="reviewQueue"><h2>Build 478 · Scoped broker TEST exchange</h2><p>Dedicated one-use test grant and reviewed broker route {broker.configured?"configured":"not configured — HOLD"}. Each dispatch is reserved durably before network transmission. Only exact independently pinned receiver signatures and committed ACK readback count as a signed TEST held-effect receipt. No automated retry after uncertain delivery. No live business message or operational ACK certification.</p><div className="masterGovernanceGrid">{broker.rows.map(r=><article className="reviewBatchSummary" key={r.dispatch_id}><h3>{r.broker_receipt_id?"SIGNED TEST ACK STORED":"RESERVED / ACK NOT VERIFIED"}</h3><p>{r.dispatch_id}</p><p>{r.recorded_at}</p><p>Receiver receipt {r.broker_receipt_id??"not established"}</p></article>)}</div></section>
<section className="reviewQueue"><h2>Build 477 · Provider identity evidence</h2><p>Vercel-issued production workload identity is verified using the provider public signing keys and exact team/project/environment claims. Observations are not a Comms workload enrollment or independent receiver certificate. Build revision is deployment context, not a signed OIDC claim.</p><p>{identity.rows.length} recent self-identity observations · {identity.configuredSyntheticTestGrants} configured Build 476 test grants · independent receiver certification: HOLD.</p><div className="masterGovernanceGrid">{identity.rows.map(r=><article className="reviewBatchSummary" key={r.receipt_id}><h3>{r.phase}</h3><p>Receipt {r.receipt_id}</p><p>Observed {r.observed_at} · token expiry {r.expires_at}</p><p>Deployment source: {r.source_commit}</p></article>)}</div></section>
<section className="reviewQueue"><h2>Build 476 · Authenticated synthetic operational receipt custody</h2><p>{proofs.configuredGrants} configured scoped test grants · {proofs.rows.length} recent stored signed test receipts (maximum 100).</p><p>Three separately pinned source, Comms broker and destination signatures are required. These are synthetic test attestations only: provider control-plane confirmation and live business delivery are not certified. No customer data or remote action is accepted. Unconfigured or expired evidence remains HOLD.</p><div className="masterGovernanceGrid">{proofs.rows.map(r=><article className="reviewBatchSummary" key={r.receipt_id}><h3>{r.source_app} → {r.destination_app}</h3><p>Signed test receipt: {r.receipt_id}</p><p>Received: {r.received_at} · evidence expiry: {r.expires_at}</p><p>Claimed signed delivery: {r.queue_to_delivery_ms}ms · ACK: {r.delivery_to_ack_ms}ms</p><p>Provider independently verified: NO</p></article>)}</div></section>
<section className="reviewQueue"><h2>Build 474 · Current operational acknowledgement evidence</h2>
<p>Checked {new Date(current.checkedAt).toLocaleString()} · {current.verifiedAckRelationships}/{current.denominator} relationships with current verified ACK evidence · {current.withinSla} within SLA · {current.requiresAttention} need evidence or attention.</p>
<p>Latest admitted receipt per existing relationship; no direction, availability or continuous delivery inference. Expired or missing evidence never counts as current. Daily protected monitoring and on-page readback only. Comms Hub retains send, retry and recovery authority.</p>
<div className="masterGovernanceGrid">{current.rows.map(r=><article key={r.relationship} className="reviewBatchSummary"><h3>{r.relationship}</h3><p><strong>{pretty(r.state)}</strong></p><p>Queue → delivery: {seconds(r.queueToDeliverySeconds)} · delivery → ACK: {seconds(r.ackLatencySeconds)}</p><p>Observed: {r.observedAt?new Date(r.observedAt).toLocaleString():"Not recorded"}</p><p>Evidence expiry: {r.expiresAt?new Date(r.expiresAt).toLocaleString():"Not recorded"}</p><p>Receipt: {r.receiptId??"No admitted evidence"}</p></article>)}</div>
<p>At most 16 observations per relationship. A local incident acknowledgement or signed heartbeat is not an operational delivery acknowledgement.</p></section>
<section className="reviewQueue">
      <div className="sectionHeading"><div>
        <p className="eyebrow">Relationship performance</p>
        <h2>Fourteen canonical communication relationships</h2>
      </div></div>
      <div className="masterGovernanceGrid masterGovernanceGrid--wide">
        {model.relationships.length?model.relationships.map(item=>
          <article className="reviewBatchSummary" key={item.relationship}>
            <h3>{item.relationship.replace("::"," ↔ ")}</h3>
            <p><strong>{item.state}</strong></p>
            <p>Queue → delivery: {seconds(item.queueToDeliverySeconds)}</p>
            <p>Delivery → ACK: {seconds(item.ackLatencySeconds)}</p>
            <p>Replay: {item.replayAttemptCount} · {item.replayOutcome}</p>
            <p>Duplicates: {item.duplicateCount}</p>
          </article>
        ):<article className="reviewBatchSummary">
          <h3>No admitted delivery receipts</h3>
          <p>All 14 relationships remain HOLD until genuine independently verified delivery evidence is admitted.</p>
        </article>}
      </div>
    </section>

    <section className="reviewQueue">
      <div className="sectionHeading"><div>
        <p className="eyebrow">Operations quality</p>
        <h2>Replay and dead-letter controls</h2>
      </div></div>
      <div className="masterGovernanceGrid">
        <article className="reviewBatchSummary">
          <h3>ACK SLA breaches</h3>
          <p>{model.ackSlaBreaches.length}</p>
        </article>
        <article className="reviewBatchSummary">
          <h3>Delivery SLA breaches</h3>
          <p>{model.deliverySlaBreaches.length}</p>
        </article>
        <article className="reviewBatchSummary">
          <h3>Unresolved dead letters</h3>
          <p>{model.unresolvedDeadLetters.length}</p>
        </article>
        <article className="reviewBatchSummary">
          <h3>Recovered dead letters</h3>
          <p>{model.counts.recoveredDeadLetters}</p>
        </article>
      </div>
    </section>

    <section className="dataQualityPolicyNote">
      <strong>Fail-closed communication evidence</strong>
      <p>
        Build 417 does not auto-replay, send a message, activate a receiver, or treat Git/Vercel GREEN as proof
        of external delivery. Direct peer database writes remain forbidden.
      </p>
    </section>
  </main>;
}
