import { upstreamGet, parseQuery, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const parsed = parseQuery(req, '/channels');
  if (parsed.error) return proxyJson({ status: 400, body: parsed.error });
  const result = await upstreamGet('/channels', parsed.query);
  return proxyJson(result, 'public, s-maxage=30, stale-while-revalidate=120');
}
