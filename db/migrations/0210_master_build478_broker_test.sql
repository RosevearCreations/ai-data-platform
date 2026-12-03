-- Build 478: single explicitly authorized TEST dispatch per grant; no business writes.
create table app.master_build478_test_dispatches(
 dispatch_id uuid primary key, grant_id uuid not null unique,
 event_id text not null unique, trace_id uuid not null,
 envelope_sha256 text not null check(envelope_sha256 ~ '^[a-f0-9]{64}$'),
 provider_identity_receipt_id uuid not null references app.master_build477_provider_identity_receipts(receipt_id),
 source_pin text not null check(source_pin ~ '^[a-f0-9]{64}$'), receiver_pin text not null check(receiver_pin ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz not null, recorded_at timestamptz not null default now(),
 check(source_pin<>receiver_pin)
);
create table app.master_build478_test_acks(
 dispatch_id uuid primary key references app.master_build478_test_dispatches(dispatch_id),
 broker_receipt_id uuid not null unique, ack_digest text not null unique check(ack_digest ~ '^[a-f0-9]{64}$'),
 receipt_digest text not null check(receipt_digest ~ '^[a-f0-9]{64}$'),
 ack_signature text not null check(ack_signature ~ '^[A-Za-z0-9_-]{86}$'),
 ack_payload jsonb not null check(jsonb_typeof(ack_payload)='object' and octet_length(ack_payload::text)<4096),
 recorded_at timestamptz not null default now()
);
alter table app.master_build478_test_dispatches enable row level security;
alter table app.master_build478_test_dispatches force row level security;
alter table app.master_build478_test_acks enable row level security;
alter table app.master_build478_test_acks force row level security;
create policy b478_dispatch_protected_select on app.master_build478_test_dispatches for select to ai_data_protected_runtime using(true);
create policy b478_dispatch_protected_insert on app.master_build478_test_dispatches for insert to ai_data_protected_runtime with check(true);
create policy b478_ack_protected_select on app.master_build478_test_acks for select to ai_data_protected_runtime using(true);
create policy b478_ack_protected_insert on app.master_build478_test_acks for insert to ai_data_protected_runtime with check(true);
create policy b478_dispatch_sysop_select on app.master_build478_test_dispatches for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
create policy b478_ack_sysop_select on app.master_build478_test_acks for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build478_test_dispatches,app.master_build478_test_acks to ai_data_protected_runtime;
grant select on app.master_build478_test_dispatches,app.master_build478_test_acks to ai_data_runtime;
revoke update,delete on app.master_build478_test_dispatches,app.master_build478_test_acks from ai_data_runtime,ai_data_protected_runtime;
