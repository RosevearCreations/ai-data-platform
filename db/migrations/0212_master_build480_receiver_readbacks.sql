-- Build 480: link exact source provider identity to enrollment and record separate receiver TEST readback.
alter table app.master_build479_enrollment_proofs add column source_provider_identity_receipt_id uuid references app.master_build477_provider_identity_receipts(receipt_id);
create table app.master_build480_receiver_readbacks(
 receipt_id uuid primary key,
 dispatch_id uuid not null unique references app.master_build478_test_dispatches(dispatch_id),
 challenge text not null unique check(challenge ~ '^[a-f0-9]{64}$'),
 proof_digest text not null unique check(proof_digest ~ '^[a-f0-9]{64}$'),
 proof_payload jsonb not null check(jsonb_typeof(proof_payload)='object' and octet_length(proof_payload::text)<4096),
 proof_signature text not null check(proof_signature ~ '^[A-Za-z0-9_-]{86}$'),
 expires_at timestamptz not null,
 recorded_at timestamptz not null default now()
);
alter table app.master_build480_receiver_readbacks enable row level security;
alter table app.master_build480_receiver_readbacks force row level security;
create policy b480_protected_select on app.master_build480_receiver_readbacks for select to ai_data_protected_runtime using(true);
create policy b480_protected_insert on app.master_build480_receiver_readbacks for insert to ai_data_protected_runtime with check(true);
create policy b480_sysop_select on app.master_build480_receiver_readbacks for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build480_receiver_readbacks to ai_data_protected_runtime;
grant select on app.master_build480_receiver_readbacks to ai_data_runtime;
revoke update,delete on app.master_build480_receiver_readbacks from ai_data_runtime,ai_data_protected_runtime;
