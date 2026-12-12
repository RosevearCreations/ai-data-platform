import {timingSafeEqual} from "node:crypto";
import {sweepBuild427Protected} from "@/lib/build427-master-health-database";
import {runBuild429ProtectedSweep} from "@/lib/build429-seven-source-health-database";
import {runBuild430ProtectedSweep} from "@/lib/build430-sweep-challenge-database";
import {runBuild431ProtectedSweep} from "@/lib/build431-genuine-signer-expansion-database";
import {runBuild432Closure} from "@/lib/build432-seven-source-closure-database";
import {runBuild453AutonomousIntakeWatch} from "@/lib/build453-autonomous-intake-database";
import {runBuild455ProtectedExceptionSweep} from "@/lib/build455-exception-database";
import {runBuild456ProtectedIntelligenceSweep} from "@/lib/build456-incident-database";
import {runBuild457ProtectedRecurrenceSweep} from "@/lib/build457-recurrence-database";
import {readBuild472Protected} from "@/lib/build472-heartbeat-database";
import {runBuild473NotificationSweep} from "@/lib/build473-notice-database";
import {readBuild474Protected} from "@/lib/build474-operational-ack-database";
import {readBuild475Protected} from "@/lib/build475-restart-database";
import {observeBuild477Identity} from "@/lib/build477-provider-database";
import {runBuild478ScopedTest} from "@/lib/build478-broker-database";
import {runBuild480Readback} from "@/lib/build480-receiver-database";
import {readBuild482Recovery} from "@/lib/build482-recovery-database";
import {threeMasterAdmission} from "@/lib/build511-master-identity";
import {observeBuild483Trust} from "@/lib/build483-receiver-database";
export const runtime="nodejs";export const dynamic="force-dynamic";
function authorized(request:Request){const expected=process.env.CRON_SECRET;const raw=request.headers.get("authorization")??"";if(!expected||!raw.startsWith("Bearer "))return false;const a=Buffer.from(raw.slice(7)),b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b);}
export async function GET(request:Request){if(!process.env.CRON_SECRET)return Response.json({error:"cron_secret_not_configured"},{status:503});if(!authorized(request))return Response.json({error:"not_authorized"},{status:401});try{let intake:{state:string;ownPipelineHolds?:number;site12SourceReceipts?:number};
 try{intake=await runBuild453AutonomousIntakeWatch();}catch{intake={state:"BUILD453_INTAKE_AUDIT_UNAVAILABLE"};}
 let exceptions:{build:number;open?:number;recovered?:number;state?:string};
 try{const x=await runBuild455ProtectedExceptionSweep();exceptions={build:455,open:x.open,recovered:x.recovered};}
 catch{exceptions={build:455,state:"EXCEPTION_HISTORY_WRITE_UNAVAILABLE"};}
 let intelligence:{build:number;uniqueOpenIncidents?:number;state?:string};
 try{const x=await runBuild456ProtectedIntelligenceSweep();intelligence={build:456,uniqueOpenIncidents:x.uniqueOpenIncidents};}
 catch{intelligence={build:456,state:"INCIDENT_INTELLIGENCE_SNAPSHOT_UNAVAILABLE"};}
 let recurrence:{build:number;openForecasts?:number;state?:string};
 try{const x=await runBuild457ProtectedRecurrenceSweep();recurrence={build:457,openForecasts:x.openForecasts};}
 catch{recurrence={build:457,state:"RECURRENCE_FORECAST_UNAVAILABLE"};}
 const legacy=await sweepBuild427Protected();const correlated=await runBuild429ProtectedSweep("CRON");const challenge=await runBuild430ProtectedSweep("CRON");const expansion=await runBuild431ProtectedSweep("CRON");const native=request.headers.get("x-vercel-oidc-token")??undefined;const identity=await observeBuild477Identity(native,"PROTECTED_RUNTIME").catch(()=>null);const build477=identity??{state:"HOLD_PROVIDER_EVIDENCE_UNAVAILABLE"};const build483=await observeBuild483Trust(native,identity?.receiptId??undefined,expansion.sweepId).catch(()=>({state:"HOLD_RECEIVER_TRUST_UNAVAILABLE",grantsCreated:0,operationalAck:false,customerDataIncluded:false}));const closure=await runBuild432Closure("CRON");const build511=threeMasterAdmission({localSigned:expansion.states.some(x=>x.probe.appId==="ai-data-platform"&&x.state==="ACTIVE_V12_SIGNED"),brokerSigned:expansion.states.some(x=>x.probe.appId==="rosevear-comms-hub"&&x.state==="ACTIVE_V12_SIGNED"),hubRelay:closure.probes.some(p=>p.appId==="rosevear-ai-hub"&&p.verified),providerIdentity:identity?.state==="PROVIDER_SELF_IDENTITY_OBSERVED",receiverTrust:build483.state==="SIGNED_PROVIDER_TRUST_PROBE_COMMITTED"});const heartbeat=await readBuild472Protected().catch(()=>null);const build472=heartbeat?{build:472,withinCadence:heartbeat.withinCadence,overdue:heartbeat.overdue,recoveries:heartbeat.recoveries,denominator:7}:{build:472,state:"HEARTBEAT_EVIDENCE_UNAVAILABLE"};console.info("build472_heartbeat",JSON.stringify(build472));const build473=await runBuild473NotificationSweep().catch(()=>({build:473,state:"NOTIFICATION_EVIDENCE_UNAVAILABLE"}));const ack474=await readBuild474Protected().catch(()=>null);const build474=ack474?{build:474,denominator:ack474.denominator,verifiedAckRelationships:ack474.verifiedAckRelationships,withinSla:ack474.withinSla,missing:ack474.missing,requiresAttention:ack474.requiresAttention}:{build:474,state:"ACK_EVIDENCE_UNAVAILABLE"};const restart475=await readBuild475Protected().catch(()=>null);const build475=restart475?{build:475,state:restart475.state,relayAgeSeconds:restart475.relayAgeSeconds,transitionObserved:restart475.transitionObserved,withinCadence:restart475.withinCadence,independentPreLoginWitnessVerified:false}:{build:475,state:"RESTART_EVIDENCE_UNAVAILABLE"};const build478=await runBuild478ScopedTest(native,identity?.receiptId??undefined).catch(()=>({state:"HOLD_BROKER_TEST_UNAVAILABLE"}));const build480=await runBuild480Readback().catch(()=>({state:"HOLD_RECEIVER_READBACK_UNAVAILABLE"}));const build482=await readBuild482Recovery().catch(()=>({state:"HOLD_PROVIDER_LINKED_RECOVERY_UNAVAILABLE"}));return Response.json({ok:true,build:457,build511,build483,build482,build480,build472,build473,build474,build475,build477,build478,build453:intake,build455:exceptions,build456:intelligence,build457:recurrence,legacyBuild427:legacy,build429:{sweepId:correlated.sweepId,verifiedSources:correlated.verifiedSources,classifiedSources:correlated.classifiedSources,heldSources:correlated.heldSources,state:correlated.state},build430:{sweepId:challenge.sweepId,verifiedSources:challenge.verified,challengeVerifiedSources:challenge.challenged,state:challenge.state},build431:{sweepId:expansion.sweepId,verifiedSources:expansion.verifiedSources,classifiedSources:expansion.classifiedSources,heldSources:expansion.heldSources,state:expansion.state},build432:{closureId:closure.closureId,verifiedSources:closure.verifiedSources,state:closure.state}},{headers:{"Cache-Control":"no-store"}});}catch(e){return Response.json({error:e instanceof Error?e.message:"build432_cron_failed"},{status:500});}}
