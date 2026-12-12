export type RuntimeIdentity={receipt_id:string;token_digest:string;source_commit:string;phase:string;issuer:string;subject_digest:string;project_id:string;issued_at:Date;expires_at:Date;key_digest:string};
export type IdentityProof={tokenDigest:string;issuer:string;subjectDigest:string;providerProjectId:string;issuedAt:string;expiresAt:string;keyDigest:string};
export function matchingRuntimeIdentity(row:RuntimeIdentity|undefined,p:IdentityProof,commit:string,phase:string,now=Date.now()){
 return !!row&&phase==="PROTECTED_RUNTIME"&&row.phase===phase&&row.source_commit===commit&&/^[a-f0-9]{40}$/.test(commit)&&row.token_digest===p.tokenDigest&&row.issuer===p.issuer&&row.subject_digest===p.subjectDigest&&row.project_id===p.providerProjectId&&row.key_digest===p.keyDigest&&row.issued_at.getTime()===Date.parse(p.issuedAt)&&row.expires_at.getTime()===Date.parse(p.expiresAt)&&row.issued_at.getTime()<=now&&row.expires_at.getTime()>now;
}
export function threeMasterAdmission(input:{localSigned:boolean;brokerSigned:boolean;hubRelay:boolean;providerIdentity:boolean;receiverTrust:boolean}){
 const all=input.localSigned&&input.brokerSigned&&input.hubRelay&&input.providerIdentity&&input.receiverTrust;
 return {...input,state:all?"THREE_MASTER_IDENTITY_AND_BROKER_TRUST_OBSERVED":"PARTIAL_OR_UNVERIFIED_MASTER_TRUST",allThreeSourceIdentitiesObserved:input.localSigned&&input.brokerSigned&&input.hubRelay,operationalAck:false,independentThreeWayExchangeVerified:false};
}
