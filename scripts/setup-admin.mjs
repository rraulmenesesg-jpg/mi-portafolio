import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, webcrypto } from 'node:crypto';

const username = process.argv[2];
const password = process.argv[3];

if (!username || !password || password.length < 8) {
  console.error('Uso: npm run admin:setup -- <usuario> "<contrasena_min_8_chars>"');
  process.exit(1);
}

const iterations = 100000;
const salt = randomBytes(16);
const keyMaterial = await webcrypto.subtle.importKey(
  'raw',
  new TextEncoder().encode(password),
  'PBKDF2',
  false,
  ['deriveBits']
);
const derived = await webcrypto.subtle.deriveBits(
  { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
  keyMaterial,
  256
);

const hash = `pbkdf2_sha256:${iterations}:${Buffer.from(salt).toString('hex')}:${Buffer.from(derived).toString('hex')}`;
const targetFile = fs.existsSync(path.resolve(process.cwd(), '.env'))
  ? path.resolve(process.cwd(), '.env')
  : path.resolve(process.cwd(), '.env.local');

let existing = fs.existsSync(targetFile) ? fs.readFileSync(targetFile, 'utf-8') : '';
const lines = existing ? existing.split(/\r?\n/) : [];
const map = new Map();
const order = [];

for (const raw of lines) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
  const idx = raw.indexOf('=');
  const k = raw.slice(0, idx).trim();
  const v = raw.slice(idx + 1).trim();
  if (!map.has(k)) order.push(k);
  map.set(k, v);
}

const setKey = (k, v) => {
  if (!map.has(k)) order.push(k);
  map.set(k, v);
};

setKey('ADMIN_USER', username);
setKey('ADMIN_PASSWORD_HASH', hash);
if (!map.get('SESSION_SECRET')) {
  setKey('SESSION_SECRET', randomBytes(32).toString('hex'));
}

const output = order.map((k) => `${k}=${map.get(k)}`).join('\n') + '\n';
fs.writeFileSync(targetFile, output, 'utf-8');

console.log(`Credenciales de administrador guardadas en ${path.basename(targetFile)} para el usuario "${username}".`);
