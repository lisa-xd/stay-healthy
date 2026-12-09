import { isAllowedThumbHost } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function refererFor(hostname) {
  const h = hostname.toLowerCase();
  if (h.endsWith('eporner.com')) return 'https://www.eporner.com/';
  if (h.endsWith('phncdn.com') || h.endsWith('pornhub.com')) return 'https://www.pornhub.com/';
  if (h.endsWith('rdtcdn.com') || h.endsWith('redtube.com')) return 'https://www.redtube.com/';
  return '';
}

export async function GET(req) {
  const raw = req.nextUrl.searchParams.get('url') || '';
  let target;
  try {
    target = new URL(raw);
  } catch {
    return new Response('Invalid URL', { status: 400 });
  }

  if (!['http:', 'https:'].includes(target.protocol) || !isAllowedThumbHost(target.hostname)) {
    return new Response('Forbidden host', { status: 403 });
  }

  try {
    const referer = refererFor(target.hostname);
    const upstream = await fetch(target.href, {
      headers: {
        'User-Agent': UA,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        ...(referer ? { Referer: referer } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok || !contentType.startsWith('image/')) {
      await upstream.body?.cancel();
      return new Response('Thumbnail unavailable', { status: 404 });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch {
    return new Response('Thumbnail fetch failed', { status: 502 });
  }
}
