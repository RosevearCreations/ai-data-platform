import assert from "node:assert/strict";
import {forecastHeldSchedule} from "../lib/build503-scheduling-forecast";
const start=new Date("2026-12-11T00:00:00Z");
const row={scheduleId:"a",workspaceId:"w",canonicalTenantKey:"t",sourceApplicationId:"icamp",destinationApplicationId:"rosevear-comms-hub",sourceRecordId:"r1",status:"confirmed",startAt:new Date("2026-12-11T23:00:00Z"),endAt:new Date("2026-12-12T01:00:00Z"),staffRecordIds:["staff1"],equipmentRecordIds:[]};
const m=forecastHeldSchedule([row,{...row,scheduleId:"b",sourceRecordId:"r2",startAt:new Date("2026-12-12T00:00:00Z"),endAt:new Date("2026-12-12T02:00:00Z")},{...row,scheduleId:"c",sourceRecordId:"r3",endAt:null},{...row,workspaceId:"other"},{...row,status:"cancelled"}],start,7,25);
assert.equal(m.rows.length,2);assert.equal(m.rows[0]?.knownMinutes,240);assert.equal(m.rows[0]?.scenarioMinutes,300);assert.equal(m.rows[0]?.conflictPairs,1);assert.equal(m.rows[0]?.unknownDuration,1);assert.equal(m.rows[0]?.buckets[1]?.knownMinutes,180);assert.equal(m.automaticScheduleMutation,false);assert.equal(m.peerAvailabilityKnown,false);
assert.equal(forecastHeldSchedule([],start,14,0,true).truncated,true);
assert.throws(()=>forecastHeldSchedule([],start,365,0));
console.log("Build 503 bounded scheduling forecast and resource collision checks: PASS");
