// Recovery classification uses durable readback, never creates or retries a message.
export type Build482Evidence={dispatchId:string;providerLinked:boolean;ackId:string|null;readbackId:string|null;expiresAtMs:number};
export function classifyBuild482(row:Build482Evidence,now=Date.now()){
 if(!row.providerLinked)return "HISTORICAL_OR_UNLINKED_PROVIDER_EVIDENCE";
 if(row.readbackId&&!row.ackId)return "HOLD_INCONSISTENT_RECEIVER_CUSTODY";
 if(row.ackId&&row.readbackId)return "PROVIDER_LINKED_SIGNED_TEST_RECEIVER_READBACK_RECORDED";
 if(row.ackId)return "HOLD_SIGNED_TEST_ACK_AWAITING_INDEPENDENT_READBACK";
 if(row.expiresAtMs<=now)return "HOLD_EXPIRED_UNCERTAIN_DISPATCH_NO_RESEND";
 return "HOLD_RESERVED_AWAITING_TEST_ACK";
}
