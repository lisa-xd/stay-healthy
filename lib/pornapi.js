/* ============================================================================
   Shared PornAPI helpers — used ONLY in server route handlers (never shipped
   to the browser). The API key lives in process.env and stays on the server.
   ========================================================================== */

const DEFAULT_API_BASE = 'https://pornapi.sbs/wp-json/video-library/v1';
const DEFAULT_EMBED_BASE = 'https://pornapi.sbs/';

export const API_BASE = ((process.env.PORNAPI_BASE || '').trim() || DEFAULT_API_BASE).replace(/\/+$/, '');
export const EMBED_BASE = (process.env.EMBED_BASE || '').trim() || DEFAULT_EMBED_BASE;

/** Return a usable key without ever exposing it to the client. */
export function apiKey() {
  let key = (process.env.PORNAPI_KEY || '').trim();
  // People often paste the whole header value into environment variables.
  key = key.replace(/^Bearer\s+/i, '').trim();
  return key;
}

export function keyConfigured() {
  const key = apiKey();
  if (!key) return false;
  // Ignore the common values copied from example/env templates.
  return !/^(replace_.*|your[_-].*key.*|change_?me|example.*)$/i.test(key);
}

/* ---------- per-endpoint query whitelists (the documented parameters) ---------- */
export const ALLOWED = {
  '/videos': ['page', 'per_page', 'q', 'tag', 'channel', 'network', 'actor', 'released_after',
              'released_before', 'has_4k', 'updated_after', 'include', 'orderby', 'order', 'view'],
  '/search': ['q', 'page', 'per_page'],
  '/taxonomies': ['include', 'limit', 'orderby', 'order'],
  '/tags': ['page', 'per_page', 'q', 'orderby', 'order'],
  '/channels': ['page', 'per_page', 'q', 'orderby', 'order'],
  '/networks': ['page', 'per_page', 'q', 'orderby', 'order'],
  '/actors': ['page', 'per_page', 'q', 'orderby', 'order'],
  '/stats': [],
};

/* ---------- player / embed URL builder ---------- */
export function embedUrlFor(id, { autoplay = false } = {}) {
  const base = EMBED_BASE.endsWith('/') ? EMBED_BASE : EMBED_BASE + '/';
  const q = new URLSearchParams();
  q.set('vl_embed', String(id));
  if (process.env.EMBED_APP_ID) q.set('app', process.env.EMBED_APP_ID);
  if (autoplay) q.set('autoplay', '1');
  return base + '?' + q.toString();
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

function playbackUrlFor(video, autoplay) {
  // The provider already returns the correct app/domain-specific embed URL.
  // Prefer it over rebuilding one, while still supporting autoplay.
  const provided = httpUrl(video.embed_url);
  if (!provided) return embedUrlFor(video.id, { autoplay });
  try {
    const url = new URL(provided);
    if (autoplay) url.searchParams.set('autoplay', '1');
    return url.href;
  } catch {
    return embedUrlFor(video.id, { autoplay });
  }
}

function absolutePoster(poster) {
  if (!poster || typeof poster !== 'object') return poster;
  const value = poster.local_url || poster.url;
  if (!value || typeof value !== 'string' || httpUrl(value)) return poster;
  try {
    const origin = new URL(API_BASE).origin;
    return { ...poster, local_url: new URL(value, origin).href };
  } catch {
    return poster;
  }
}

export function embedCodeFor(id, autoplay = false) {
  return `<iframe src="${embedUrlFor(id, { autoplay })}" width="854" height="480"\n  style="border:0;max-width:100%;aspect-ratio:16/9"\n  allow="autoplay; fullscreen; picture-in-picture" allowfullscreen\n  referrerpolicy="strict-origin-when-cross-origin" title="Stay Healthy player"></iframe>`;
}

export function withEmbeds(payload, autoplay = false) {
  if (!payload || typeof payload !== 'object') return payload;
  if (Array.isArray(payload.items)) {
    payload.items = payload.items.map((video) => {
      if (!video || video.id == null) return video;
      return {
        ...video,
        poster: absolutePoster(video.poster),
        playback_url: playbackUrlFor(video, autoplay),
      };
    });
  } else if (payload.id != null) {
    payload.poster = absolutePoster(payload.poster);
    payload.playback_url = playbackUrlFor(payload, autoplay);
    payload.playback_code = embedCodeFor(payload.id, autoplay);
  }
  return payload;
}

/* ---------- upstream GET with cache + clean error mapping ---------- */
function deploymentOrigin() {
  const configured = process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || process.env.VERCEL_URL;
  if (!configured) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(configured) ? configured : 'https://' + configured;
    const origin = new URL(withProtocol).origin;
    return ['http:', 'https:'].includes(new URL(origin).protocol) ? origin : '';
  } catch {
    return '';
  }
}

