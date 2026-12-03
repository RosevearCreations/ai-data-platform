import {BUILD_405_COMMUNICATION_RELATIONSHIPS} from "./master-assurance-renewal-security-comms-recertification";
import {BUILD_417_ACK_SLA_SECONDS,BUILD_417_QUEUE_TO_DELIVERY_SLA_SECONDS,validateBuild417DeliveryReceipt,deliveryLatency417,type Build417DeliveryReceipt} from "./master-communications-delivery-sla";
export const BUILD474_PER_RELATIONSHIP_LIMIT=16;
type State="NO_RECEIPT"|"INVALID_RECEIPT"|"EXPIRED_RECEIPT"|"ACK_VERIFIED"|"SLA_BREACH"|"DELIVERY_HOLD"|"DELIVERY_FAILED"|"DEAD_LETTER";
export function evaluateBuild474(receipts:readonly Build417DeliveryReceipt[],nowIso:string){
 const now=Date.parse(nowIso);
 if(!Number.isFinite(now))throw new Error("build474_invalid_clock");
 const rows=BUILD_405_COMMUNICATION_RELATIONSHIPS.map(([left,right])=>{
  const candidates=receipts.filter(r=>(r.leftAppId===left&&r.rightAppId===right)||(r.leftAppId===right&&r.rightAppId===left))
   .sort((a,b)=>Date.parse(b.observedAt)-Date.parse(a.observedAt)||a.receiptId.localeCompare(b.receiptId));
  const latest=candidates[0];
  let state:State="NO_RECEIPT",verifiedAck=false,ackLatencySeconds:number|null=null,queueToDeliverySeconds:number|null=null;
  if(latest){
   const observed=Date.parse(latest.observedAt),expires=Date.parse(latest.expiresAt),queued=Date.parse(latest.queuedAt);
   const dates=[observed,expires,queued,...(latest.deliveredAt?[Date.parse(latest.deliveredAt)]:[]),...(latest.acknowledgedAt?[Date.parse(latest.acknowledgedAt)]:[])];
   const chronology=dates.every(Number.isFinite)&&observed<=now&&queued<=observed&&expires>observed&&
    (!latest.deliveredAt||Date.parse(latest.deliveredAt)<=observed)&&(!latest.acknowledgedAt||Date.parse(latest.acknowledgedAt)<=observed);
   const ambiguous=candidates.some(r=>r.receiptId!==latest.receiptId&&Date.parse(r.observedAt)===observed);
   // Validate all original admission conditions even for historical receipts. Expiry is classified separately.
   const structural=chronology&&!ambiguous&&validateBuild417DeliveryReceipt(latest,new Date(observed).toISOString());
   if(!structural)state="INVALID_RECEIPT";
   else if(expires<=now)state="EXPIRED_RECEIPT";
   else if(latest.deliveryState==="ACKNOWLEDGED"){
    const latency=deliveryLatency417(latest);ackLatencySeconds=latency.ackLatencySeconds;queueToDeliverySeconds=latency.queueToDeliverySeconds;
    verifiedAck=ackLatencySeconds!==null&&queueToDeliverySeconds!==null;
    state=!verifiedAck?"INVALID_RECEIPT":ackLatencySeconds!>BUILD_417_ACK_SLA_SECONDS||queueToDeliverySeconds!>BUILD_417_QUEUE_TO_DELIVERY_SLA_SECONDS?"SLA_BREACH":"ACK_VERIFIED";
   }else if(latest.deliveryState==="DEAD_LETTER")state="DEAD_LETTER";
   else if(latest.deliveryState==="FAILED")state="DELIVERY_FAILED";
   else state="DELIVERY_HOLD";
  }
  return {relationship:[left,right].join(" ↔ "),state,verifiedAck,receiptId:latest?.receiptId??null,observedAt:latest?.observedAt??null,expiresAt:latest?.expiresAt??null,ackLatencySeconds,queueToDeliverySeconds,observationsExamined:candidates.length};
 });
 return {build:474,checkedAt:nowIso,denominator:rows.length,verifiedAckRelationships:rows.filter(r=>r.verifiedAck).length,withinSla:rows.filter(r=>r.state==="ACK_VERIFIED").length,missing:rows.filter(r=>r.state==="NO_RECEIPT").length,invalidOrExpired:rows.filter(r=>r.state==="INVALID_RECEIPT"||r.state==="EXPIRED_RECEIPT").length,requiresAttention:rows.filter(r=>r.state!=="ACK_VERIFIED").length,rows,monitorOnly:true as const,automaticReplayAuthorized:false as const};
}
