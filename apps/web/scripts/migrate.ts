import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

import { getMigrations } from "better-auth/db/migration";
import { Pool } from "pg";

import { auth } from "../lib/auth";
import { closeDatabasePools } from "../lib/database";
import { enforceStrictPostgresTls } from "../lib/database-ssl-policy";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required.");
}

const strictDatabaseUrl = enforceStrictPostgresTls(databaseUrl);

const adminPool = new Pool({
  connectionString: strictDatabaseUrl,
  max: 1,
  application_name: "ai-data-platform-migrations"
});

async function prepareDatabase() {
  const client = await adminPool.connect();

  try {
    await client.query("begin");
    await client.query("create schema if not exists auth");
    await client.query("create schema if not exists app");

    await client.query(`
      do $role$
      begin
        if not exists (
          select 1
          from pg_roles
          where rolname = 'ai_data_runtime'
        ) then
          create role ai_data_runtime nologin;
        end if;
      end
      $role$;
    `);

    await client.query("grant ai_data_runtime to current_user");

    await client.query(`
      do $role$
      begin
        if not exists (
          select 1
          from pg_roles
          where rolname = 'ai_data_protected_runtime'
        ) then
          create role ai_data_protected_runtime nologin;
        end if;
      end
      $role$;
    `);

    await client.query("grant ai_data_protected_runtime to current_user");

    await client.query(`
      create table if not exists app.schema_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
      )
    `);

    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function migrateAuthSchema() {
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
}

async function migrateApplicationSchema() {
  const migrationsDirectory = resolve(
    process.cwd(),
    "../../db/migrations"
  );

  const migrationFiles = (await readdir(migrationsDirectory))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  // Read the applied names once. Only pending files need a locked recheck.
  const history = await adminPool.query<{name:string}>("select name from app.schema_migrations");
  const applied = new Set(history.rows.map(row => row.name));
  const pending = migrationFiles.filter(name => !applied.has(name));
  console.log(`Migration inventory: ${migrationFiles.length} files, ${pending.length} pending`);

  for (const migrationFile of pending) {
    const sql = await readFile(
      resolve(migrationsDirectory, migrationFile),
      "utf8"
    );

    const client = await adminPool.connect();

    try {
      await client.query("begin");
      // Serialize competing application migrators only for this file. The lock
      // ends with the transaction, including when a pooled connection is used.
      await client.query("lock table app.schema_migrations in share row exclusive mode");
      const existing = await client.query(
        "select 1 from app.schema_migrations where name = $1",
        [migrationFile]
      );
      if (existing.rowCount) {
        await client.query("commit");
        continue;
      }
      await client.query(sql);
      await client.query(
        "insert into app.schema_migrations (name) values ($1)",
        [migrationFile]
      );
      await client.query("commit");
      console.log(`Applied ${migrationFile}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
}

async function main() {
  await prepareDatabase();
  await migrateAuthSchema();
  await migrateApplicationSchema();

  console.log("Database migrations complete.");
}

async function run() {
  try {
    await main();
  } finally {
    await Promise.allSettled([
      adminPool.end(),
      closeDatabasePools()
    ]);
  }
}

void run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
