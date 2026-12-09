/**
 * Drop all public tables from Neon and re-run migrations.
 * Usage:  npm run db:reset
 * WARNING: Destructive — all data is lost.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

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
if (!DB_URL) { console.error('❌  DATABASE_URL not set.'); process.exit(1); }

async function main() {
  const maskedUrl = DB_URL!.replace(/:[^:@]+@/, ':***@');
  console.log('\n🗑️   ClimaGrid — Dropping all tables');
  console.log(`    DB: ${maskedUrl}\n`);

  const client = new Client({ connectionString: DB_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();

  // Drop everything with CASCADE to handle FK deps
  await client.query('DROP SCHEMA public CASCADE');
  await client.query('CREATE SCHEMA public');
  await client.query('GRANT ALL ON SCHEMA public TO PUBLIC');
  console.log('  ✓ All tables dropped, schema recreated');

  await client.end();
  console.log('\n✅  Database reset complete. Run npm run db:migrate next.\n');
}

main().catch((err) => {
  console.error('\n❌  Reset failed:', err?.message || err);
  process.exit(1);
});
