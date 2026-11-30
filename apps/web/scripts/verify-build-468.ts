import assert from "node:assert/strict";
import {inspectBuild468,type Build468Event} from "../lib/build468-rosie-booking-parity";
const now=new Date("2026-11-30T15:00:00.000Z");
const at=(n:number)=>new Date(now.getTime()-n*60000).toISOString();
function e(eventType:Build468Event["eventType"],eventId:string,
 bookingPath:Build468Event["bookingPath"],bookingId:string|null,
 patch:Partial<Build468Event>={}):Build468Event{
 return {sourceApplicationId:"rosiedazzlers",tenantId:"tenant-ro",companyId:"rosie-shop",
  serviceDate:"2026-12-03",slotId:"2026-12-03-PM",vehicleClass:"suv",
  serviceCode:"interior",eventId,receiptId:"receipt-"+eventId,eventType,
  sourceVersion:1,occurredAt:at(20),observedAt:at(19),
  bookingPath,bookingId,priceCents:22000,durationMinutes:210,
  depositCents:5000,purpose:"OPERATIONS_SUMMARY",
  evidenceRef:"proof-"+eventId,...patch};
}
const quoteSmart=e("rosie.booking.quote.presented","q-smart","SMART",null);
const quoteManual=e("rosie.booking.quote.presented","q-manual","MANUAL",null);
const win=e("rosie.booking.confirmed","confirm-smart","SMART","booking-smart",
 {sourceVersion:2,occurredAt:at(17),observedAt:at(16)});
const lose=e("rosie.booking.slot.rejected","reject-manual","MANUAL","booking-manual",
 {sourceVersion:2,occurredAt:at(17),observedAt:at(16)});
const deposit=e("rosie.booking.deposit.recorded","deposit-smart","SMART","booking-smart",
 {sourceVersion:3,occurredAt:at(15),observedAt:at(14)});
const complete=[quoteSmart,quoteManual,win,lose,deposit];
const noInput=inspectBuild468([],now);
assert.equal(noInput.observationStatus,"NO_AUTHENTICATED_ROSIE_BOOKING_SOURCE_EVENTS");
assert.equal(noInput.caseCount,0);
assert.equal(noInput.independentlyAccepted,0);
const good=inspectBuild468(complete,now);
assert.equal(good.caseCount,1);
assert.equal(good.sourceReportedMatchingCases,1);
assert.equal(good.sourceReportedOneWinnerCases,1);
assert.equal(good.sourceReportedDoubleBookingRisks,0);
assert.equal(good.cases[0].issues.length,0);
assert.equal(good.cases[0].observationStatus,"SOURCE_REPORTED_PARITY_AND_ONE_WINNER");
assert.equal(good.cases[0].independentLastSlotLockVerified,false);
assert.equal(good.cases[0].providerDepositSettlementVerified,false);
assert.equal(good.externalBookingMutation,false);
assert.equal(good.masterFinancialPosting,false);
const mismatch=inspectBuild468([
 quoteSmart,{...quoteManual,priceCents:23000},win,lose,deposit],now);
assert.ok(mismatch.cases[0].issues.includes("PRICE_DURATION_OR_DEPOSIT_PATH_MISMATCH"));
assert.equal(mismatch.observationStatus,"HOLD_SOURCE_GAPS_OR_CAPACITY_RISK");
const doubleBooked=inspectBuild468([
 quoteSmart,quoteManual,win,
 {...lose,eventType:"rosie.booking.confirmed"},deposit,
 e("rosie.booking.deposit.recorded","deposit-manual","MANUAL","booking-manual")],now);
assert.equal(doubleBooked.sourceReportedDoubleBookingRisks,1);
assert.ok(doubleBooked.cases[0].issues.includes("MULTIPLE_SOURCE_CONFIRMED_BOOKINGS_SAME_SLOT"));
assert.equal(doubleBooked.sourceReportedOneWinnerCases,0);
const incomplete=inspectBuild468([quoteSmart,quoteManual,win,deposit],now);
assert.ok(incomplete.cases[0].issues.includes("NO_CONTESTED_LOSER_OBSERVED"));
const missingDeposit=inspectBuild468([quoteSmart,quoteManual,win,lose],now);
assert.ok(missingDeposit.cases[0].issues.includes("CONFIRMED_BOOKING_DEPOSIT_NOT_OBSERVED"));
const repeat=inspectBuild468([...complete,quoteSmart],now);
assert.equal(repeat.duplicateEventsSuppressed,1);
const altered=inspectBuild468([...complete,{...quoteSmart,priceCents:9999}],now);
assert.equal(altered.conflictingEventIds,1);
assert.equal(altered.observationStatus,"HOLD_SOURCE_GAPS_OR_CAPACITY_RISK");
const replay=inspectBuild468([
 ...complete,{...quoteSmart,eventId:"smart-old",receiptId:"old-receipt",
  sourceVersion:0,observedAt:at(1)}],now);
assert.equal(replay.excludedEvents,1);
const lateOlder=inspectBuild468([
 {...quoteSmart,sourceVersion:3},quoteManual,win,lose,deposit,
 {...quoteSmart,eventId:"smart-older",receiptId:"older-receipt",
  sourceVersion:1,priceCents:19900,observedAt:at(1)}],now);
assert.equal(lateOlder.cases[0].smartQuote?.priceCents,22000);
assert.equal(lateOlder.cases[0].olderRevisionsIgnored,1);
const isolated=inspectBuild468([
 ...complete,...complete.map(x=>({...x,tenantId:"other-tenant"}))],now);
assert.equal(isolated.caseCount,2);
assert.equal(isolated.sourceReportedDoubleBookingRisks,0);
const stale=inspectBuild468(complete.map(x=>({...x,observedAt:at(125)})),now);
assert.ok(stale.cases[0].issues.includes("SOURCE_RECEIPTS_STALE"));
const malformed=inspectBuild468([...complete,{...quoteSmart,eventId:"q-negative",
 receiptId:"receipt-negative",priceCents:-1}],now);
assert.equal(malformed.excludedEvents,1);
const missingProof=inspectBuild468([
 quoteSmart,quoteManual,{...win,evidenceRef:null},lose,deposit],now);
assert.ok(missingProof.cases[0].issues.includes("BOOKING_OUTCOME_WITHOUT_SOURCE_REFERENCE"));
console.log("Build 468: synthetic parity, capacity conflict, deposit, replay, stale, tenant-isolation and source-authority checks PASS");
