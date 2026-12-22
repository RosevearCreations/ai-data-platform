"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";

export function DueRunner({due,run}:{due:number;run:()=>Promise<void>}){
  const router=useRouter();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    let timer:ReturnType<typeof setTimeout>;
    async function tick(){
      try {
        await run();
        if(active){setFailed(false);router.refresh();}
      } catch { if(active) setFailed(true); }
      if(active) timer=setTimeout(tick,60000);
    }
    timer=setTimeout(tick,Math.max(1000,due-Date.now()));
    return ()=>{active=false;clearTimeout(timer);};
  },[due,run,router]);
  return failed?<p role="alert">Review unavailable. Retrying in one minute.</p>:null;
}
