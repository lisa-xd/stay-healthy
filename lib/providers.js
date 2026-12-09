/* ============================================================================
   Multi-source free video & embed player adapters.
   Supports Eporner, RedTube, Dailymotion, PeerTube, and Internet Archive
   with zero API keys required.
   ========================================================================== */

export const PROVIDERS = [
  { id: 'all', label: 'All sources' },
  { id: 'eporner', label: 'Eporner' },
  { id: 'redtube', label: 'RedTube' },
  { id: 'dailymotion', label: 'Dailymotion' },
  { id: 'peertube', label: 'PeerTube' },
  { id: 'archive', label: 'Internet Archive' },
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

function stripHtml(text) {
  if (!text || typeof text !== 'string') return '';
  return text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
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
   Provider 1: Eporner (free JSON API + free iframe embed)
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

function normalizeEporner(v, autoplay = false) {
  const rawId = String(v.id || '');
  const embedBase = httpUrl(v.embed) || `https://www.eporner.com/embed/${encodeURIComponent(rawId)}/`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const thumb = httpUrl(v.default_thumb && v.default_thumb.src) ||
    httpUrl(Array.isArray(v.thumbs) && v.thumbs[0] && v.thumbs[0].src);
  const tags = typeof v.keywords === 'string'
    ? v.keywords.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 12)
    : [];
  const durationSec = Number(v.length_sec || 0);
  const title = String(v.title || 'Untitled');

  return {
    id: `eporner:${rawId}`,
    raw_id: rawId,
    source: 'eporner',
    source_label: 'Eporner',
    title,
    description: tags.length ? `Tags: ${tags.slice(0, 6).join(', ')}` : '',
    poster: thumb ? { local_url: thumb } : null,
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
  };
}

/* ============================================================================
   Provider 2: RedTube (free JSON API + free iframe embed)
   ========================================================================== */
async function redtubeList({ q, page, perPage, orderby }) {
  const params = new URLSearchParams({
    data: 'redtube.Videos.searchVideos',
    output: 'json',
    thumbsize: 'big',
    page: String(page),
  });
  if (orderby === 'views') {
    params.set('ordering', 'mostviewed');
  } else {
    params.set('ordering', 'newest');
  }
  if (q) {
    // RedTube's current endpoint returns empty on free-text `search=`, while `tags[]=` works reliably.
    const tag = q.trim().toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9_-]/g, '');
    if (tag) params.append('tags[]', tag);
  }

  const data = await fetchJson(`https://api.redtube.com/?${params}`);
  const rows = Array.isArray(data.videos) ? data.videos : [];
  let items = rows.map((row) => normalizeRedtube(row.video || row)).slice(0, perPage);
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
  const embedBase = httpUrl(v.embed_url) || `https://embed.redtube.com/?id=${encodeURIComponent(rawId)}`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const thumb = httpUrl(v.default_thumb) || httpUrl(v.thumb) ||
    httpUrl(Array.isArray(v.thumbs) && v.thumbs[0] && v.thumbs[0].src);
  const durationSec = parseDurationStr(v.duration);
  const tags = Array.isArray(v.tags)
    ? v.tags.map((t) => (typeof t === 'string' ? t : t?.tag_name || '')).filter(Boolean).slice(0, 12)
    : [];

  return {
    id: `redtube:${rawId}`,
    raw_id: rawId,
    source: 'redtube',
    source_label: 'RedTube',
    title: String(v.title || 'Untitled'),
    description: '',
    poster: thumb ? { local_url: thumb } : null,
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
  };
}

/* ============================================================================
   Provider 3: Dailymotion (free public REST API + official embed player)
   ========================================================================== */
async function dailymotionList({ q, page, perPage, orderby }) {
  let sort = 'recent';
  if (orderby === 'views') sort = 'visited';
  else if (orderby === 'release_date') sort = 'recent';

  const params = new URLSearchParams({
    fields: 'id,title,description,thumbnail_720_url,duration,views_total,created_time,tags,owner.screenname,embed_url',
    limit: String(Math.min(perPage, 50)),
    page: String(page),
    sort,
  });
  if (q) params.set('search', q);

  const data = await fetchJson(`https://api.dailymotion.com/videos?${params}`);
  const list = Array.isArray(data.list) ? data.list : [];
  let items = list.map((v) => normalizeDailymotion(v));
  if (orderby === 'duration') {
    items.sort((a, b) => b.duration_seconds - a.duration_seconds);
  }
  const total = Number(data.total || items.length);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    items,
    pagination: {
      page,
      per_page: perPage,
      total,
      total_pages: totalPages,
      has_prev: page > 1,
      has_next: Boolean(data.has_more),
    },
  };
}

