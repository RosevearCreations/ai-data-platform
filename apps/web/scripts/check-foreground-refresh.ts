import assert from "node:assert/strict";
import {foregroundRefresh} from "../lib/foreground-refresh";

export async function verifyForegroundRefresh(){
  let t=0,calls=0,cleared=false;
  let tick=()=>{};
  const scope=Object.assign(new EventTarget(),{visibilityState:"visible" as DocumentVisibilityState});
  const clock={
    setInterval:(fn:TimerHandler)=>{tick=fn as ()=>void;return 42;},
    clearInterval:(id?:number)=>{cleared=id===42;}
  };
  let finish=()=>{};
  const stop=foregroundRefresh(()=>{calls++; return new Promise<void>(resolve=>{finish=resolve;});},
    100,500,scope,clock,()=>t);
  scope.visibilityState="hidden";t=100;tick();
  assert.equal(calls,0);
  scope.visibilityState="visible";scope.dispatchEvent(new Event("visibilitychange"));
  t=300;tick();
  assert.equal(calls,1);
  finish();await Promise.resolve();
  t=600;tick();
  assert.equal(calls,1);
  scope.dispatchEvent(new Event("keydown"));
  assert.equal(calls,2);
  finish();await Promise.resolve();
  stop();t=800;tick();scope.dispatchEvent(new Event("pointerdown"));
  assert.ok(cleared);
  assert.equal(calls,2);
  console.log("Foreground refresh visibility, idle, resume, overlap and cleanup passed");
}
