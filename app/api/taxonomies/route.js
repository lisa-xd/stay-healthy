import { upstreamGet, parseQuery, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const parsed = parseQuery(req, '/taxonomies');
  if (parsed.error) return proxyJson({ status: 400, body: parsed.error });
  const result = await upstreamGet('/taxonomies', parsed.query);
  return proxyJson(result, 'public, s-maxage=60, stale-while-revalidate=300');
}
