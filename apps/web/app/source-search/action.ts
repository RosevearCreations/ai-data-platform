"use server";
import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {readBuild518Owner} from "@/lib/build518-rosie-bookings-database";
import {readBuild519Owner} from "@/lib/build519-stock-reconciliation-database";
import {readBuild520Owner} from "@/lib/build520-currency-ledger-database";
import {searchDocuments} from "@/lib/build524-search";

export async function search(_:unknown,form:FormData){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) throw Error("Sign in required");
  const query=String(form.get("q")??"");
  const empty={hits:[],count:0};
  try { searchDocuments([],query); }
  catch { return {...empty,message:"Enter up to eight words or IDs using letters, digits, periods, underscores, colons or hyphens."}; }
  const id=session.user.id;
  const [book,stock,ledger]=await Promise.all([readBuild518Owner(id),readBuild519Owner(id),readBuild520Owner(id)]);
  const partial=[book,stock,ledger].some(d=>d.excluded || d.windowTruncated || d.exceptions);
  return {...searchDocuments([
    ...book.rows.map(r=>({...r,source:"rosiedazzlers",kind:"booking",ref:r.summary.bookingId})),
    ...stock.rows.map(r=>({...r,kind:"stock",ref:r.summary.stockRef})),
    ...ledger.rows.map(r=>({...r,kind:"ledger",ref:r.summary.entryRef}))
  ],query),message:partial?"Some receipts were excluded or exceeded the search window. Check reconciliation.":""};
}
