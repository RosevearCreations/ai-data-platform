import {headers} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {Results} from "./results";
import "../owner-field-enrollment/build449.css";
import "../source-search/owner-tools.css";

export default async function Page(){
  if(!await auth.api.getSession({headers:await headers()})) redirect("/sign-in?callbackUrl=%2Fsource-search");
  return <main className="shell b449-wrapper owner-tools">
    <h1>Search source documents</h1>
    <p>Owners can search booking, stock and ledger summaries from the last 30 days.
    Combine exact terms such as icamp ledger or enter a reference ID. Results show up to 25 recent matches.
    Receipts reflect source reports and require independent confirmation.</p>
    <Results/>
    <Link href="/currency-ledger">Return to ledger</Link>
  </main>;
}
