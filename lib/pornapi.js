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

/* ---------- documented query schemas ---------- */
const page = { type: 'integer', min: 1, max: 100000 };
const taxonomyPage = { type: 'integer', min: 1, max: 200 };
const sort = { type: 'string', enum: ['asc', 'desc'] };
const nameOrCount = { type: 'string', enum: ['name', 'count'] };

export const QUERY_SCHEMAS = {
  '/videos': {
    page,
    per_page: { type: 'integer', min: 1, max: 100 },
    q: { type: 'string', max: 100 },
    tag: { type: 'string', max: 300 },
    channel: { type: 'string', max: 191 },
    network: { type: 'string', max: 191 },
    actor: { type: 'string', max: 191 },
    released_after: { type: 'date' },
    released_before: { type: 'date' },
    has_4k: { type: 'boolean' },
    updated_after: { type: 'datetime', max: 40 },
    include: { type: 'id-list', maxItems: 100, max: 700 },
    orderby: { type: 'string', enum: ['release_date', 'created', 'title', 'duration', 'id', 'views', 'updated'] },
    order: sort,
    view: { type: 'string', enum: ['summary', 'full'] },
  },
  '/search': {
    q: { type: 'string', min: 2, max: 100 },
    page,
    per_page: { type: 'integer', min: 1, max: 50 },
  },
  '/taxonomies': {
    include: { type: 'taxonomy-list', max: 60 },
    limit: { type: 'integer', min: 1, max: 5000 },
    orderby: nameOrCount,
    order: sort,
  },
  '/tags': { page, per_page: taxonomyPage, q: { type: 'string', max: 100 }, orderby: nameOrCount, order: sort },
  '/channels': { page, per_page: taxonomyPage, q: { type: 'string', max: 100 }, orderby: nameOrCount, order: sort },
  '/networks': { page, per_page: taxonomyPage, q: { type: 'string', max: 100 }, orderby: nameOrCount, order: sort },
  '/actors': { page, per_page: taxonomyPage, q: { type: 'string', max: 100 }, orderby: nameOrCount, order: sort },
  '/stats': {},
};

export const ALLOWED = Object.fromEntries(
  Object.entries(QUERY_SCHEMAS).map(([route, schema]) => [route, Object.keys(schema)])
);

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
  return embedCodeForUrl(embedUrlFor(id, { autoplay }));
}

