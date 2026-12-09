/* ============================================================================
   Multi-source free 18+ video & proxy stream adapters.
   Supports Eporner, Pornhub, and RedTube with zero API keys required.
   Includes server-side thumbnail proxying and MP4 stream resolution so
   browsing and playback work without a client VPN.
   ========================================================================== */

export const PROVIDERS = [
  { id: 'all', label: 'All sources' },
  { id: 'eporner', label: 'Eporner' },
  { id: 'pornhub', label: 'Pornhub' },
  { id: 'redtube', label: 'RedTube' },
];

export const DEFAULT_SOURCE = 'all';

const PROVIDER_IDS = new Set(PROVIDERS.map((p) => p.id));

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export function normalizeSource(raw) {
  const s = String(raw || '').trim().toLowerCase();
  return PROVIDER_IDS.has(s) ? s : DEFAULT_SOURCE;
}

function fmtDuration(seconds) {
  const total = Number(seconds || 0);
  if (!Number.isFinite(total) || total <= 0) return '';
  const s = Math.floor(total % 60);
  const m = Math.floor((total / 60) % 60);
  const h = Math.floor(total / 3600);
  return h
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

function parseDurationStr(str) {
  if (!str || typeof str !== 'string') return 0;
  const parts = str.split(':').map((n) => Number(n));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function httpUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function isAllowedThumbHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  return (
    h === 'eporner.com' || h.endsWith('.eporner.com') ||
    h === 'phncdn.com' || h.endsWith('.phncdn.com') ||
    h === 'rdtcdn.com' || h.endsWith('.rdtcdn.com') ||
    h === 'pornhub.com' || h.endsWith('.pornhub.com') ||
    h === 'redtube.com' || h.endsWith('.redtube.com')
  );
}

function proxiedThumb(rawUrl) {
  const clean = httpUrl(rawUrl);
  if (!clean) return null;
  try {
    const u = new URL(clean);
    if (!isAllowedThumbHost(u.hostname)) return { local_url: clean };
    return { local_url: `/api/thumb?url=${encodeURIComponent(clean)}`, original_url: clean };
  } catch {
    return null;
  }
}

function withAutoplay(embedUrl, autoplay) {
  const clean = httpUrl(embedUrl);
  if (!clean || !autoplay) return clean;
  try {
    const u = new URL(clean);
    u.searchParams.set('autoplay', '1');
    return u.href;
  } catch {
    return clean;
  }
}

function embedCodeFor(src) {
  return `<iframe src="${src}" width="854" height="480"\n  style="border:0;max-width:100%;aspect-ratio:16/9"\n  allow="autoplay; fullscreen; picture-in-picture" allowfullscreen\n  referrerpolicy="strict-origin-when-cross-origin" title="Stay Healthy player"></iframe>`;
}

async function fetchJson(url, timeoutMs = 9000) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'en-US,en;q=0.9',
      'User-Agent': UA,
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status}`);
  }
  return res.json();
}

/* ============================================================================
   Provider 1: Eporner (free JSON API + proxied MP4 stream + iframe embed)
   ========================================================================== */
async function epornerList({ q, page, perPage, orderby, order, has4k }) {
  let epOrder = 'latest';
  if (orderby === 'views') epOrder = 'most-popular';
  else if (orderby === 'duration') epOrder = order === 'asc' ? 'shortest' : 'longest';
  else if (orderby === 'release_date') epOrder = 'latest';

  const queryTerm = q ? q : has4k ? '4k' : 'all';
  const params = new URLSearchParams({
    query: queryTerm,
    per_page: String(Math.min(perPage, 100)),
    page: String(page),
    thumbsize: 'big',
    order: epOrder,
    format: 'json',
  });
  if (has4k) params.set('lq', '0');

  const data = await fetchJson(`https://www.eporner.com/api/v2/video/search/?${params}`);
  const videos = Array.isArray(data.videos) ? data.videos : [];
  const total = Number(data.total_count || videos.length);
  const totalPages = Number(data.total_pages || Math.max(1, Math.ceil(total / perPage)));

  return {
    items: videos.map((v) => normalizeEporner(v)),
    pagination: {
      page,
      per_page: perPage,
      total,
      total_pages: totalPages,
      has_prev: page > 1,
      has_next: page < totalPages,
    },
  };
}

