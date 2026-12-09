import { getVideoPlayer, proxyJson } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const id = String(params.id || '').trim();
  const sourceHint = req.nextUrl.searchParams.get('source') || '';
  const autoplay = req.nextUrl.searchParams.get('autoplay') === '1';
  const result = await getVideoPlayer(id, { sourceHint, autoplay });
  return proxyJson(result, 'private, max-age=30');
}
