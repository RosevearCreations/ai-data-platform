-- Build 477: immutable provider-issued self-identity observations, no authorization grants.
create table app.master_build477_provider_identity_receipts(
 receipt_id uuid primary key,
 provider text not null check(provider='VERCEL_OIDC'),
 app_id text not null check(app_id='ai-data-platform'),
 project_id text not null check(project_id='prj_c77qYbWkCLnC2XcfZupHh3ITo1HF'),
 environment text not null check(environment='production'),
 issuer text not null check(issuer in ('https://oidc.vercel.com','https://oidc.vercel.com/johns-projects-8f256ece')),
 subject_digest text not null check(subject_digest ~ '^[a-f0-9]{64}$'),
 token_digest text not null unique check(token_digest ~ '^[a-f0-9]{64}$'),
 key_digest text not null check(key_digest ~ '^[a-f0-9]{64}$'),
 source_commit text not null check(source_commit ~ '^[a-f0-9]{40}$'),
 phase text not null check(phase in ('PRODUCTION_BUILD','PROTECTED_RUNTIME')),
 issued_at timestamptz not null,expires_at timestamptz not null,observed_at timestamptz not null default now(),
 check(expires_at>issued_at and expires_at<=issued_at+interval '1 hour')
);
create index b477_identity_observed on app.master_build477_provider_identity_receipts(observed_at desc);
alter table app.master_build477_provider_identity_receipts enable row level security;
alter table app.master_build477_provider_identity_receipts force row level security;
create policy b477_protected_read on app.master_build477_provider_identity_receipts for select to ai_data_protected_runtime using(true);
create policy b477_protected_insert on app.master_build477_provider_identity_receipts for insert to ai_data_protected_runtime with check(true);
create policy b477_sysop_read on app.master_build477_provider_identity_receipts for select to ai_data_runtime using(app.current_master_sysop_role() in ('owner','operator'));
grant select,insert on app.master_build477_provider_identity_receipts to ai_data_protected_runtime;
grant select on app.master_build477_provider_identity_receipts to ai_data_runtime;
revoke update,delete on app.master_build477_provider_identity_receipts from ai_data_runtime,ai_data_protected_runtime;
