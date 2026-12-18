import { AwsClient } from 'aws4fetch';
import { getNeonStorageEnv } from './env';

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

const BUCKET_NAME = 'uploads';

const ALLOWED_TYPES = {
  pdf: {
    ext: '.pdf',
    mime: 'application/pdf',
    matchesMagic: (bytes: Uint8Array) =>
      bytes.length >= 5 &&
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46 && // F
      bytes[4] === 0x2d, // -
  },
  docx: {
    ext: '.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    matchesMagic: (bytes: Uint8Array) =>
      bytes.length >= 4 &&
      bytes[0] === 0x50 && // P
      bytes[1] === 0x4b && // K
      bytes[2] === 0x03 &&
      bytes[3] === 0x04,
  },
} as const;

function getStorageClient() {
  const env = getNeonStorageEnv();
  const client = new AwsClient({
    accessKeyId: env.accessKeyId,
    secretAccessKey: env.secretAccessKey,
    region: env.region,
    service: 's3',
  });
  const baseEndpoint = env.endpoint.replace(/\/+$/, '');

  const objectUrl = (key: string) => {
    const encodedKey = key
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    return `${baseEndpoint}/${BUCKET_NAME}/${encodedKey}`;
  };

  return { client, objectUrl };
}

function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() || 'archivo';
  return (
    base
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 90) || 'archivo'
  );
}

export interface ValidatedUpload {
  bytes: Uint8Array;
  safeName: string;
  contentType: string;
  size: number;
}

export async function validateAttachment(file: File): Promise<ValidatedUpload> {
  if (file.size <= 0) {
    throw new Error('El archivo adjunto está vacío.');
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error('El archivo supera el límite máximo de 5 MB.');
  }

  const lower = file.name.toLowerCase();
  const kind = lower.endsWith('.pdf') ? 'pdf' : lower.endsWith('.docx') ? 'docx' : null;
  if (!kind) {
    throw new Error('Solo se permiten archivos .pdf o .docx.');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const rule = ALLOWED_TYPES[kind];
  if (!rule.matchesMagic(bytes)) {
    throw new Error(`El contenido del archivo no corresponde a un ${rule.ext.toUpperCase()} válido.`);
  }

  return {
    bytes,
    safeName: sanitizeFilename(file.name),
    contentType: rule.mime,
    size: bytes.byteLength,
  };
}

export async function uploadAttachment(validated: ValidatedUpload): Promise<string> {
  const { client, objectUrl } = getStorageClient();
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const key = `contactos/${ym}/${crypto.randomUUID()}-${validated.safeName}`;

  const res = await client.fetch(objectUrl(key), {
    method: 'PUT',
    body: validated.bytes as BodyInit,
    headers: {
      'Content-Type': validated.contentType,
      'Content-Length': String(validated.size),
    },
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Error al subir objeto a Neon Storage (HTTP ${res.status}): ${detail}`);
  }

  return key;
}

export async function downloadAttachment(key: string): Promise<Uint8Array> {
  const { client, objectUrl } = getStorageClient();
  const res = await client.fetch(objectUrl(key), { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Error al descargar objeto de Neon Storage (HTTP ${res.status})`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

export async function deleteAttachment(key: string): Promise<void> {
  const { client, objectUrl } = getStorageClient();
  const res = await client.fetch(objectUrl(key), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Error al eliminar objeto de Neon Storage (HTTP ${res.status})`);
  }
}