function upstreamHeaders(key) {
  const headers = {
    Accept: 'application/json',
    'Accept-Language': 'en-US,en;q=0.9',
    // Some providers reject the default undici user agent as automated traffic.
    'User-Agent': 'StayHealthy/2.0',
    Authorization: `Bearer ${key}`,
    'X-VL-Key': key,
  };
  const origin = deploymentOrigin();
  if (origin) {
    headers.Origin = origin;
    headers.Referer = origin + '/';
  }
  return headers;
}

function responsePreview(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
}

function upstreamMessage(json, text, status) {
  const message = json && (json.message || json.error || json.code);
  if (typeof message === 'string' && message.trim()) return message.trim();
  if (message && typeof message === 'object') {
    const first = Object.values(message).find((value) => typeof value === 'string' && value.trim());
    if (first) return first.trim();
  }
  const preview = responsePreview(text);
  if (preview) return `Catalogue provider HTTP ${status}: ${preview}`;
  return `The catalogue provider returned HTTP ${status}.`;
}

export async function upstreamGet(pathname, query = {}, { autoplay = false } = {}) {
  const key = apiKey();
  if (!keyConfigured()) {
    return {
      status: 503,
      body: { error: 'PORNAPI_KEY is not configured on the server.', code: 'KEY_NOT_CONFIGURED' },
    };
  }

  const qs = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') qs.set(name, String(value));
  }
  const url = `${API_BASE}${pathname}${qs.toString() ? '?' + qs.toString() : ''}`;

  try {
    const headers = upstreamHeaders(key);
    let res = await fetch(url, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });

    // A few WordPress hosts reject the Authorization header before PHP runs.
    // PornAPI also documents X-VL-Key, so retry once with that header only.
    if (res.status === 403) {
      await res.body?.cancel();
      const headerOnly = { ...headers };
      delete headerOnly.Authorization;
      res = await fetch(url, {
        headers: headerOnly,
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      });
    }

    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-JSON error page */ }

    if (!res.ok) {
      const redact = (value) => value.split(key).join('[redacted]');
      const detail = redact(responsePreview(text));
      return {
        status: res.status,
        body: {
          error: redact(upstreamMessage(json, text, res.status)),
          code: res.status === 403 ? 'UPSTREAM_FORBIDDEN' : (json && json.code) || 'UPSTREAM_ERROR',
          ...(detail ? { detail } : {}),
        },
      };
    }

    if (!json || typeof json !== 'object') {
      return {
        status: 502,
        body: { error: 'The catalogue provider returned an invalid JSON response.', code: 'INVALID_UPSTREAM_RESPONSE' },
      };
    }

    return { status: 200, body: withEmbeds(json, autoplay) };
  } catch (err) {
    const timeout = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      status: timeout ? 504 : 502,
      body: {
        error: timeout
          ? 'The catalogue timed out. Try again in a moment.'
          : 'The catalogue could not be reached. Check the server network and PORNAPI_BASE.',
        code: timeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE',
      },
    };
  }
}

/* ---------- pick whitelisted query params ---------- */
export function pickQuery(req, route) {
  const allowed = ALLOWED[route] || [];
  const out = {};
  for (const name of allowed) {
    const value = req.nextUrl.searchParams.get(name);
    if (value !== null && value !== '') out[name] = value;
  }
  return out;
}

export const jsonNoStore = (body, status = 200, extra = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extra },
  });
