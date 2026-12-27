import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {ledgerSchedule} from "@/lib/build525-schedule";
import {DueRunner} from "./runner";
import "../owner-field-enrollment/build449.css";
import "../source-search/owner-tools.css";

async function actor(){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/sign-in?callbackUrl=%2Fledger-review");
  return session.user.id;
}
async function update(form:FormData){
  "use server";
  const action=form.get("action");
  if(action!=="start" && action!=="resume" && action!=="pause") throw Error("Invalid action");
  await ledgerSchedule(await actor(),action);
  redirect("/ledger-review");
}
async function run(){
  "use server";
  await ledgerSchedule(await actor(),"run");
}
export default async function Page(){
  const job=await ledgerSchedule(await actor(),"read");
  return <main className="shell b449-wrapper owner-tools">
    <h1>Daily ledger review</h1>
    <p>Checks recent ledger summaries while this page is open. Overdue work runs on return.
    Review means missing, incomplete or disputed records. Clear covers only the records checked.</p>
    {job && <section aria-live="polite">
      <h2>{job.outcome}</h2>
      <p>Last attempt {job.last_run?.toISOString()??"never"} · entries checked {job.checked??"unknown"}</p>
      {job.outcome==="paused"?<p>{job.attempts===3?"Three attempts failed. Check database access before resuming.":"Paused by owner. Resume to run a fresh review."}</p>:
        <><p>Next check {job.due_at.toISOString()}</p><DueRunner due={job.due_at.getTime()} run={run}/></>}
    </section>}
    <form action={update}>
      <button name="action" value={!job?"start":job.outcome==="paused"?"resume":"pause"}>{!job?"Schedule daily review":job.outcome==="paused"?"Resume":"Pause daily review"}</button>
    </form>
    <Link href="/currency-ledger">View ledger</Link>
  </main>;
}