async function epornerGet(rawId, autoplay) {
  const params = new URLSearchParams({
    id: rawId,
    thumbsize: 'big',
    format: 'json',
  });
  const v = await fetchJson(`https://www.eporner.com/api/v2/video/id/?${params}`);
  if (!v || !v.id) throw new Error('Video not found on Eporner.');
  return normalizeEporner(v, autoplay);
}

async function epornerResolveStreams(rawId) {
  const embedPageUrl = `https://www.eporner.com/embed/${encodeURIComponent(rawId)}/`;
  const res = await fetch(embedPageUrl, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) return [];
  const html = await res.text();
  const vid = html.match(/EP\.video\.player\.vid\s*=\s*'([^']+)'/)?.[1] || rawId;
  const hash = html.match(/EP\.video\.player\.hash\s*=\s*'([^']+)'/)?.[1];
  if (!hash || hash.length < 32) return [];

  const h36 = [0, 8, 16, 24]
    .map((i) => parseInt(hash.slice(i, i + 8), 16).toString(36))
    .join('');

  const xhrRes = await fetch(
    `https://www.eporner.com/xhr/video/${encodeURIComponent(vid)}?hash=${encodeURIComponent(h36)}&domain=www.eporner.com&fallback=false&embed=true&supportedFormats=dash,mp4`,
    {
      headers: {
        'User-Agent': UA,
        Accept: 'application/json',
        Referer: embedPageUrl,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    }
  );
  if (!xhrRes.ok) return [];
  const data = await xhrRes.json();
  const mp4 = data && data.sources && data.sources.mp4;
  if (!mp4 || typeof mp4 !== 'object') return [];

  const out = [];
  for (const [label, info] of Object.entries(mp4)) {
    const src = httpUrl(info && info.src);
    if (!src) continue;
    const qLabel = String((info && info.labelShort) || label).trim();
    const num = parseInt(qLabel, 10) || 0;
    out.push({
      quality: qLabel,
      height: num,
      url: src,
      referer: 'https://www.eporner.com/',
      isDefault: Boolean(info && info.default),
    });
  }
  out.sort((a, b) => b.height - a.height);
  return out;
}

function normalizeEporner(v, autoplay = false) {
  const rawId = String(v.id || '');
  const id = `eporner:${rawId}`;
  const embedBase = httpUrl(v.embed) || `https://www.eporner.com/embed/${encodeURIComponent(rawId)}/`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const rawThumb = httpUrl(v.default_thumb && v.default_thumb.src) ||
    httpUrl(Array.isArray(v.thumbs) && v.thumbs[0] && v.thumbs[0].src);
  const tags = typeof v.keywords === 'string'
    ? v.keywords.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 12)
    : [];
  const durationSec = Number(v.length_sec || 0);
  const title = String(v.title || 'Untitled');

  return {
    id,
    raw_id: rawId,
    source: 'eporner',
    source_label: 'Eporner',
    title,
    description: tags.length ? `Tags: ${tags.slice(0, 6).join(', ')}` : '',
    poster: proxiedThumb(rawThumb),
    duration_seconds: durationSec,
    duration_formatted: v.length_min || fmtDuration(durationSec),
    views: Number(v.views || 0),
    release_date: v.added ? String(v.added).replace(' ', 'T') + 'Z' : '',
    has_4k: /\b4k\b|\buhd\b|2160p/i.test(title + ' ' + (v.keywords || '')),
    channel: { name: 'Eporner' },
    tags,
    embed_url: embedBase,
    playback_url: playbackUrl,
    playback_code: embedCodeFor(playbackUrl),
    proxy_playable: true,
  };
}

