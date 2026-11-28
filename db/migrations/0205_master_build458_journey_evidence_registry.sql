-- Build 458: owner-entered journey attempts. No assertion alone certifies a production customer outcome.
create table if not exists app.master_build458_journey_attempts(
 record_id uuid primary key,
 source_app text not null check(source_app in ('ICAMP','YARD_WORKERS','ROSIE_DAZZLERS','DEVIL_N_DOVE')),
 journey_key text not null check(journey_key ~ '^[A-Z0-9_]{3,80}$'),
 release_sha text not null check(release_sha ~ '^[a-f0-9]{40}$'),
 role_name text not null check(role_name in ('GUEST','CUSTOMER','STAFF','DETAILER','MAKER','MANAGER','OWNER','CREW')),
 device_class text not null check(device_class in ('MOBILE','TABLET','DESKTOP','SERVER')),
 device_mode text not null check(device_mode in ('EMULATED','PHYSICAL','API_TEST')),
 attempt_key text not null check(attempt_key ~ '^[A-Za-z0-9_-]{8,100}$'),
 observed_outcome text not null check(observed_outcome in ('DEMONSTRATED','PARTIAL','FAILED','UNVERIFIED')),
 provenance text not null check(provenance in ('AUTOMATED_TEST','OWNER_WITNESS','EXTERNAL_REFERENCE')),
 evidence_ref text check(evidence_ref is null or evidence_ref ~ '^[A-Za-z0-9_:.\/-]{8,200}$'),
 observed_at timestamptz not null,
 recorded_at timestamptz not null default now(),
 verification_state text not null default 'OWNER_REPORTED_NOT_INDEPENDENTLY_VERIFIED'
  check(verification_state='OWNER_REPORTED_NOT_INDEPENDENTLY_VERIFIED'),
 constraint b458_reference_for_demonstrated check(observed_outcome<>'DEMONSTRATED' or evidence_ref is not null),
 constraint b458_unique_attempt unique(source_app,journey_key,release_sha,role_name,device_class,attempt_key)
);
create index if not exists b458_recent_attempts on app.master_build458_journey_attempts(recorded_at desc);
create index if not exists b458_release_journey on app.master_build458_journey_attempts(source_app,release_sha,journey_key);
alter table app.master_build458_journey_attempts enable row level security;
alter table app.master_build458_journey_attempts force row level security;
create policy b458_owner_read on app.master_build458_journey_attempts for select to ai_data_runtime using(app.current_master_sysop_role()='owner');
create policy b458_owner_insert on app.master_build458_journey_attempts for insert to ai_data_runtime with check(app.current_master_sysop_role()='owner');
grant select,insert on app.master_build458_journey_attempts to ai_data_runtime;
revoke update,delete on app.master_build458_journey_attempts from ai_data_runtime,ai_data_protected_runtime;
