import { upstreamGet, pickQuery, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const query = pickQuery(req, '/search');
  if (String(query.q || '').trim().length < 2) {
    return jsonNoStore({ error: 'Search needs at least 2 characters.' }, 400);
  }
  const { status, body } = await upstreamGet('/search', query);
  return jsonNoStore(body, status, { 'Cache-Control': status === 200 ? 'public, s-maxage=5, stale-while-revalidate=15' : 'no-store' });
}
