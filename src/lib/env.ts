import { getSecret } from 'astro:env/server';

export function readEnvVar(name: string): string | undefined {
  const fromAstro = getSecret(name);
  if (typeof fromAstro === 'string' && fromAstro.length > 0) {
    return fromAstro;
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[name] === 'string') {
    const val = process.env[name];
    return val && val.length > 0 ? val : undefined;
  }
  return undefined;
}

export function requireEnvVar(name: string): string {
  const value = readEnvVar(name);
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
  return value;
}

export function getNeonStorageEnv() {
  return {
    endpoint: requireEnvVar('AWS_ENDPOINT_URL_S3'),
    region: readEnvVar('AWS_REGION') ?? readEnvVar('NEON_STORAGE_REGION') ?? 'us-east-1',
    accessKeyId: requireEnvVar('AWS_ACCESS_KEY_ID'),
    secretAccessKey: requireEnvVar('AWS_SECRET_ACCESS_KEY'),
  };
}
