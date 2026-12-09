import { upstreamGet, parseQuery, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const parsed = parseQuery(req, '/networks');
  if (parsed.error) return proxyJson({ status: 400, body: parsed.error });
  const result = await upstreamGet('/networks', parsed.query);
  return proxyJson(result, 'public, s-maxage=30, stale-while-revalidate=120');
}
