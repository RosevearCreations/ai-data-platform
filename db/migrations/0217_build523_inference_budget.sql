create table app.inference_attempts (
 attempt_id uuid primary key,
 actor text not null default current_setting('app.user_id'),
 requested_at timestamptz not null default clock_timestamp(),
 purpose text not null check(purpose in ('suggestFields','repairExplain')),
 provider text not null check(provider in ('gateway','ollama')),
 outcome text not null default 'reserved' check(outcome in ('reserved','transport_ok','fallback'))
);
create index inference_actor_time on app.inference_attempts(actor,requested_at desc);
alter table app.inference_attempts enable row level security;
alter table app.inference_attempts force row level security;
revoke all on app.inference_attempts from public;
grant select,insert(attempt_id,purpose,provider),update(outcome) on app.inference_attempts to ai_data_runtime;
create policy inference_read on app.inference_attempts for select to ai_data_runtime
 using(actor=nullif(current_setting('app.user_id',true),''));
create policy inference_reserve on app.inference_attempts for insert to ai_data_runtime
 with check(actor=nullif(current_setting('app.user_id',true),'') and outcome='reserved');
create policy inference_finish on app.inference_attempts for update to ai_data_runtime
 using(actor=nullif(current_setting('app.user_id',true),'') and outcome='reserved')
 with check(actor=nullif(current_setting('app.user_id',true),'') and outcome in ('transport_ok','fallback'));