async function dailymotionGet(rawId, autoplay) {
  const params = new URLSearchParams({
    fields: 'id,title,description,thumbnail_720_url,duration,views_total,created_time,tags,owner.screenname,embed_url',
  });
  const v = await fetchJson(`https://api.dailymotion.com/video/${encodeURIComponent(rawId)}?${params}`);
  if (!v || !v.id) throw new Error('Video not found on Dailymotion.');
  return normalizeDailymotion(v, autoplay);
}

function normalizeDailymotion(v, autoplay = false) {
  const rawId = String(v.id || '');
  const embedBase = httpUrl(v.embed_url) || `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(rawId)}`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const thumb = httpUrl(v.thumbnail_720_url);
  const durationSec = Number(v.duration || 0);
  const createdMs = Number(v.created_time || 0) * 1000;
  const dateStr = createdMs > 0 && createdMs < Date.now() + 86400000 * 365
    ? new Date(createdMs).toISOString()
    : '';
  const channelName = v['owner.screenname'] || (v.owner && v.owner.screenname) || 'Dailymotion';

  return {
    id: `dailymotion:${rawId}`,
    raw_id: rawId,
    source: 'dailymotion',
    source_label: 'Dailymotion',
    title: String(v.title || 'Untitled'),
    description: stripHtml(v.description),
    poster: thumb ? { local_url: thumb } : null,
    duration_seconds: durationSec,
    duration_formatted: fmtDuration(durationSec),
    views: Number(v.views_total || 0),
    release_date: dateStr,
    has_4k: false,
    channel: { name: `Dailymotion · ${channelName}` },
    tags: Array.isArray(v.tags) ? v.tags.slice(0, 10) : [],
    embed_url: embedBase,
    playback_url: playbackUrl,
    playback_code: embedCodeFor(playbackUrl),
  };
}

/* ============================================================================
   Provider 4: PeerTube (framatube.org federated REST API + embed player)
   ========================================================================== */
const PEERTUBE_HOST = 'https://framatube.org';

async function peertubeList({ q, page, perPage, orderby, order }) {
  let ptSort = '-publishedAt';
  if (orderby === 'views') ptSort = '-views';
  else if (orderby === 'duration') ptSort = order === 'asc' ? 'duration' : '-duration';
  else if (orderby === 'title') ptSort = order === 'desc' ? '-name' : 'name';
  else if (orderby === 'release_date') ptSort = order === 'asc' ? 'publishedAt' : '-publishedAt';

  const start = (page - 1) * perPage;
  const params = new URLSearchParams({
    count: String(Math.min(perPage, 50)),
    start: String(start),
    sort: ptSort,
  });
  let endpoint = `${PEERTUBE_HOST}/api/v1/videos?${params}`;
  if (q) {
    params.set('search', q);
    endpoint = `${PEERTUBE_HOST}/api/v1/search/videos?${params}`;
  }

  const data = await fetchJson(endpoint);
  const rows = Array.isArray(data.data) ? data.data : [];
  const total = Number(data.total || rows.length);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    items: rows.map((v) => normalizePeertube(v)),
    pagination: {
      page,
      per_page: perPage,
      total,
      total_pages: totalPages,
      has_prev: page > 1,
      has_next: start + rows.length < total,
    },
  };
}

async function peertubeGet(rawId, autoplay) {
  const v = await fetchJson(`${PEERTUBE_HOST}/api/v1/videos/${encodeURIComponent(rawId)}`);
  if (!v || (!v.uuid && !v.id)) throw new Error('Video not found on PeerTube.');
  return normalizePeertube(v, autoplay);
}

function normalizePeertube(v, autoplay = false) {
  const rawId = String(v.uuid || v.shortUUID || v.id || '');
  const embedBase = v.embedPath
    ? `${PEERTUBE_HOST}${v.embedPath}`
    : `${PEERTUBE_HOST}/videos/embed/${encodeURIComponent(rawId)}`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const thumbRel = v.previewPath || v.thumbnailPath || '';
  const thumb = thumbRel ? httpUrl(`${PEERTUBE_HOST}${thumbRel}`) : '';
  const durationSec = Number(v.duration || 0);
  const chName = (v.channel && (v.channel.displayName || v.channel.name)) || 'PeerTube';

  return {
    id: `peertube:${rawId}`,
    raw_id: rawId,
    source: 'peertube',
    source_label: 'PeerTube',
    title: String(v.name || 'Untitled'),
    description: stripHtml(v.description || v.truncatedDescription || ''),
    poster: thumb ? { local_url: thumb } : null,
    duration_seconds: durationSec,
    duration_formatted: fmtDuration(durationSec),
    views: Number(v.views || 0),
    release_date: v.publishedAt || v.createdAt || '',
    has_4k: false,
    channel: { name: `PeerTube · ${chName}` },
    tags: Array.isArray(v.tags) ? v.tags.slice(0, 10) : [],
    embed_url: embedBase,
    playback_url: playbackUrl,
    playback_code: embedCodeFor(playbackUrl),
  };
}

