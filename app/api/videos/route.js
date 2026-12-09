import { upstreamGet, parseQuery, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req) {
  const parsed = parseQuery(req, '/videos');
  if (parsed.error) return proxyJson({ status: 400, body: parsed.error });
  const result = await upstreamGet('/videos', parsed.query, {
    autoplay: req.nextUrl.searchParams.get('autoplay') === '1',
  });
  return proxyJson(result, 'public, s-maxage=5, stale-while-revalidate=15');
}
