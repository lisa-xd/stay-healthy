import { upstreamGet, pickQuery, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const { status, body } = await upstreamGet('/taxonomies', pickQuery(req, '/taxonomies'));
  return jsonNoStore(body, status, { 'Cache-Control': status === 200 ? 'public, s-maxage=60, stale-while-revalidate=300' : 'no-store' });
}
