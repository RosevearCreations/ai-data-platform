"use client";
import {useEffect,useState} from "react";
import {foregroundRefresh} from "@/lib/foreground-refresh";
import {useRouter} from "next/navigation";
export function OriginalEvidenceAutoRefresh(){
 const router=useRouter();
 const [lastChecked,setLastChecked]=useState<string|null>(null);
 useEffect(()=>{
  return foregroundRefresh(()=>{
    router.refresh();
    setLastChecked(new Date().toLocaleTimeString());
  },60000,10*60000);
 },[router]);
 return <p className="b449-muted" aria-live="polite">System evidence refreshes automatically every minute while visible. After 10 minutes of inactivity, click, scroll or press a key to resume.{lastChecked?" Last refresh requested "+lastChecked+"." : ""} No form or JSON entry is required.</p>;
}
