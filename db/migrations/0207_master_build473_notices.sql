-- Build 473: immutable, aggregate-only Master notification and local acknowledgement evidence.
create table app.master_build473_notices(
 notice_id uuid primary key,
 app_id text not null check(app_id in ('ai-data-platform','rosevear-ai-hub','rosevear-comms-hub','icamp','yw','devilndove','rosiedazzlers')),
 kind text not null check(kind in ('HEARTBEAT_OVERDUE','NO_EVIDENCE','INVALID_LATEST_EVIDENCE','TELEMETRY_RESUMED','SIGNED_REVISION_DRIFT','PROVIDER_REVISION_RECONCILED')),
 evidence_key text not null unique check(evidence_key ~ '^[a-f0-9]{64}$'),
 source_commit text check(source_commit is null or source_commit ~ '^[a-f0-9]{40}$'),
 observed_at timestamptz not null,
 created_at timestamptz not null default now()
);
create index b473_notices_recent on app.master_build473_notices(created_at desc);
create table app.master_build473_notice_acks(
 notice_id uuid primary key references app.master_build473_notices(notice_id),
 actor_user_id text not null,
 acknowledged_at timestamptz not null default now()
);
alter table app.master_build473_notices enable row level security;
alter table app.master_build473_notices force row level security;
alter table app.master_build473_notice_acks enable row level security;
alter table app.master_build473_notice_acks force row level security;
create policy b473_notices_protected_read on app.master_build473_notices for select to ai_data_protected_runtime using(true);
create policy b473_notices_protected_insert on app.master_build473_notices for insert to ai_data_protected_runtime with check(true);
create policy b473_notices_sysop_read on app.master_build473_notices for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
create policy b473_acks_sysop_read on app.master_build473_notice_acks for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
create policy b473_acks_owner_insert on app.master_build473_notice_acks for insert to ai_data_runtime with check(app.current_master_sysop_role()='owner' and actor_user_id=current_setting('app.user_id',true));
grant select,insert on app.master_build473_notices to ai_data_protected_runtime;
grant select on app.master_build473_notices to ai_data_runtime;
grant select,insert on app.master_build473_notice_acks to ai_data_runtime;
revoke update,delete on app.master_build473_notices,app.master_build473_notice_acks from ai_data_runtime,ai_data_protected_runtime;