/* ============================================================================
   Provider 2: Pornhub Webmasters API (free JSON + proxied MP4 + iframe embed)
   ========================================================================== */
async function pornhubList({ q, page, perPage, orderby, order, has4k }) {
  let ordering = 'newest';
  if (orderby === 'views') ordering = 'mostviewed';
  else if (orderby === 'release_date') ordering = 'newest';

  const params = new URLSearchParams({
    thumbsize: 'large',
    ordering,
    page: String(page),
  });
  const term = q ? q : has4k ? '4k' : '';
  if (term) params.set('search', term);

  const data = await fetchJson(`https://www.pornhub.com/webmasters/search?${params}`);
  const rows = Array.isArray(data.videos) ? data.videos : [];
  let items = rows.map((v) => normalizePornhub(v));

  if (orderby === 'duration') {
    items.sort((a, b) => order === 'asc'
      ? a.duration_seconds - b.duration_seconds
      : b.duration_seconds - a.duration_seconds);
  } else if (orderby === 'title') {
    items.sort((a, b) => order === 'desc'
      ? b.title.localeCompare(a.title)
      : a.title.localeCompare(b.title));
  }

  items = items.slice(0, perPage);
  const hasMore = rows.length >= 20;

  return {
    items,
    pagination: {
      page,
      per_page: perPage,
      total: hasMore ? page * 30 + 3000 : (page - 1) * 30 + rows.length,
      total_pages: hasMore ? page + 100 : page,
      has_prev: page > 1,
      has_next: hasMore,
    },
  };
}

async function pornhubGet(rawId, autoplay) {
  const params = new URLSearchParams({
    id: rawId,
    thumbsize: 'large',
  });
  const data = await fetchJson(`https://www.pornhub.com/webmasters/video_by_id?${params}`);
  const v = data && data.video;
  if (!v || !v.video_id) throw new Error('Video not found on Pornhub.');
  return normalizePornhub(v, autoplay);
}

async function pornhubResolveStreams(rawId) {
  const embedPageUrl = `https://www.pornhub.com/embed/${encodeURIComponent(rawId)}`;
  const res = await fetch(embedPageUrl, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) return [];
  const cookies = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
    : '';
  const html = await res.text();
  const mp4Endpoint = html.match(/"format":"mp4","videoUrl":"([^"]+)"/)?.[1]?.replace(/\\\//g, '/');
  if (!mp4Endpoint) return [];

  const mediaRes = await fetch(mp4Endpoint, {
    headers: {
      'User-Agent': UA,
      Accept: 'application/json',
      Referer: embedPageUrl,
      ...(cookies ? { Cookie: cookies } : {}),
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
  });
  if (!mediaRes.ok) return [];
  const list = await mediaRes.json();
  if (!Array.isArray(list)) return [];

  const out = [];
  for (const item of list) {
    const src = httpUrl(item && item.videoUrl);
    if (!src) continue;
    const qStr = String(item.quality || item.height || 'MP4').trim();
    const qLabel = /^\d+$/.test(qStr) ? `${qStr}p` : qStr;
    const num = parseInt(qStr, 10) || 0;
    out.push({
      quality: qLabel,
      height: num,
      url: src,
      referer: 'https://www.pornhub.com/',
      isDefault: Boolean(item.defaultQuality),
    });
  }
  out.sort((a, b) => b.height - a.height);
  return out;
}

