import { upstreamGet, pickQuery, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const { status, body } = await upstreamGet('/videos', pickQuery(req, '/videos'), {
    autoplay: req.nextUrl.searchParams.get('autoplay') === '1',
  });
  return jsonNoStore(body, status, { 'Cache-Control': status === 200 ? 'public, s-maxage=5, stale-while-revalidate=15' : 'no-store' });
}
