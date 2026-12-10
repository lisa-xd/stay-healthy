import WatchClient from '@/components/WatchClient';
import { getRelatedVideos, getVideoPlayer } from '@/lib/providers';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const id = String(params?.id || '').trim();
  if (!id) return { title: 'Watch — Stay Healthy' };

  try {
    const res = await getVideoPlayer(id);
    if (res.status === 200 && res.body?.title) {
      return {
        title: `${res.body.title} — Stay Healthy`,
        description:
          res.body.description ||
          `Watch ${res.body.title} via proxied playback on Stay Healthy.`,
        openGraph: {
          title: `${res.body.title} — Stay Healthy`,
          description:
            res.body.description || `Stream ${res.body.title} in HD on Stay Healthy.`,
          type: 'video.other',
        },
      };
    }
  } catch {
    /* fallback metadata */
  }

  return { title: 'Watch Video — Stay Healthy' };
}

export default async function WatchPage({ params }) {
  const id = String(params?.id || '').trim();
  const playerRes = await getVideoPlayer(id, { autoplay: true });

  if (playerRes.status !== 200 || !playerRes.body) {
    return (
      <WatchClient
        video={null}
        initialRelated={[]}
        errorMessage={playerRes.body?.error || 'Could not load this video right now.'}
      />
    );
  }

  const video = playerRes.body;
  let related = [];
  try {
    related = await getRelatedVideos(video, 12);
  } catch {
    related = [];
  }

  return <WatchClient video={video} initialRelated={related} />;
}
