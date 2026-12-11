import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {listWorkspacesForUser} from "@/lib/database";
import {listBuild503HeldSchedule} from "@/lib/build503-scheduling-database";
import {forecastHeldSchedule} from "@/lib/build503-scheduling-forecast";
export const dynamic="force-dynamic";
export default async function SchedulingForecastPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)redirect("/sign-in?callbackUrl=%2Fscheduling-forecast");
 const params=await searchParams;
 const days=params.days==="7"?7:params.days==="30"?30:14;
 const growth=params.growth==="25"?25:params.growth==="50"?50:0;
 const from=new Date();from.setUTCHours(0,0,0,0);
 const to=new Date(from.getTime()+days*86400000);
 const [schedule,workspaces]=await Promise.all([listBuild503HeldSchedule(session.user.id,from,to),listWorkspacesForUser(session.user.id)]);
 const visible=schedule.items.filter(row=>workspaces.some(w=>w.id===row.workspaceId));
 const m=forecastHeldSchedule(visible,from,days,growth,schedule.truncated);
 const hours=(n:number)=>(n/60).toFixed(1);
 return <main className="shell reviewShell opsCommandScreen opsCommandScreen--management"><section className="hero"><p className="eyebrow">Build 503</p><h1>Predictive Business Operations and Scheduling</h1><p>Forecast demand from the latest locally recorded held schedule snapshots, not live peer calendars. Calendar days use UTC; durations are clipped to the selected window. Growth is a hypothetical workload multiplier, not a prediction of new bookings.</p><Link href="/shared-scheduling">Shared Scheduling</Link></section>
 <section className="reviewQueue"><form method="get" action="/scheduling-forecast"><label>Horizon <select name="days" defaultValue={days}>{[7,14,30].map(n=><option key={n} value={n}>{n} days</option>)}</select></label><label>Demand growth <select name="growth" defaultValue={growth}>{[0,25,50].map(n=><option key={n} value={n}>{n}%</option>)}</select></label><button type="submit" className="secondaryButton">Calculate forecast</button></form><p>{m.from.slice(0,10)} to {m.to.slice(0,10)} (exclusive). {m.truncated?"Partial view: 500-record cap reached.":"At most 500 scoped local records."} Invalid durations excluded: {m.excluded}.</p><p>Staff/equipment overlaps compare matching source-owned identifiers only within the same workspace, tenant, source and destination. Unmapped resources and missing end times cannot establish availability. No schedule is changed.</p></section>
 <section className="reviewQueue"><h2>Upcoming workload by authorized scope</h2>{m.rows.length?m.rows.map(r=><article className="reviewBatchSummary" key={r.key}><h3>{workspaces.find(w=>w.id===r.workspaceId)?.name??"Authorized workspace"} · {r.source} → {r.destination}</h3><p>Tenant: {r.tenantKey} · Held records: {r.records} · Known-duration workload: {hours(r.knownMinutes)} h · Growth scenario: {hours(r.scenarioMinutes)} h</p><p>Unknown durations: {r.unknownDuration} · Possible resource conflict pairs: {r.conflictPairs} · Busiest known-duration day: {r.busiestDay?.date??"Unknown"}</p><details><summary>Daily workload</summary>{r.buckets.map(b=><p key={b.date}>{b.date}: {b.starts} starts, {hours(b.knownMinutes)} known h, {hours(b.scenarioMinutes)} scenario h, {b.unknownDuration} unknown durations</p>)}</details></article>):<p>No eligible local held schedule records in this window. Actual demand remains unknown.</p>}</section></main>;
}
