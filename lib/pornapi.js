/* ============================================================================
   Shared PornAPI helpers — used ONLY in server route handlers (never shipped
   to the browser). The API key lives in process.env and stays on the server.
   ========================================================================== */

export const API_BASE = (process.env.PORNAPI_BASE || 'https://pornapi.sbs/wp-json/video-library/v1').replace(/\/+$/, '');
export const EMBED_BASE = process.env.EMBED_BASE || 'https://pornapi.sbs/';
export const EMBED_APP_ID = process.env.EMBED_APP_ID || '';

export const keyConfigured = () => {
  const k = process.env.PORNAPI_KEY || '';
  return Boolean(k) && !/replace_/i.test(k);
};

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

/* ---------- player / embed URL builder (same scheme the API portal documents) ---------- */
export function embedUrlFor(id, { autoplay = false } = {}) {
  const base = EMBED_BASE.endsWith('/') ? EMBED_BASE : EMBED_BASE + '/';
  const q = new URLSearchParams();
  q.set('vl_embed', String(id));
  if (EMBED_APP_ID) q.set('app', EMBED_APP_ID);
  if (autoplay) q.set('autoplay', '1');
  return base + '?' + q.toString();
}

export function embedCodeFor(id, autoplay = false) {
  return `<iframe src="${embedUrlFor(id, { autoplay })}" width="854" height="480"\n  style="border:0;max-width:100%;aspect-ratio:16/9"\n  allow="autoplay; fullscreen; picture-in-picture" allowfullscreen\n  referrerpolicy="strict-origin-when-cross-origin" title="Stay Healthy player"></iframe>`;
}

export function withEmbeds(payload, autoplay = false) {
  if (!payload || typeof payload !== 'object') return payload;
  if (Array.isArray(payload.items)) {
    payload.items = payload.items.map((v) => (v && v.id != null ? { ...v, playback_url: embedUrlFor(v.id, { autoplay }) } : v));
  } else if (payload.id != null) {
    payload.playback_url = embedUrlFor(payload.id, { autoplay });
    payload.playback_code = embedCodeFor(payload.id, autoplay);
  }
  return payload;
}

/* ---------- upstream GET with cache + clean error mapping ---------- */
export async function upstreamGet(pathname, query = {}, { autoplay = false } = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const url = `${API_BASE}${pathname}${qs.toString() ? '?' + qs.toString() : ''}`;
  const key = process.env.PORNAPI_KEY || '';

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${key}`, 'X-VL-Key': key },
      // Next caches the result on the serverless layer for this long:
      next: { revalidate: 5 },
      signal: AbortSignal.timeout(12000),
    });

    let json = null;
    const text = await res.text();
    try { json = JSON.parse(text); } catch { /* non-JSON error page */ }

    if (!res.ok) {
      return {
        status: res.status,
        body: {
          error:
            (json && (json.message || json.code)) ||
            `Upstream error (${res.status})`,
        },
      };
    }
    return { status: 200, body: withEmbeds(json, autoplay) };
  } catch (err) {
    const timeout = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      status: timeout ? 504 : 502,
      body: { error: timeout ? 'The catalogue timed out. Try again in a moment.' : 'The catalogue could not be reached.' },
    };
  }
}

/* ---------- pick whitelisted query params ---------- */
export function pickQuery(req, route) {
  const allowed = ALLOWED[route] || [];
  const out = {};
  for (const k of allowed) {
    const v = req.nextUrl.searchParams.get(k);
    if (v !== null && v !== '') out[k] = v;
  }
  return out;
}

export const jsonNoStore = (body, status = 200, extra = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extra },
  });
