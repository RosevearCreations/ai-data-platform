-- Build 514: preserve the first authenticated business receipt across endpoint rotation.
-- Existing duplicates are retained for audit, but only the earliest receipt can be newly published.
lock table app.webhook_receipts in share row exclusive mode;
create table app.business_event_scope_reservations (
 workspace_id uuid not null references app.workspaces(id) on delete restrict,
 source_application_id text not null check(source_application_id in ('icamp','yard-workers','devilndove','rosiedazzlers')),
 environment text not null check(environment in ('production','nonproduction')),
 tenant_scope text not null check(char_length(tenant_scope)<=128),
 event_id text not null check(event_id ~ '^evt_[A-Za-z0-9_-]{12,100}$'),
 endpoint_id uuid not null references app.webhook_endpoints(endpoint_id) on delete restrict,
 first_receipt_id text not null unique references app.webhook_receipts(receipt_id) deferrable initially deferred,
 body_sha256 text not null check(body_sha256 ~ '^[a-f0-9]{64}$'),
 reserved_at timestamptz not null default now(),
 constraint build514_source_event_scope_unique primary key(workspace_id,source_application_id,environment,tenant_scope,event_id)
);
insert into app.business_event_scope_reservations(workspace_id,source_application_id,environment,tenant_scope,event_id,endpoint_id,first_receipt_id,body_sha256,reserved_at)
select distinct on (workspace_id,source_application_id,environment,coalesce(tenant_id,''),event_id)
 workspace_id,source_application_id,environment,coalesce(tenant_id,''),event_id,endpoint_id,receipt_id,body_sha256,received_at
from app.webhook_receipts where source_application_id in ('icamp','yard-workers','devilndove','rosiedazzlers')
order by workspace_id,source_application_id,environment,coalesce(tenant_id,''),event_id,received_at,receipt_id;
alter table app.business_event_scope_reservations enable row level security;
alter table app.business_event_scope_reservations force row level security;
revoke all on app.business_event_scope_reservations from public;
grant select,insert on app.business_event_scope_reservations to ai_data_runtime;
create policy build514_scope_read on app.business_event_scope_reservations for select to ai_data_runtime
using (exists(select 1 from app.workspace_members wm where wm.workspace_id=business_event_scope_reservations.workspace_id and wm.user_id=nullif(current_setting('app.user_id',true),''))
 or exists(select 1 from app.webhook_endpoints e where e.endpoint_id=business_event_scope_reservations.endpoint_id and e.endpoint_key=nullif(current_setting('app.webhook_endpoint_key',true),'')));
create policy build514_scope_insert on app.business_event_scope_reservations for insert to ai_data_runtime
with check(exists(select 1 from app.webhook_endpoints e where e.endpoint_id=business_event_scope_reservations.endpoint_id and e.endpoint_key=nullif(current_setting('app.webhook_endpoint_key',true),'') and e.workspace_id=business_event_scope_reservations.workspace_id and e.source_application_id=business_event_scope_reservations.source_application_id and e.environment=business_event_scope_reservations.environment and coalesce(e.tenant_id,'')=business_event_scope_reservations.tenant_scope and e.enabled and e.revoked_at is null));
create function app.reserve_business_event_scope() returns trigger language plpgsql security invoker set search_path=pg_catalog,app as $$
begin
 if new.source_application_id not in ('icamp','yard-workers','devilndove','rosiedazzlers') then return new; end if;
 if new.environment='production' and (new.tenant_id is null or new.tenant_id='') then
  raise exception using errcode='23514',constraint='build514_business_tenant_required',message='Business event requires tenant scope';
 end if;
 if not exists(select 1 from app.webhook_endpoints e where e.endpoint_id=new.endpoint_id and e.endpoint_key=nullif(current_setting('app.webhook_endpoint_key',true),'') and e.workspace_id=new.workspace_id and e.source_application_id=new.source_application_id and e.environment=new.environment and e.tenant_id is not distinct from new.tenant_id and e.enabled and e.revoked_at is null) then
  raise exception using errcode='23514',constraint='build514_endpoint_scope_mismatch',message='Business event endpoint scope mismatch';
 end if;
 insert into app.business_event_scope_reservations(workspace_id,source_application_id,environment,tenant_scope,event_id,endpoint_id,first_receipt_id,body_sha256,reserved_at)
 values(new.workspace_id,new.source_application_id,new.environment,coalesce(new.tenant_id,''),new.event_id,new.endpoint_id,new.receipt_id,new.body_sha256,new.received_at);
 return new;
end; $$;
revoke all on function app.reserve_business_event_scope() from public;
grant execute on function app.reserve_business_event_scope() to ai_data_runtime;
create trigger build514_reserve_business_event_scope before insert on app.webhook_receipts for each row execute function app.reserve_business_event_scope();
