import type { APIRoute } from 'astro';
import { getAuthenticatedAdmin } from '../../../../lib/auth';
import { getContactLeadById } from '../../../../lib/db';
import { downloadAttachment } from '../../../../lib/storage';

export const prerender = false;

export const GET: APIRoute = async ({ params, cookies }) => {
  const admin = await getAuthenticatedAdmin(cookies);
  if (!admin) {
    return new Response('No autorizado.', {
      status: 401,
      headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' },
    });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response('ID inválido.', { status: 400 });
  }

  const lead = await getContactLeadById(id);
  if (!lead || !lead.archivo_key) {
    return new Response('Archivo no encontrado.', { status: 404 });
  }

  const bytes = await downloadAttachment(lead.archivo_key);
  const safeName = (lead.archivo_nombre || 'adjunto').replace(/["\r\n]/g, '_');

  return new Response(bytes as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': lead.archivo_tipo || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
};
