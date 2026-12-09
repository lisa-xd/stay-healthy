import { listVideos, proxyJson, DEFAULT_SOURCE } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim().slice(0, 100);
  if (q.length < 2) {
    return proxyJson({
      status: 400,
      body: { error: 'q must be at least 2 characters.', code: 'INVALID_QUERY', parameter: 'q' },
    });
  }
  const source = sp.get('source') || DEFAULT_SOURCE;
  const page = Math.max(1, Math.min(10000, parseInt(sp.get('page') || '1', 10) || 1));
  const perPage = Math.max(1, Math.min(50, parseInt(sp.get('per_page') || '24', 10) || 24));
  const orderby = sp.get('orderby') || 'release_date';
  const order = sp.get('order') === 'asc' ? 'asc' : 'desc';

  const result = await listVideos({ source, q, page, perPage, orderby, order });
  return proxyJson(result, 'public, s-maxage=30, stale-while-revalidate=60');
}