/* ============================================================================
   Provider 5: Internet Archive (free public JSON API + embed player)
   ========================================================================== */
async function archiveList({ q, page, perPage, orderby, order }) {
  const arQuery = q
    ? `mediatype:movies AND (${q.replace(/[()":]/g, ' ')})`
    : 'mediatype:movies AND (collection:feature_films OR collection:classic_tv OR collection:prelinger OR collection:animationandcartoons)';

  let arSort = 'downloads desc';
  if (orderby === 'release_date') arSort = order === 'asc' ? 'publicdate asc' : 'publicdate desc';
  else if (orderby === 'title') arSort = order === 'desc' ? 'titleSorter desc' : 'titleSorter asc';
  else if (orderby === 'views') arSort = 'downloads desc';

  const params = new URLSearchParams({
    q: arQuery,
    'fl[]': 'identifier',
    rows: String(Math.min(perPage, 50)),
    page: String(page),
    output: 'json',
  });
  params.append('fl[]', 'title');
  params.append('fl[]', 'downloads');
  params.append('fl[]', 'description');
  params.append('fl[]', 'date');
  params.append('fl[]', 'subject');
  params.append('sort[]', arSort);

  const data = await fetchJson(`https://archive.org/advancedsearch.php?${params}`, 11000);
  const resp = (data && data.response) || {};
  const docs = Array.isArray(resp.docs) ? resp.docs : [];
  const total = Number(resp.numFound || docs.length);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    items: docs.map((d) => normalizeArchive(d)),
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

async function archiveGet(rawId, autoplay) {
  const data = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(rawId)}`, 11000);
  const meta = (data && data.metadata) || {};
  if (!meta.identifier) {
    return normalizeArchive({ identifier: rawId, title: rawId }, autoplay);
  }
  return normalizeArchive(meta, autoplay);
}

function normalizeArchive(d, autoplay = false) {
  const rawId = String(d.identifier || '');
  const embedBase = `https://archive.org/embed/${encodeURIComponent(rawId)}`;
  const playbackUrl = withAutoplay(embedBase, autoplay);
  const thumb = `https://archive.org/services/img/${encodeURIComponent(rawId)}`;
  const title = Array.isArray(d.title) ? d.title[0] : (d.title || rawId);
  const descRaw = Array.isArray(d.description) ? d.description[0] : (d.description || '');
  const subj = Array.isArray(d.subject)
    ? d.subject
    : typeof d.subject === 'string'
      ? d.subject.split(/[;,]/).map((s) => s.trim()).filter(Boolean)
      : [];

  return {
    id: `archive:${rawId}`,
    raw_id: rawId,
    source: 'archive',
    source_label: 'Archive.org',
    title: String(title || 'Untitled'),
    description: stripHtml(String(descRaw || '')),
    poster: { local_url: thumb },
    duration_seconds: 0,
    duration_formatted: '',
    views: Number(d.downloads || 0),
    release_date: d.date ? String(d.date) : '',
    has_4k: false,
    channel: { name: 'Internet Archive' },
    tags: subj.slice(0, 10),
    embed_url: embedBase,
    playback_url: playbackUrl,
    playback_code: embedCodeFor(playbackUrl),
  };
}

/* ============================================================================
   Unified Dispatcher (single source or merged "all")
   ========================================================================== */
const ADAPTERS = {
  eporner: { list: epornerList, get: epornerGet },
  redtube: { list: redtubeList, get: redtubeGet },
  dailymotion: { list: dailymotionList, get: dailymotionGet },
  peertube: { list: peertubeList, get: peertubeGet },
  archive: { list: archiveList, get: archiveGet },
};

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

  // "all" — query every provider in parallel and interleave results
  const activeProviders = has4k
    ? ['eporner', 'dailymotion', 'peertube']
    : ['eporner', 'redtube', 'dailymotion', 'peertube', 'archive'];
  const sliceCount = Math.max(5, Math.ceil(perPage / activeProviders.length) + 1);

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

  // Interleave items cleanly across providers so all sources appear together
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
  const decoded = decodeURIComponent(String(encodedId || '')).trim();
  if (!decoded) {
    return { status: 400, body: { error: 'Video id is required.', code: 'INVALID_ID' } };
  }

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

  if (!ADAPTERS[source]) {
    return { status: 400, body: { error: 'Unknown video source.', code: 'INVALID_SOURCE' } };
  }

  try {
    const video = await ADAPTERS[source].get(rawId, autoplay);
    return { status: 200, body: video };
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
          channels: src === 'all' ? 5 : 1,
          networks: 5,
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
        taxonomy_counts: { channels: 5, networks: 5, actors: 0 },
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
