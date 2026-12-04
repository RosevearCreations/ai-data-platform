-- Build 479: immutable broker-signed scoped enrollment preflight evidence.
create table app.master_build479_enrollment_proofs(
 receipt_id uuid primary key,
 grant_id uuid not null,
 challenge text not null unique check(challenge ~ '^[a-f0-9]{64}$'),
 scope_digest text not null check(scope_digest ~ '^[a-f0-9]{64}$'),
 source_revision text not null check(source_revision ~ '^[a-f0-9]{40}$'),
 broker_revision text not null check(broker_revision ~ '^[a-f0-9]{40}$'),
 proof_digest text not null unique check(proof_digest ~ '^[a-f0-9]{64}$'),
 provider_receipt_digest text not null check(provider_receipt_digest ~ '^[a-f0-9]{64}$'),
 enrollment_receipt_digest text not null check(enrollment_receipt_digest ~ '^[a-f0-9]{64}$'),
 proof_payload jsonb not null check(jsonb_typeof(proof_payload)='object' and octet_length(proof_payload::text)<4096),
 proof_signature text not null check(proof_signature ~ '^[A-Za-z0-9_-]{86}$'),
 expires_at timestamptz not null,
 recorded_at timestamptz not null default now()
);
alter table app.master_build479_enrollment_proofs enable row level security;
alter table app.master_build479_enrollment_proofs force row level security;
create policy b479_protected_select on app.master_build479_enrollment_proofs for select to ai_data_protected_runtime using(true);
create policy b479_protected_insert on app.master_build479_enrollment_proofs for insert to ai_data_protected_runtime with check(true);
create policy b479_sysop_select on app.master_build479_enrollment_proofs for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build479_enrollment_proofs to ai_data_protected_runtime;
grant select on app.master_build479_enrollment_proofs to ai_data_runtime;
revoke update,delete on app.master_build479_enrollment_proofs from ai_data_runtime,ai_data_protected_runtime;
alter table app.master_build478_test_dispatches add column enrollment_proof_id uuid unique references app.master_build479_enrollment_proofs(receipt_id);
