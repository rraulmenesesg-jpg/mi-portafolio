import type { APIRoute } from 'astro';
import { createContactLead } from '../../lib/db';
import { checkRateLimit, getClientIp } from '../../lib/rate-limit';
import { deleteAttachment, uploadAttachment, validateAttachment } from '../../lib/storage';

export const prerender = false;

const MAX_REQUEST_BYTES = 6 * 1024 * 1024; // 6 MB overhead guard for 5 MB file + fields

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    const ip = getClientIp(request, clientAddress);
    const limit = checkRateLimit('contact-submit', ip, 6, 15 * 60 * 1000);
    if (!limit.allowed) {
      return json(
        {
          ok: false,
          error: 'Demasiados envíos en poco tiempo. Espera unos minutos antes de intentar de nuevo.',
        },
        429,
        { 'Retry-After': String(limit.retryAfterSeconds) }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
      return json({ ok: false, error: 'La solicitud excede el tamaño máximo permitido.' }, 413);
    }

    const formData = await request.formData();

    // Honeypot anti-spam
    const honeypot = String(formData.get('website') ?? '').trim();
    if (honeypot.length > 0) {
      return json({ ok: true }, 200);
    }

    const nombre = String(formData.get('nombre') ?? '').trim();
    const contacto = String(formData.get('contacto') ?? '').trim();
    const idea = String(formData.get('idea') ?? '').trim();
    const rawFile = formData.get('archivo');

    if (nombre.length < 2 || nombre.length > 120) {
      return json({ ok: false, error: 'Ingresa tu nombre o empresa (2 a 120 caracteres).' }, 400);
    }
    if (contacto.length < 4 || contacto.length > 150) {
      return json(
        { ok: false, error: 'Ingresa un correo o teléfono válido (4 a 150 caracteres).' },
        400
      );
    }
    if (idea.length < 10 || idea.length > 2000) {
      return json(
        { ok: false, error: 'Cuéntame brevemente tu idea (entre 10 y 2000 caracteres).' },
        400
      );
    }

    let archivoKey: string | null = null;
    let archivoNombre: string | null = null;
    let archivoTipo: string | null = null;
    let archivoTamano: number | null = null;

    if (rawFile instanceof File && rawFile.size > 0) {
      try {
        const validated = await validateAttachment(rawFile);
        archivoKey = await uploadAttachment(validated);
        archivoNombre = validated.safeName;
        archivoTipo = validated.contentType;
        archivoTamano = validated.size;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Archivo adjunto inválido.';
        return json({ ok: false, error: message }, 400);
      }
    }

    try {
      const created = await createContactLead({
        nombre,
        contacto,
        idea,
        archivoKey,
        archivoNombre,
        archivoTipo,
        archivoTamano,
      });

      return json({ ok: true, id: created.id, createdAt: created.createdAt }, 201);
    } catch (dbErr) {
      if (archivoKey) {
        await deleteAttachment(archivoKey).catch(() => {});
      }
      throw dbErr;
    }
  } catch (err) {
    console.error('[API /api/contacto] Error:', err);
    return json(
      { ok: false, error: 'No se pudo enviar tu propuesta en este momento. Intenta más tarde.' },
      500
    );
  }
};
