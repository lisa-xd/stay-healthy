import { getRelatedVideos, getVideoPlayer, jsonNoStore } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const id = String(params.id || '').trim();
  const limitRaw = Number(req.nextUrl.searchParams.get('limit') || 12);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 24) : 12;

  const playerRes = await getVideoPlayer(id);
  if (playerRes.status !== 200 || !playerRes.body) {
    return jsonNoStore({ items: [] }, 200);
  }

  const items = await getRelatedVideos(playerRes.body, limit);
  return jsonNoStore({ items }, 200, { 'Cache-Control': 'private, max-age=60' });
}
