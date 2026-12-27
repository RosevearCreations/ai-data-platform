"use client";
import {useActionState} from "react";
import {search} from "./action";

export function Results(){
  const [result,submit,pending]=useActionState(search,null);
  return <>
    <form action={submit}>
      <label>Search terms <input name="q" maxLength={100} required /></label>
      <button disabled={pending}>Search documents</button>
    </form>
    <p role="status">{pending?"Searching…":result && (result.count+" matches. "+result.message)}</p>
    {!pending && result?.hits.map(h=><article className="b449-card" key={JSON.stringify([h.source,h.workspace,h.tenant,h.environment,h.receipt])}>
      <h2>{h.kind} · {h.ref} · v{h.version}</h2>
      <p>{h.source} · {h.workspace} · {h.tenant} · {h.environment}</p>
      <p>{h.state} · {h.observed}</p>
      <p>Event {h.event} · receipt {h.receipt}</p>
    </article>)}
  </>;
}