function normalizePornhub(v, autoplay = false) {
  const rawId = String(v.video_id || v.id || '');
  const id = `pornhub:${rawId}`;
  const embedBase = `https://www.pornhub.com/embed/${encodeURIComponent(rawId)}`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const rawThumb = httpUrl(v.default_thumb) || httpUrl(v.thumb) ||
    httpUrl(Array.isArray(v.thumbs) && v.thumbs[0] && v.thumbs[0].src);
  const durationSec = parseDurationStr(v.duration);
  const title = String(v.title || 'Untitled');
  const tagList = Array.isArray(v.tags)
    ? v.tags.map((t) => (typeof t === 'string' ? t : t?.tag_name || '')).filter(Boolean)
    : [];
  const catList = Array.isArray(v.categories)
    ? v.categories.map((c) => (typeof c === 'string' ? c : c?.category || '')).filter(Boolean)
    : [];
  const performers = Array.isArray(v.pornstars)
    ? v.pornstars.map((p) => (typeof p === 'string' ? p : p?.pornstar_name || '')).filter(Boolean)
    : [];
  const tags = [...new Set([...tagList, ...catList])].slice(0, 12);

  return {
    id,
    raw_id: rawId,
    source: 'pornhub',
    source_label: 'Pornhub',
    title,
    description: performers.length ? `Performers: ${performers.join(', ')}` : '',
    poster: proxiedThumb(rawThumb),
    duration_seconds: durationSec,
    duration_formatted: v.duration || fmtDuration(durationSec),
    views: Number(v.views || 0),
    release_date: v.publish_date ? String(v.publish_date).replace(' ', 'T') + 'Z' : '',
    has_4k: /\b4k\b|\buhd\b|2160p/i.test(title),
    channel: { name: 'Pornhub' },
    tags,
    embed_url: embedBase,
    playback_url: playbackUrl,
    playback_code: embedCodeFor(playbackUrl),
    proxy_playable: true,
  };
}

/* ============================================================================
   Provider 3: RedTube (free JSON API + iframe embed)
   ========================================================================== */
async function redtubeList({ q, page, perPage, orderby }) {
  const params = new URLSearchParams({
    data: 'redtube.Videos.searchVideos',
    output: 'json',
    thumbsize: 'big',
    page: String(page),
    ordering: orderby === 'views' ? 'mostviewed' : 'newest',
  });
  if (q) {
    const tag = q.trim().toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9_-]/g, '');
    if (tag) params.append('tags[]', tag);
  }

  const data = await fetchJson(`https://api.redtube.com/?${params}`);
  const rows = Array.isArray(data.videos) ? data.videos : [];
  const items = rows.map((row) => normalizeRedtube(row.video || row)).slice(0, perPage);
  const total = Number(data.count || items.length);
  const totalPages = Math.max(1, Math.ceil(total / 20));

  return {
    items,
    pagination: {
      page,
      per_page: perPage,
      total,
      total_pages: totalPages,
      has_prev: page > 1,
      has_next: page < totalPages && rows.length > 0,
    },
  };
}

async function redtubeGet(rawId, autoplay) {
  const params = new URLSearchParams({
    data: 'redtube.Videos.getVideoById',
    video_id: rawId,
    output: 'json',
    thumbsize: 'big',
  });
  const data = await fetchJson(`https://api.redtube.com/?${params}`);
  const v = data && data.video;
  if (!v || !v.video_id) throw new Error('Video not found on RedTube.');
  return normalizeRedtube(v, autoplay);
}

function normalizeRedtube(v, autoplay = false) {
  const rawId = String(v.video_id || v.id || '');
  const id = `redtube:${rawId}`;
  const embedBase = httpUrl(v.embed_url) || `https://embed.redtube.com/?id=${encodeURIComponent(rawId)}`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const rawThumb = httpUrl(v.default_thumb) || httpUrl(v.thumb) ||
    httpUrl(Array.isArray(v.thumbs) && v.thumbs[0] && v.thumbs[0].src);
  const durationSec = parseDurationStr(v.duration);
  const tags = Array.isArray(v.tags)
    ? v.tags.map((t) => (typeof t === 'string' ? t : t?.tag_name || '')).filter(Boolean).slice(0, 12)
    : [];

  return {
    id,
    raw_id: rawId,
    source: 'redtube',
    source_label: 'RedTube',
    title: String(v.title || 'Untitled'),
    description: '',
    poster: proxiedThumb(rawThumb),
    duration_seconds: durationSec,
    duration_formatted: v.duration || fmtDuration(durationSec),
    views: Number(v.views || 0),
    release_date: v.publish_date ? String(v.publish_date).replace(' ', 'T') + 'Z' : '',
    has_4k: /\b4k\b|\buhd\b/i.test(String(v.title || '')),
    channel: { name: 'RedTube' },
    tags,
    embed_url: embedBase,
    playback_url: playbackUrl,
    playback_code: embedCodeFor(playbackUrl),
    proxy_playable: false,
  };
}

