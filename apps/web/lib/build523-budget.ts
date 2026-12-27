export function dailyLimit(value:string|undefined){
  if(value===undefined) return 100;
  return /^(0|[1-9][0-9]{0,4})$/.test(value)?Number(value):0;
}

export async function budgetedRequest(
  reserve:()=>Promise<string|null>,
  send:()=>Promise<Response>,
  finish:(id:string,state:"transport_ok"|"fallback")=>Promise<void>
){
  const id=await reserve().catch(()=>null);
  if(!id) throw Error("AI unavailable or daily request budget reached");
  let response:Response|undefined;
  try { response=await send(); } catch { /* use the caller's deterministic fallback */ }
  try { await finish(id,response?.ok?"transport_ok":"fallback"); }
  catch {
    await response?.body?.cancel().catch(()=>undefined);
    throw Error("AI audit unavailable");
  }
  if(response && !response.ok) await response.body?.cancel().catch(()=>undefined);
  if(!response?.ok) throw Error("AI provider unavailable");
  return response;
}
