import { upstreamGet, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET() {
  const { status, body } = await upstreamGet('/stats');
  return jsonNoStore(body, status, { 'Cache-Control': status === 200 ? 'public, s-maxage=60, stale-while-revalidate=300' : 'no-store' });
}
