import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {readBuild520Owner} from "@/lib/build520-currency-ledger-database";
import {outlook} from "@/lib/build521-cash-outlook";
import "../owner-field-enrollment/build449.css";

export const dynamic="force-dynamic";
export default async function Page(){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/sign-in?callbackUrl=%2Fcash-outlook");
  const data=await readBuild520Owner(session.user.id);
  const groups=outlook(data);
  return <main className="shell b449-wrapper">
    <p className="eyebrow">Build 521 · Cash flow</p>
    <h1 className="b449-heading">30-day settlement budget</h1>
    <p>Based on ledger receipts observed in the last 30 days. Older obligations may be missing. The estimate treats overdue bills as due now, excludes late customer payments and pays bills before same-day receipts. Actual bank balances are unknown.</p>
    {!groups.length && <p>No forecast available. Check the ledger for missing records, exceptions or incomplete coverage.</p>}
    {groups.map(g=>{
      const money=(v:number)=>new Intl.NumberFormat("en-CA",{style:"currency",currency:g.currency}).format(v/100);
      return <article className="b449-card" key={g.key}>
        <h2>{g.source} · {g.workspace} · {g.tenant} · {g.environment} · {g.currency}</h2>
        <p>Net settled in observed records {money(g.netMinor)}</p>
        <p>Overdue receivables {money(g.overdueIn)} · overdue bills {money(g.overdueOut)}</p>
        <p>Upcoming receipts {money(g.incoming)} · upcoming bills {money(g.outgoing)}</p>
        <p>Estimated cash change {money(g.projectedChange)} · starting reserve needed {money(g.reserve)}</p>
        <p>{g.later} entries due beyond this forecast.</p>
        <table><caption>Expected changes by due date (UTC)</caption>
          <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Cumulative change</th></tr></thead>
          <tbody>{g.timeline.map(x=><tr key={x.date}><th scope="row">{x.date}</th><td>{money(x.incoming)}</td><td>{money(x.outgoing)}</td><td>{money(x.cumulative)}</td></tr>)}</tbody>
        </table>
      </article>;
    })}
    <Link href="/currency-ledger">Review ledger entries</Link>
  </main>;
}
