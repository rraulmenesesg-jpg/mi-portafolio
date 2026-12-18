import type { AstroCookies } from 'astro';
import { readEnvVar, requireEnvVar } from './env';

export const SESSION_COOKIE_NAME = 'rm_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLength));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function fromHex(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  // Formato: pbkdf2_sha256:<iteraciones>:<salt_hex>:<hash_hex>
  // (se acepta también "$" como separador por compatibilidad)
  const parts = storedHash.trim().split(/[:$]/);
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false;
  }

  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  if (!Number.isFinite(iterations) || iterations < 10000 || !salt || !expected) {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derived = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt as BufferSource,
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      expected.length * 8
    )
  );

  return timingSafeEqualBytes(derived, expected);
}

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const expectedUser = requireEnvVar('ADMIN_USER');
  const expectedHash = requireEnvVar('ADMIN_PASSWORD_HASH');

  const userMatch = timingSafeEqualBytes(
    encoder.encode(username.trim()),
    encoder.encode(expectedUser.trim())
  );
  const passMatch = await verifyPassword(password, expectedHash);
  return userMatch && passMatch;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createSessionToken(username: string): Promise<string> {
  const secret = requireEnvVar('SESSION_SECRET');
  const payload = {
    sub: username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadEncoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadEncoded));
  const sigEncoded = toBase64Url(new Uint8Array(sigBuffer));
  return `${payloadEncoded}.${sigEncoded}`;
}

export async function verifySessionToken(token: string): Promise<{ sub: string } | null> {
  const secret = readEnvVar('SESSION_SECRET');
  if (!secret || !token) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadEncoded = token.slice(0, dotIdx);
  const sigEncoded = token.slice(dotIdx + 1);
  const sigBytes = fromBase64Url(sigEncoded);
  if (!sigBytes) return null;

  const key = await importHmacKey(secret);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes as BufferSource,
    encoder.encode(payloadEncoded)
  );
  if (!valid) return null;

  const payloadBytes = fromBase64Url(payloadEncoded);
  if (!payloadBytes) return null;

  try {
    const parsed = JSON.parse(decoder.decode(payloadBytes)) as { sub?: unknown; exp?: unknown };
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { sub: parsed.sub };
  } catch {
    return null;
  }
}

export async function getAuthenticatedAdmin(cookies: AstroCookies): Promise<{ username: string } | null> {
  const cookie = cookies.get(SESSION_COOKIE_NAME);
  if (!cookie?.value) return null;
  const session = await verifySessionToken(cookie.value);
  if (!session) return null;
  return { username: session.sub };
}

export function setSessionCookie(cookies: AstroCookies, token: string): void {
  cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
    secure: import.meta.env.PROD,
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, {
    path: '/',
  });
}
