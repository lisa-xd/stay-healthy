import { upstreamGet, parseQuery, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const parsed = parseQuery(req, '/search');
  if (parsed.error) return proxyJson({ status: 400, body: parsed.error });
  const result = await upstreamGet('/search', parsed.query);
  return proxyJson(result, 'public, s-maxage=5, stale-while-revalidate=15');
}
