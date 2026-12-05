-- Build 481: genuine audience-specific provider credential issuance evidence only.
create table app.master_build481_provider_exchange_receipts(
 receipt_id uuid primary key,
 native_identity_receipt_id uuid not null references app.master_build477_provider_identity_receipts(receipt_id),
 native_digest text not null check(native_digest ~ '^[a-f0-9]{64}$'),
 exchange_digest text not null unique check(exchange_digest ~ '^[a-f0-9]{64}$'),
 key_digest text not null check(key_digest ~ '^[a-f0-9]{64}$'),
 jti_digest text not null unique check(jti_digest ~ '^[a-f0-9]{64}$'),
 source_revision text not null check(source_revision ~ '^[a-f0-9]{40}$'),
 issuer text not null check(issuer='https://oidc.vercel.com/johns-projects-8f256ece'),
 audience text not null check(audience='https://rosevear-comms-hub.devilndovelive.workers.dev/internal/rosevear/master/broker/test-enrollment/v1'),
 issued_at timestamptz not null, expires_at timestamptz not null, recorded_at timestamptz not null default now(),
 check(native_digest<>exchange_digest),check(expires_at>issued_at and expires_at<=issued_at+interval '1 hour')
);
alter table app.master_build481_provider_exchange_receipts enable row level security;
alter table app.master_build481_provider_exchange_receipts force row level security;
create policy b481_protected_select on app.master_build481_provider_exchange_receipts for select to ai_data_protected_runtime using(true);
create policy b481_protected_insert on app.master_build481_provider_exchange_receipts for insert to ai_data_protected_runtime with check(true);
create policy b481_sysop_select on app.master_build481_provider_exchange_receipts for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build481_provider_exchange_receipts to ai_data_protected_runtime;
grant select on app.master_build481_provider_exchange_receipts to ai_data_runtime;
revoke update,delete on app.master_build481_provider_exchange_receipts from ai_data_runtime,ai_data_protected_runtime;
