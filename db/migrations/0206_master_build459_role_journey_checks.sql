-- Build 459: append-only role-boundary observations, tied to Build458 customer-journey attempts.
-- A recorded check NEVER certifies a peer application's live permission boundary.
create table if not exists app.master_build459_role_journey_checks(
 check_id uuid primary key,
 attempt_id uuid not null references app.master_build458_journey_attempts(record_id),
 actor_role text not null check(actor_role in ('GUEST','CUSTOMER','STAFF','DETAILER','MAKER','MANAGER','OWNER','CREW')),
 target_role text not null check(target_role in ('GUEST','CUSTOMER','STAFF','DETAILER','MAKER','MANAGER','OWNER','CREW')),
 action_key text not null check(action_key ~ '^[A-Z0-9_]{3,80}$'),
 expected_access text not null check(expected_access in ('ALLOW','DENY')),
 observed_access text not null check(observed_access in ('ALLOW','DENY','NOT_TESTED')),
 session_evidence text not null check(session_evidence in ('SIMULATED','SEPARATE_AUTHENTICATED_SESSIONS','OWNER_REPORT')),
 evidence_ref text check(evidence_ref is null or evidence_ref ~ '^[A-Za-z0-9_:.\/-]{8,200}$'),
 observation_key text not null check(observation_key ~ '^[A-Za-z0-9_-]{8,100}$'),
 captured_at timestamptz not null default now(),
 certification text not null default 'UNVERIFIED' check(certification='UNVERIFIED'),
 constraint b459_approval_needs_reference check(observed_access='NOT_TESTED' or evidence_ref is not null),
 constraint b459_unique_observation unique(attempt_id,action_key,actor_role,target_role,observation_key)
);
create index if not exists b459_attempt_lookup on app.master_build459_role_journey_checks(attempt_id,captured_at desc);
alter table app.master_build459_role_journey_checks enable row level security;
alter table app.master_build459_role_journey_checks force row level security;
create policy b459_owner_read on app.master_build459_role_journey_checks for select to ai_data_runtime using(app.current_master_sysop_role()='owner');
create policy b459_owner_insert on app.master_build459_role_journey_checks for insert to ai_data_runtime with check(app.current_master_sysop_role()='owner');
grant select,insert on app.master_build459_role_journey_checks to ai_data_runtime;
revoke update,delete on app.master_build459_role_journey_checks from ai_data_runtime,ai_data_protected_runtime;
