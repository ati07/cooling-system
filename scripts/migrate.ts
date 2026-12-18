/**
 * Run SQL migration files against Neon via a persistent pg connection.
 * Usage:  npm run db:migrate
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

// ── Load .env ─────────────────────────────────────────────────────────────────
try {
  const content = readFileSync(join(process.cwd(), '.env'), 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !process.env[key]) process.env[key] = val;
  }
} catch {}

const DB_URL = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!DB_URL) {
  console.error('❌  DATABASE_URL not set. Check your .env file.');
  process.exit(1);
}

const MIGRATIONS = [
  'drizzle/0001_initial.sql',
  'drizzle/0002_seo_keywords_and_gsc.sql',
  'drizzle/0003_service_jobs.sql',
];

/** Split a SQL file into individual statements */
function splitStatements(sql: string): string[] {
  return sql
    .split(';')
    .map((s) => s.replace(/--[^\n]*/g, '').trim())
    .filter((s) => s.length > 0);
}

async function main() {
  const maskedUrl = DB_URL!.replace(/:[^:@]+@/, ':***@');
  console.log('\n🗄️   ClimaGrid — Running Migrations');
  console.log(`    DB: ${maskedUrl}\n`);

  const client = new Client({ connectionString: DB_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();

  try {
    for (const file of MIGRATIONS) {
      const filePath = join(process.cwd(), file);
      const sqlContent = readFileSync(filePath, 'utf8');
      const statements = splitStatements(sqlContent);
      console.log(`→ ${file} (${statements.length} statements)`);

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i];
        const preview = stmt.replace(/\n/g, ' ').slice(0, 90);
        try {
          await client.query(stmt);
          console.log(`    [${i + 1}/${statements.length}] ✓ ${preview}`);
        } catch (err: any) {
          console.error(`    [${i + 1}/${statements.length}] ✗ ${preview}`);
          throw err;
        }
      }
      console.log(`  ✓ done`);
    }
  } finally {
    await client.end();
  }

  console.log('\n✅  All migrations applied.\n');
}

main().catch((err) => {
  console.error('\n❌  Migration failed:', err?.message || err);
  process.exit(1);
});
