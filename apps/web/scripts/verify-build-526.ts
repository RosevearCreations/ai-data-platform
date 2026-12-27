import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";

function target(raw:string){
  const url=new URL(raw);
  if(url.protocol!=="postgresql:"||url.hostname!=="127.0.0.1"||url.port!=="5432"||
     url.pathname!=="/ai_data_platform_test"||url.searchParams.get("sslmode")!=="verify-full")
    throw Error("Only the disposable CI service is supported");
}
const local="postgresql://127.0.0.1:5432/ai_data_platform_test?sslmode=verify-full";
target(local);
for(const unsafe of [local.replace("127.0.0.1","example.org"),local.replace("_test",""),local.replace("verify-full","disable")])
  assert.throws(()=>target(unsafe));

if(process.env.GITHUB_ACTIONS==="true"){
  target(process.env.DATABASE_URL??"");
  const containers=execFileSync("docker",["ps","--filter","ancestor=postgres:18-alpine","-q"],{encoding:"utf8"}).trim();
  assert.match(containers,/^[a-f0-9]{12}$/);
  execFileSync("docker",["exec","-i","-u","postgres",containers,"sh","-eu"],{
    stdio:["pipe","inherit","inherit"],
    input:`export PGHOST=/var/run/postgresql PGUSER=postgres
source_db=ai_data_platform_test
restore_db=build526_disposable_restore
umask 077
archive=$(mktemp)
trap 'rm -f "$archive"' EXIT
createdb -T template0 "$restore_db"
trap 'rm -f "$archive"; dropdb "$restore_db"' EXIT
pg_dump -Fc -f "$archive" "$source_db"
pg_restore --exit-on-error --single-transaction -d "$restore_db" "$archive"
for db in "$source_db" "$restore_db"; do
  count=$(psql -XAt -v ON_ERROR_STOP=1 -d "$db" -c "select count(*) from pg_tables where schemaname='app'")
  test "$count" -gt 0
  migrations=$(psql -XAt -v ON_ERROR_STOP=1 -d "$db" -c "select name from app.schema_migrations order by name")
  test -n "$migrations"
  tables=$(psql -XAt -v ON_ERROR_STOP=1 -d "$db" -c "select tablename from pg_tables where schemaname='app' order by tablename")
  if [ "$db" = "$source_db" ]; then
    source_migrations="$migrations"
    source_tables="$tables"
  else
    test "$migrations" = "$source_migrations"
    test "$tables" = "$source_tables"
    echo "Restored application table names and migration history matched"
  fi
  if [ "$db" = "$source_db" ]; then expected=$count; else test "$expected" = "$count"; fi
done
psql -X -v ON_ERROR_STOP=1 -d "$restore_db" <<'SQL'
begin;
insert into app.ledger_reviews(actor) values ('TEST-526-RESTORE');
set local role ai_data_runtime;
select set_config('app.user_id','TEST-526-OTHER',true);
do $$ begin
 if exists(select 1 from app.ledger_reviews where actor='TEST-526-RESTORE') then
   raise exception 'cross-actor access';
 end if;
end $$;
rollback;
do $$ begin
 if exists(select 1 from app.ledger_reviews where actor='TEST-526-RESTORE') then
   raise exception 'rollback failed';
 end if;
end $$;
SQL
echo "Disposable restore, app table count, actor isolation and rollback passed"
`
  });
}
