import type { APIRoute } from 'astro';
import { getAuthenticatedAdmin } from '../../../../lib/auth';
import { deleteContactLead, setContactLeadRead } from '../../../../lib/db';
import { deleteAttachment } from '../../../../lib/storage';

export const prerender = false;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

function parseId(raw: string | undefined): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const admin = await getAuthenticatedAdmin(cookies);
  if (!admin) return json({ ok: false, error: 'No autorizado.' }, 401);

  const id = parseId(params.id);
  if (!id) return json({ ok: false, error: 'ID inválido.' }, 400);

  const body = (await request.json().catch(() => ({}))) as { leido?: unknown };
  if (typeof body.leido !== 'boolean') {
    return json({ ok: false, error: 'Campo "leido" inválido.' }, 400);
  }

  const updated = await setContactLeadRead(id, body.leido);
  if (!updated) return json({ ok: false, error: 'Mensaje no encontrado.' }, 404);

  return json({ ok: true, leido: body.leido }, 200);
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const admin = await getAuthenticatedAdmin(cookies);
  if (!admin) return json({ ok: false, error: 'No autorizado.' }, 401);

  const id = parseId(params.id);
  if (!id) return json({ ok: false, error: 'ID inválido.' }, 400);

  const { deleted, archivoKey } = await deleteContactLead(id);
  if (!deleted) return json({ ok: false, error: 'Mensaje no encontrado.' }, 404);

  if (archivoKey) {
    await deleteAttachment(archivoKey).catch((err) => {
      console.error('[API delete] No se pudo borrar el objeto de storage:', err);
    });
  }

  return json({ ok: true }, 200);
};
