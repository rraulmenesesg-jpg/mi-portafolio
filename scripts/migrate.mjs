import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env'));
loadEnvFile(path.resolve(process.cwd(), '.env.local'));

const dbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('Falta DATABASE_URL_UNPOOLED o DATABASE_URL en .env / .env.local');
  process.exit(1);
}

const schemaPath = path.resolve(process.cwd(), 'db/schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
const statements = schemaSql
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean);

const sql = neon(dbUrl);

for (const stmt of statements) {
  await sql.query(stmt);
}

console.log(`Esquema aplicado correctamente (${statements.length} sentencias).`);