/* ============================================================================
   Stream resolution cache (for fast seeking with HTTP Range requests)
   ========================================================================== */
const streamCache = new Map();
const STREAM_TTL_MS = 15 * 60 * 1000;

export function invalidateStreamCache(id) {
  streamCache.delete(id);
}

export async function resolveVideoStreams(encodedId, { sourceHint = '', forceRefresh = false } = {}) {
  const parsed = parseVideoId(encodedId, sourceHint);
  if (!parsed) return [];
  const cacheKey = `${parsed.source}:${parsed.rawId}`;

  if (!forceRefresh) {
    const cached = streamCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.streams;
    }
  }

  let streams = [];
  try {
    if (parsed.source === 'eporner') streams = await epornerResolveStreams(parsed.rawId);
    else if (parsed.source === 'pornhub') streams = await pornhubResolveStreams(parsed.rawId);
  } catch {
    streams = [];
  }

  if (streams.length) {
    if (streamCache.size >= 200) {
      const oldestKey = streamCache.keys().next().value;
      if (oldestKey) streamCache.delete(oldestKey);
    }
    streamCache.set(cacheKey, { streams, expiresAt: Date.now() + STREAM_TTL_MS });
  }
  return streams;
}

/* ============================================================================
   Unified Dispatcher (single source or merged "all")
   ========================================================================== */
const ADAPTERS = {
  eporner: { list: epornerList, get: epornerGet },
  pornhub: { list: pornhubList, get: pornhubGet },
  redtube: { list: redtubeList, get: redtubeGet },
};

function parseVideoId(encodedId, sourceHint = '') {
  const decoded = decodeURIComponent(String(encodedId || '')).trim();
  if (!decoded) return null;

  let source = normalizeSource(sourceHint);
  let rawId = decoded;
  const colonIdx = decoded.indexOf(':');
  if (colonIdx > 0) {
    const prefix = decoded.slice(0, colonIdx).toLowerCase();
    if (ADAPTERS[prefix]) {
      source = prefix;
      rawId = decoded.slice(colonIdx + 1);
    }
  }
  if (!ADAPTERS[source] || !rawId) return null;
  return { source, rawId };
}

