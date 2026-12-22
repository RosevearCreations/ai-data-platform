create table app.ledger_reviews (
  actor text primary key default current_setting('app.user_id'),
  due_at timestamptz not null default now(),
  last_run timestamptz,
  outcome text not null default 'pending' check(outcome in ('pending','retry','paused','review','clear')),
  attempts integer not null default 0 check(attempts between 0 and 3),
  checked integer check(checked between 0 and 1000)
);
alter table app.ledger_reviews enable row level security;
alter table app.ledger_reviews force row level security;
revoke all on app.ledger_reviews from public;
grant select,insert(actor),update(due_at,last_run,outcome,attempts,checked) on app.ledger_reviews to ai_data_runtime;
create policy own_review on app.ledger_reviews for all to ai_data_runtime
  using(actor=nullif(current_setting('app.user_id',true),'') and app.current_master_sysop_role()='owner')
  with check(actor=nullif(current_setting('app.user_id',true),'') and app.current_master_sysop_role()='owner');
