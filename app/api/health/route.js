import { PROVIDERS, listVideos, jsonNoStore } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const deep = req.nextUrl.searchParams.get('deep') === '1';

  if (!deep) {
    return jsonNoStore({
      ok: true,
      service: 'stay-healthy',
      keyRequired: false,
      providers: PROVIDERS.map((p) => p.id),
    });
  }

  const checks = await Promise.all(
    PROVIDERS.filter((p) => p.id !== 'all').map(async (p) => {
      const res = await listVideos({ source: p.id, page: 1, perPage: 1 });
      return [p.id, { ok: res.status === 200, count: res.body?.items?.length || 0, error: res.body?.error }];
    })
  );

  const statusMap = Object.fromEntries(checks);
  const anyOk = Object.values(statusMap).some((s) => s.ok);
  return jsonNoStore({
    ok: anyOk,
    service: 'stay-healthy',
    keyRequired: false,
    providers: statusMap,
  }, anyOk ? 200 : 503);
}
