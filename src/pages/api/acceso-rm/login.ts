import type { APIRoute } from 'astro';
import { createSessionToken, setSessionCookie, verifyAdminCredentials } from '../../../lib/auth';
import { checkRateLimit, getClientIp, resetRateLimit } from '../../../lib/rate-limit';

export const prerender = false;

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders,
    },
  });
}

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
  try {
    const ip = getClientIp(request, clientAddress);
    const limit = checkRateLimit('admin-login', ip, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return json(
        {
          ok: false,
          error: 'Demasiados intentos de acceso. Espera unos minutos antes de volver a intentar.',
        },
        429,
        { 'Retry-After': String(limit.retryAfterSeconds) }
      );
    }

    let username = '';
    let password = '';
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = (await request.json()) as { username?: unknown; password?: unknown };
      username = String(body.username ?? '');
      password = String(body.password ?? '');
    } else {
      const form = await request.formData();
      username = String(form.get('username') ?? '');
      password = String(form.get('password') ?? '');
    }

    if (!username.trim() || !password) {
      return json({ ok: false, error: 'Ingresa usuario y contraseña.' }, 400);
    }

    const valid = await verifyAdminCredentials(username, password);
    if (!valid) {
      return json({ ok: false, error: 'Usuario o contraseña incorrectos.' }, 401);
    }

    resetRateLimit('admin-login', ip);
    const token = await createSessionToken(username.trim());
    setSessionCookie(cookies, token);
    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[API /api/acceso-rm/login] Error:', err);
    return json({ ok: false, error: 'Error de configuración de acceso.' }, 500);
  }
};
