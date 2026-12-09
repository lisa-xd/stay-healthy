import { keyConfigured, upstreamGet, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const configured = keyConfigured();
  const deep = req.nextUrl.searchParams.get('deep') === '1';

  if (!deep) {
    return jsonNoStore({ ok: true, service: 'stay-healthy', keyConfigured: configured });
  }

  if (!configured) {
    return jsonNoStore({
      ok: false,
      service: 'stay-healthy',
      keyConfigured: false,
      error: 'PORNAPI_KEY is not configured on the server.',
    }, 503);
  }

  const result = await upstreamGet('/stats');
  return jsonNoStore({
    ok: result.status === 200,
    service: 'stay-healthy',
    keyConfigured: true,
    upstreamStatus: result.status,
    rateLimit: result.headers || {},
    ...(result.status === 200 ? {} : {
      error: result.body && result.body.error,
      code: result.body && result.body.code,
      detail: result.body && result.body.detail,
    }),
  }, result.status === 200 ? 200 : 503);
}
