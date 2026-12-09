import { upstreamGet, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET(req, { params }) {
  const id = String(params.id || '');
  if (!/^\d+$/.test(id)) return jsonNoStore({ error: 'Video id must be numeric.' }, 400);
  const { status, body } = await upstreamGet('/videos/' + id, {}, {
    autoplay: req.nextUrl.searchParams.get('autoplay') === '1',
  });
  return jsonNoStore(body, status, { 'Cache-Control': status === 200 ? 'private, max-age=10' : 'no-store' });
}
