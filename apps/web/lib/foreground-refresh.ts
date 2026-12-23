// Only for read-only screen updates. Job execution and cancellation run independently.
export function foregroundRefresh(
  refresh:()=>Promise<void>|void, interval:number, idleLimit=Infinity,
  scope:Pick<Document,"visibilityState"|"addEventListener"|"removeEventListener">=document,
  clock:Pick<Window,"setInterval"|"clearInterval">=window,
  now:()=>number=Date.now
){
  let activity=now(), last=activity, pending=false, disposed=false;
  const tick=async()=>{
    const time=now();
    if(disposed || pending || scope.visibilityState!=="visible" ||
       time-activity>=idleLimit || time-last<interval) return;
    pending=true;
    last=time;
    try { await refresh(); }
    catch { /* Leave the last view intact and retry on the next eligible tick. */ }
    finally { pending=false; }
  };
  const resume=()=>{
    if(scope.visibilityState!=="visible") return;
    activity=now();
    void tick();
  };
  const events=Number.isFinite(idleLimit)
    ? ["visibilitychange","keydown","pointerdown","scroll"] : ["visibilitychange"];
  events.forEach(name=>scope.addEventListener(name,resume,true));
  const timer=clock.setInterval(()=>void tick(),interval);
  return ()=>{
    disposed=true;
    clock.clearInterval(timer);
    events.forEach(name=>scope.removeEventListener(name,resume,true));
  };
}
