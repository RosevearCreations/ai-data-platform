-- Build 483: real cross-provider trust-probe receipt; no authorization or business effect.
create table app.master_build483_receiver_trust_receipts(
 receipt_id uuid primary key,
 exchange_receipt_id uuid not null unique references app.master_build481_provider_exchange_receipts(receipt_id),
 receiver_receipt_id uuid not null unique,
 challenge text not null unique check(challenge ~ '^[a-f0-9]{64}$'),
 proof_digest text not null unique check(proof_digest ~ '^[a-f0-9]{64}$'),
 proof_payload jsonb not null check(jsonb_typeof(proof_payload)='object' and octet_length(proof_payload::text)<4096),
 proof_signature text not null check(proof_signature ~ '^[A-Za-z0-9_-]{86}$'),
 expires_at timestamptz not null, recorded_at timestamptz not null default now()
);
alter table app.master_build483_receiver_trust_receipts enable row level security;
alter table app.master_build483_receiver_trust_receipts force row level security;
create policy b483_protected_select on app.master_build483_receiver_trust_receipts for select to ai_data_protected_runtime using(true);
create policy b483_protected_insert on app.master_build483_receiver_trust_receipts for insert to ai_data_protected_runtime with check(true);
create policy b483_sysop_select on app.master_build483_receiver_trust_receipts for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build483_receiver_trust_receipts to ai_data_protected_runtime;
grant select on app.master_build483_receiver_trust_receipts to ai_data_runtime;
revoke update,delete on app.master_build483_receiver_trust_receipts from ai_data_runtime,ai_data_protected_runtime;
