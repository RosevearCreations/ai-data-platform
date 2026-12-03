-- Build 476: aggregate synthetic operational receipt custody only.
create table app.master_build476_operational_proofs(
 receipt_id uuid primary key,
 source_app text not null check(source_app in ('ai-data-platform','rosevear-ai-hub','icamp','yw','devilndove','rosiedazzlers')),
 destination_app text not null check(destination_app in ('ai-data-platform','rosevear-ai-hub','icamp','yw','devilndove','rosiedazzlers')),
 tenant_digest text not null check(tenant_digest ~ '^[a-f0-9]{64}$'),
 message_digest text not null check(message_digest ~ '^[a-f0-9]{64}$'),
 correlation_digest text not null check(correlation_digest ~ '^[a-f0-9]{64}$'),
 provider_receipt_digest text not null check(provider_receipt_digest ~ '^[a-f0-9]{64}$'),
 nonce text not null unique check(nonce ~ '^[a-f0-9]{64}$'),
 payload_digest text not null unique check(payload_digest ~ '^[a-f0-9]{64}$'),
 source_pin text not null check(source_pin ~ '^[a-f0-9]{64}$'),
 broker_pin text not null check(broker_pin ~ '^[a-f0-9]{64}$'),
 destination_pin text not null check(destination_pin ~ '^[a-f0-9]{64}$'),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<4096),
 source_signature text not null check(source_signature ~ '^[a-f0-9]{128}$'),
 broker_signature text not null check(broker_signature ~ '^[a-f0-9]{128}$'),
 destination_signature text not null check(destination_signature ~ '^[a-f0-9]{128}$'),
 issued_at timestamptz not null, expires_at timestamptz not null,
 queue_to_delivery_ms integer not null check(queue_to_delivery_ms between 0 and 3600000),
 delivery_to_ack_ms integer not null check(delivery_to_ack_ms between 0 and 3600000),
 received_at timestamptz not null default now(),
 check(source_app<>destination_app),check(source_pin<>broker_pin and source_pin<>destination_pin and broker_pin<>destination_pin),
 check(expires_at>issued_at and expires_at<=issued_at+interval '90 seconds'),
 unique(source_app,destination_app,tenant_digest,message_digest),
 unique(source_app,destination_app,tenant_digest,provider_receipt_digest)
);
create index b476_proofs_recent on app.master_build476_operational_proofs(received_at desc);
alter table app.master_build476_operational_proofs enable row level security;
alter table app.master_build476_operational_proofs force row level security;
create policy b476_protected_read on app.master_build476_operational_proofs for select to ai_data_protected_runtime using(true);
create policy b476_protected_insert on app.master_build476_operational_proofs for insert to ai_data_protected_runtime with check(true);
create policy b476_sysop_read on app.master_build476_operational_proofs for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build476_operational_proofs to ai_data_protected_runtime;
grant select on app.master_build476_operational_proofs to ai_data_runtime;
revoke update,delete on app.master_build476_operational_proofs from ai_data_runtime,ai_data_protected_runtime;
