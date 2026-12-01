import {headers} from "next/headers";import {redirect} from "next/navigation";import Link from "next/link";import {auth} from "@/lib/auth";import {readBuild435Dashboard,readBuild471LiveSignedSources} from "@/lib/build435-peer-release-ledger-database";
export const dynamic="force-dynamic";const words=(v:string)=>v.replaceAll("_"," ");
export default async function Page(){const s=await auth.api.getSession({headers:await headers()});if(!s)redirect("/sign-in?callbackUrl=%2Fpeer-release-ledger");const d=await readBuild435Dashboard(s.user.id);const live=await readBuild471LiveSignedSources(s.user.id);
return <main className="shell reviewShell masterInstrumentShell opsCommandScreen opsCommandScreen--status"><section className="hero reviewHero"><p className="eyebrow">Build 435 · Signed Peer Release Ledger</p><h1>Every verified peer revision now has durable history</h1><p className="lead">Signed source revisions are retained with first/last-seen time, observation count, predecessor commit and sequence status. Unknown build numbers remain unresolved rather than guessed.</p><div className="heroActions"><Link className="secondaryButton" href="/cross-app-revision-convergence">Revision Convergence</Link><Link className="secondaryButton" href="/continuous-production-assurance">Production Assurance</Link></div></section>
<section className="reviewSummary"><div className="commandMetrics"><article><strong>{words(d.summary.releaseHistoryState)}</strong><span>ledger state</span></article><article><strong>{d.rows.length}</strong><span>retained verified revisions</span></article><article><strong>{d.summary.regressions}</strong><span>regression holds</span></article><article><strong>{d.summary.unresolved}</strong><span>unresolved build sequences</span></article><article><strong>+8</strong><span>release-coordination points</span></article></div></section>
<section className="reviewQueue">
<h2>Build 471 · Live seven-source version register</h2>
<p>These observed source-signed SHA versions and receipt times are NOT GitHub main-head claims or Comms operational message ACK. A source challenge expires after 60 seconds; historical validity is not current connectivity.</p>
<p>Checked {new Date(live.checkedAt).toLocaleString()} · {live.rows.filter(r=>r.signedVerified).length}/7 most recent source signatures valid · {live.rows.filter(r=>r.signedVerified&&r.challengeWindowActive).length}/7 unexpired challenge windows</p>
<div className="masterGovernanceGrid">{(["ai-data-platform","rosevear-comms-hub","rosevear-ai-hub","icamp","yw","devilndove","rosiedazzlers"] as const).map(appId=>{
const row=live.rows.find(r=>r.appId===appId);
return <article className="reviewBatchSummary" key={appId}>
<h3>{appId}</h3>
<p><strong>{!row?"NO SIGNED SOURCE RECEIPT":!row.signedVerified?"FAILED SIGNATURE / CHALLENGE GATE":row.challengeWindowActive?"CURRENT SIGNED CHALLENGE":"VERIFIED HISTORICAL CHALLENGE — EXPIRED"}</strong></p>
<p>Observed source SHA: {row?.sourceCommit.slice(0,12)??"—"}</p>
<p>Last observed: {row?new Date(row.recordedAt).toLocaleString():"—"}</p>
<p>Receipt ID: {row?.receiptId??"—"}</p>
<p>Private transport: {row?.transportVerified?"SOURCE TRANSPORT VERIFIED (NOT BROKER ACK)":"NOT VERIFIED"}</p>
</article>;
})}</div>
<p>Compare each observed source SHA against the provider's live deployment and GitHub main independently; no legacy source receipt is an operational business ACK.</p>
</section>
<section className="reviewQueue"><div className="masterGovernanceGrid">{d.rows.map(row=><article className="reviewBatchSummary" key={row.ledger_id}><h3>{row.app_id} · {row.source_build_label??"build unresolved"}</h3><p><strong>{words(row.continuity_state)}</strong></p><p>{row.source_commit.slice(0,12)}</p><p>Seen {row.verified_observation_count} time(s)</p><p>{new Date(row.first_verified_at).toLocaleString()} → {new Date(row.last_verified_at).toLocaleString()}</p>{row.predecessor_commit?<p>Previous {row.predecessor_commit.slice(0,12)}</p>:null}</article>)}</div></section>
<section className="dataQualityPolicyNote"><strong>No guessed release numbers.</strong><p>A verified SHA can be recorded immediately. A human-readable build number is attached only when AIDP has a known, evidence-backed mapping. Sequence uncertainty remains visible and does not become a false regression or false advance.</p></section></main>}
