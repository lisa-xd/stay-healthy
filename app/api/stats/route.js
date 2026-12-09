import { getStats, proxyJson, DEFAULT_SOURCE } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const source = req.nextUrl.searchParams.get('source') || DEFAULT_SOURCE;
  const result = await getStats(source);
  return proxyJson(result, 'public, s-maxage=60, stale-while-revalidate=300');
}
