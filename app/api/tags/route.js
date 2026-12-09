import { upstreamGet, pickQuery, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const { status, body } = await upstreamGet('/tags', pickQuery(req, '/tags'));
  return jsonNoStore(body, status, { 'Cache-Control': status === 200 ? 'public, s-maxage=30, stale-while-revalidate=120' : 'no-store' });
}
