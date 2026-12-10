import { resolveVideoStreams, invalidateStreamCache } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function pickStream(streams, quality) {
  if (!streams.length) return null;
  if (quality) {
    const match = streams.find((s) => s.quality.toLowerCase() === quality.toLowerCase());
    if (match) return match;
  }
  return streams.find((s) => s.isDefault) || streams[0];
}

async function openUpstream(stream, rangeHeader, clientSignal) {
  const headers = {
    'User-Agent': UA,
    Accept: '*/*',
    ...(stream.referer ? { Referer: stream.referer } : {}),
  };
  if (rangeHeader) headers.Range = rangeHeader;

  const controller = new AbortController();
  const connectTimer = setTimeout(() => controller.abort(), 15000);
  const onClientAbort = () => controller.abort();
  if (clientSignal) {
    if (clientSignal.aborted) controller.abort();
    else clientSignal.addEventListener('abort', onClientAbort, { once: true });
  }

  try {
    const res = await fetch(stream.url, {
      headers,
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(connectTimer);
    return res;
  } catch (err) {
    clearTimeout(connectTimer);
    throw err;
  }
}

export async function GET(req, { params }) {
  const id = decodeURIComponent(String(params.id || '')).trim();
  const quality = (req.nextUrl.searchParams.get('q') || '').trim();
  const rangeHeader = req.headers.get('range');

  let streams = await resolveVideoStreams(id);
  let chosen = pickStream(streams, quality);
  if (!chosen) {
    return new Response('Stream unavailable for this video', { status: 404 });
  }

  try {
    let upstream = await openUpstream(chosen, rangeHeader, req.signal);

    // Retry once with freshly resolved signed URL if cached URL expired
    if (upstream.status === 403 || upstream.status === 410) {
      await upstream.body?.cancel();
      invalidateStreamCache(id);
      streams = await resolveVideoStreams(id, { forceRefresh: true });
      chosen = pickStream(streams, quality);
      if (!chosen) return new Response('Stream expired', { status: 410 });
      upstream = await openUpstream(chosen, rangeHeader, req.signal);
    }

    if (!upstream.ok && upstream.status !== 206) {
      await upstream.body?.cancel();
      return new Response('Upstream stream error', { status: 502 });
    }

    const outHeaders = new Headers();
    outHeaders.set('Content-Type', upstream.headers.get('content-type') || 'video/mp4');
    outHeaders.set('Accept-Ranges', 'bytes');
    outHeaders.set('Cache-Control', 'no-store');
    const len = upstream.headers.get('content-length');
    if (len) outHeaders.set('Content-Length', len);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) outHeaders.set('Content-Range', contentRange);

    return new Response(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch {
    return new Response('Stream proxy error', { status: 502 });
  }
}
