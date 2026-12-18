import { randomBytes, webcrypto } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Uso: npm run admin:hash -- "TuContrasenaSegura" (mínimo 8 caracteres)');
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
  {
    name: 'PBKDF2',
    salt,
    iterations,
    hash: 'SHA-256',
  },
  keyMaterial,
  256
);

const saltHex = Buffer.from(salt).toString('hex');
const hashHex = Buffer.from(derived).toString('hex');

console.log(`ADMIN_PASSWORD_HASH=pbkdf2_sha256:${iterations}:${saltHex}:${hashHex}`);
