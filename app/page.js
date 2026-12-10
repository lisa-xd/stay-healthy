import { redirect } from 'next/navigation';
import BrowseClient from '@/components/BrowseClient';
import { FEEDS } from '@/lib/format';
import { listVideos, normalizeSource } from '@/lib/providers';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }) {
  const sp = searchParams || {};

  if (sp.v) {
    redirect(`/watch/${encodeURIComponent(String(sp.v))}`);
  }

  const source = normalizeSource(sp.source);
  const feedKey = FEEDS[sp.feed] ? sp.feed : 'new';
  const feedObj = FEEDS[feedKey];
  const q = String(sp.q || '').trim();
  const page = Math.max(1, parseInt(String(sp.page || '1'), 10) || 1);

  const initialState = {
    source,
    feed: feedKey,
    q,
    page,
    orderby: feedObj.orderby,
    order: feedObj.order,
  };

  const listRes = await listVideos({
    source,
    q,
    page,
    perPage: 24,
    orderby: feedObj.orderby,
    order: feedObj.order,
    has4k: Boolean(feedObj.has_4k && !q),
  });

  const initialData = listRes.status === 200 ? listRes.body : { items: [], pagination: null };
  const initialError = listRes.status !== 200 ? listRes.body?.error || 'Could not load videos right now.' : '';

  return (
    <BrowseClient
      initialState={initialState}
      initialData={initialData}
      initialError={initialError}
    />
  );
}