function embedCodeForUrl(src) {
  return `<iframe src="${src}" width="854" height="480"\n  style="border:0;max-width:100%;aspect-ratio:16/9"\n  allow="autoplay; fullscreen; picture-in-picture" allowfullscreen\n  referrerpolicy="strict-origin-when-cross-origin" title="Stay Healthy player"></iframe>`;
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
    // Keep the provider's ready-made snippet untouched; only synthesize a
    // playback snippet when the provider did not supply one.
    payload.playback_code = payload.embed_code || embedCodeForUrl(payload.playback_url);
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

function isCloudflareChallenge(text) {
  return typeof text === 'string' && /just a moment|challenge-platform|cf-chl|cloudflare/i.test(text);
}

function upstreamMessage(json, text, status) {
  if (isCloudflareChallenge(text)) {
    return 'PornAPI’s Cloudflare security challenge blocked the server request before it reached the API.';
  }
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

function forwardedHeaders(res) {
  const forwarded = {};
  for (const [name, value] of res.headers.entries()) {
    if (name === 'retry-after' || name.startsWith('x-ratelimit-')) forwarded[name] = value;
  }
  return forwarded;
}

function validPayloadShape(pathname, payload) {
  if (['/videos', '/search', '/tags', '/channels', '/networks', '/actors'].includes(pathname)) {
    return Array.isArray(payload.items);
  }
  if (/^\/videos\/\d+$/.test(pathname) || /^\/player\/\d+$/.test(pathname)) {
    return payload.id != null;
  }
  if (pathname === '/stats') return payload.total_videos != null;
  if (pathname === '/taxonomies') {
    return ['tags', 'channels', 'networks', 'actors'].some((key) => payload[key] && typeof payload[key] === 'object');
  }
  return true;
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
    const requestHeaders = upstreamHeaders(key);
    let res = await fetch(url, {
      headers: requestHeaders,
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });

    // A few WordPress hosts reject the Authorization header before PHP runs.
    // PornAPI also documents X-VL-Key, so retry once with that header only.
    if (res.status === 403) {
      await res.body?.cancel();
      const headerOnly = { ...requestHeaders };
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

    const headers = forwardedHeaders(res);
    if (!res.ok) {
      const redact = (value) => value.split(key).join('[redacted]');
      const detail = redact(responsePreview(text));
      return {
        status: res.status,
        headers,
        body: {
          error: redact(upstreamMessage(json, text, res.status)),
          code: isCloudflareChallenge(text)
            ? 'UPSTREAM_CLOUDFLARE_CHALLENGE'
            : res.status === 403 ? 'UPSTREAM_FORBIDDEN' : (json && json.code) || 'UPSTREAM_ERROR',
          ...(detail ? { detail } : {}),
        },
      };
    }

    if (!json || typeof json !== 'object' || !validPayloadShape(pathname, json)) {
      return {
        status: 502,
        headers,
        body: { error: 'The catalogue provider returned an invalid JSON response.', code: 'INVALID_UPSTREAM_RESPONSE' },
      };
    }

    return { status: 200, headers, body: withEmbeds(json, autoplay) };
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

/* ---------- pick + validate documented query params ---------- */
function invalidQuery(parameter, message) {
  return { error: message, code: 'INVALID_QUERY', parameter };
}

export function parseQuery(req, route) {
  const schema = QUERY_SCHEMAS[route] || {};
  const out = {};
  for (const [name, rule] of Object.entries(schema)) {
    const raw = req.nextUrl.searchParams.get(name);
    if (raw === null || raw === '') continue;
    const value = raw.trim();
    if (!value) continue;

    if (rule.type === 'integer') {
      if (!/^\d+$/.test(value)) return { error: invalidQuery(name, `${name} must be an integer.`) };
      const number = Number(value);
      if (number < rule.min || number > rule.max) {
        return { error: invalidQuery(name, `${name} must be between ${rule.min} and ${rule.max}.`) };
      }
      out[name] = String(number);
      continue;
    }

    if (rule.type === 'boolean') {
      const normalized = value.toLowerCase();
      if (['1', 'true', 'yes', 'on'].includes(normalized)) out[name] = 'true';
      else if (['0', 'false', 'no', 'off'].includes(normalized)) out[name] = 'false';
      else return { error: invalidQuery(name, `${name} must be true or false.`) };
      continue;
    }

    if (rule.type === 'date') {
      const parsed = new Date(value + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
        return { error: invalidQuery(name, `${name} must be a valid YYYY-MM-DD date.`) };
      }
      out[name] = value;
      continue;
    }

    if (rule.type === 'datetime') {
      const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
      if (value.length > rule.max || !iso.test(value) || isNaN(Date.parse(value))) {
        return { error: invalidQuery(name, `${name} must be a valid ISO 8601 date-time of ${rule.max} characters or fewer.`) };
      }
      out[name] = value;
      continue;
    }

    if (rule.type === 'id-list') {
      const ids = value.split(',').map((id) => id.trim());
      if (value.length > rule.max || ids.length > rule.maxItems || ids.some((id) => !/^\d+$/.test(id))) {
        return { error: invalidQuery(name, `${name} must contain at most ${rule.maxItems} numeric video IDs.`) };
      }
      out[name] = ids.join(',');
      continue;
    }

    if (rule.type === 'taxonomy-list') {
      const keys = value.split(',').map((key) => key.trim());
      const allowed = ['tags', 'channels', 'networks', 'actors'];
      if (value.length > rule.max || keys.some((key) => !allowed.includes(key))) {
        return { error: invalidQuery(name, `${name} may only contain tags, channels, networks, or actors.`) };
      }
      out[name] = keys.join(',');
      continue;
    }

    if (rule.min && value.length < rule.min) {
      return { error: invalidQuery(name, `${name} must be at least ${rule.min} characters.`) };
    }
    if (rule.max && value.length > rule.max) {
      return { error: invalidQuery(name, `${name} must be ${rule.max} characters or fewer.`) };
    }
    if (rule.enum && !rule.enum.includes(value)) {
      return { error: invalidQuery(name, `${name} must be one of: ${rule.enum.join(', ')}.`) };
    }
    out[name] = value;
  }

  if (route === '/videos' && out.released_after && out.released_before && out.released_after > out.released_before) {
    return { error: invalidQuery('released_after', 'released_after cannot be later than released_before.') };
  }
  return { query: out };
}

export function pickQuery(req, route) {
  const parsed = parseQuery(req, route);
  return parsed.query || {};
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
