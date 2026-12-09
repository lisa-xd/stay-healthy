import { upstreamGet, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req, { params }) {
  const id = String(params.id || '');
  if (!/^\d+$/.test(id)) return proxyJson({ status: 400, body: { error: 'Video id must be numeric.', code: 'INVALID_ID' } });
  const result = await upstreamGet('/videos/' + id, {}, {
    autoplay: req.nextUrl.searchParams.get('autoplay') === '1',
  });
  return proxyJson(result, 'private, max-age=10');
}