export async function listVideos({
  source = DEFAULT_SOURCE,
  q = '',
  page = 1,
  perPage = 24,
  orderby = 'release_date',
  order = 'desc',
  has4k = false,
} = {}) {
  const src = normalizeSource(source);

  if (src !== 'all' && ADAPTERS[src]) {
    try {
      const result = await ADAPTERS[src].list({ q, page, perPage, orderby, order, has4k });
      return { status: 200, body: result };
    } catch (err) {
      return {
        status: 502,
        body: {
          error: `${src} could not be reached (${err.message || 'network error'}). Try another source or retry.`,
          code: 'PROVIDER_UNREACHABLE',
        },
      };
    }
  }

  // "all" — prioritize Eporner + Pornhub (full proxy thumbnails + proxy playback), plus RedTube
  const activeProviders = has4k ? ['eporner', 'pornhub'] : ['eporner', 'pornhub', 'redtube'];
  const sliceCount = Math.max(8, Math.ceil(perPage / activeProviders.length) + 2);

  const settled = await Promise.allSettled(
    activeProviders.map((id) =>
      ADAPTERS[id].list({ q, page, perPage: sliceCount, orderby, order, has4k })
    )
  );

  const buckets = [];
  let totalCombined = 0;
  let maxPages = 1;
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value && Array.isArray(res.value.items) && res.value.items.length) {
      buckets.push(res.value.items);
      totalCombined += Number(res.value.pagination?.total || res.value.items.length);
      maxPages = Math.max(maxPages, Number(res.value.pagination?.total_pages || 1));
    }
  }

  if (!buckets.length) {
    return {
      status: 200,
      body: {
        items: [],
        pagination: { page, per_page: perPage, total: 0, total_pages: 1, has_prev: page > 1, has_next: false },
      },
    };
  }

  const merged = [];
  let idx = 0;
  while (merged.length < perPage) {
    let added = false;
    for (const bucket of buckets) {
      if (idx < bucket.length) {
        merged.push(bucket[idx]);
        added = true;
        if (merged.length >= perPage) break;
      }
    }
    if (!added) break;
    idx++;
  }

  if (orderby === 'views') merged.sort((a, b) => b.views - a.views);
  else if (orderby === 'duration') {
    merged.sort((a, b) => order === 'asc'
      ? a.duration_seconds - b.duration_seconds
      : b.duration_seconds - a.duration_seconds);
  } else if (orderby === 'title') {
    merged.sort((a, b) => order === 'desc'
      ? b.title.localeCompare(a.title)
      : a.title.localeCompare(b.title));
  }

  return {
    status: 200,
    body: {
      items: merged,
      pagination: {
        page,
        per_page: perPage,
        total: totalCombined,
        total_pages: maxPages,
        has_prev: page > 1,
        has_next: page < maxPages,
      },
    },
  };
}

export async function getVideoPlayer(encodedId, { sourceHint = '', autoplay = false } = {}) {
  const parsed = parseVideoId(encodedId, sourceHint);
  if (!parsed) {
    return { status: 400, body: { error: 'Video id is required.', code: 'INVALID_ID' } };
  }

  try {
    const [video, streams] = await Promise.all([
      ADAPTERS[parsed.source].get(parsed.rawId, autoplay),
      resolveVideoStreams(`${parsed.source}:${parsed.rawId}`),
    ]);

    const fullId = `${parsed.source}:${parsed.rawId}`;
    const proxyStreams = streams.map((s) => ({
      quality: s.quality,
      url: `/api/stream/${encodeURIComponent(fullId)}?q=${encodeURIComponent(s.quality)}`,
    }));

    return {
      status: 200,
      body: {
        ...video,
        stream_url: proxyStreams.length ? proxyStreams[0].url : null,
        streams: proxyStreams,
      },
    };
  } catch (err) {
    return {
      status: 502,
      body: { error: err.message || 'Could not load video details.', code: 'PROVIDER_ERROR' },
    };
  }
}

export async function getStats(source = DEFAULT_SOURCE) {
  const src = normalizeSource(source);
  try {
    const res = await listVideos({ source: src, page: 1, perPage: 1 });
    const total = Number(res.body?.pagination?.total || 0);
    return {
      status: 200,
      body: {
        total_videos: total,
        taxonomy_counts: {
          channels: src === 'all' ? 3 : 1,
          networks: 3,
          actors: 0,
        },
        source: src,
      },
    };
  } catch {
    return {
      status: 200,
      body: {
        total_videos: 0,
        taxonomy_counts: { channels: 3, networks: 3, actors: 0 },
        source: src,
      },
    };
  }
}

export const jsonNoStore = (body, status = 200, extra = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extra },
  });

export function proxyJson(result, successCacheControl = 'no-store') {
  const headers = { ...(result.headers || {}) };
  headers['Cache-Control'] = result.status === 200 ? successCacheControl : 'no-store';
  return jsonNoStore(result.body, result.status, headers);
}
