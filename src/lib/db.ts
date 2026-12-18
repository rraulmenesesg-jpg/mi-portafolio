import { neon } from '@neondatabase/serverless';
import { requireEnvVar } from './env';

export interface ContactLead {
  id: number;
  nombre: string;
  contacto: string;
  idea: string;
  archivo_key: string | null;
  archivo_nombre: string | null;
  archivo_tipo: string | null;
  archivo_tamano: number | null;
  leido: boolean;
  created_at: string;
}

export interface CreateContactLeadInput {
  nombre: string;
  contacto: string;
  idea: string;
  archivoKey?: string | null;
  archivoNombre?: string | null;
  archivoTipo?: string | null;
  archivoTamano?: number | null;
}

function getSql() {
  return neon(requireEnvVar('DATABASE_URL'));
}

export async function createContactLead(input: CreateContactLeadInput): Promise<{ id: number; createdAt: string }> {
  const sql = getSql();
  const rows = await sql`
    INSERT INTO contact_leads (
      nombre,
      contacto,
      idea,
      archivo_key,
      archivo_nombre,
      archivo_tipo,
      archivo_tamano
    )
    VALUES (
      ${input.nombre},
      ${input.contacto},
      ${input.idea},
      ${input.archivoKey ?? null},
      ${input.archivoNombre ?? null},
      ${input.archivoTipo ?? null},
      ${input.archivoTamano ?? null}
    )
    RETURNING id, created_at
  `;

  const row = rows[0] as { id: number | string; created_at: string | Date };
  return {
    id: Number(row.id),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function listContactLeads(limit = 100): Promise<ContactLead[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      nombre,
      contacto,
      idea,
      archivo_key,
      archivo_nombre,
      archivo_tipo,
      archivo_tamano,
      leido,
      created_at
    FROM contact_leads
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;

  return rows.map((row) => ({
    id: Number(row.id),
    nombre: String(row.nombre),
    contacto: String(row.contacto),
    idea: String(row.idea),
    archivo_key: row.archivo_key ? String(row.archivo_key) : null,
    archivo_nombre: row.archivo_nombre ? String(row.archivo_nombre) : null,
    archivo_tipo: row.archivo_tipo ? String(row.archivo_tipo) : null,
    archivo_tamano: row.archivo_tamano !== null ? Number(row.archivo_tamano) : null,
    leido: Boolean(row.leido),
    created_at: new Date(row.created_at as string | Date).toISOString(),
  }));
}

export async function getContactLeadById(id: number): Promise<ContactLead | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      nombre,
      contacto,
      idea,
      archivo_key,
      archivo_nombre,
      archivo_tipo,
      archivo_tamano,
      leido,
      created_at
    FROM contact_leads
    WHERE id = ${id}
    LIMIT 1
  `;

  const row = rows[0];
  if (!row) return null;

  return {
    id: Number(row.id),
    nombre: String(row.nombre),
    contacto: String(row.contacto),
    idea: String(row.idea),
    archivo_key: row.archivo_key ? String(row.archivo_key) : null,
    archivo_nombre: row.archivo_nombre ? String(row.archivo_nombre) : null,
    archivo_tipo: row.archivo_tipo ? String(row.archivo_tipo) : null,
    archivo_tamano: row.archivo_tamano !== null ? Number(row.archivo_tamano) : null,
    leido: Boolean(row.leido),
    created_at: new Date(row.created_at as string | Date).toISOString(),
  };
}

export async function setContactLeadRead(id: number, leido: boolean): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    UPDATE contact_leads
    SET leido = ${leido}
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function deleteContactLead(id: number): Promise<{ deleted: boolean; archivoKey: string | null }> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM contact_leads
    WHERE id = ${id}
    RETURNING archivo_key
  `;
  if (rows.length === 0) {
    return { deleted: false, archivoKey: null };
  }
  const key = rows[0].archivo_key;
  return { deleted: true, archivoKey: key ? String(key) : null };
}
