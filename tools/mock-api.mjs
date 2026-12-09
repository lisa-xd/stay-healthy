/* ============================================================================
   Stay Healthy — local mock of the PornAPI endpoints (for development only)
   ----------------------------------------------------------------------------
   Reproduces the documented response shapes (items[], pagination{}, poster,
   channel, tags, stats…) so you can verify the UI without spending quota.

   Usage:
  node tools/mock-api.mjs
  PORNAPI_KEY=test PORNAPI_BASE=http://127.0.0.1:3999 npm run dev

Then open http://localhost:3000. Set MOCK_EXPECTED_KEY, MOCK_EXPECTED_ORIGIN, or
MOCK_EXPECTED_UA to make the mock verify request headers. Set MOCK_REQUIRE_HEADER_ONLY=1
to reject Authorization and exercise the X-VL-Key fallback. Use
MOCK_MODE=unauthorized / forbidden / cloudflare / rate-limit to test error responses.
   ========================================================================== */

import http from 'node:http';

const posters = [
  ['#ff8fb1', '#ffc46b'], ['#7ef0c4', '#b6a4ff'], ['#ffc46b', '#ff3d6e'],
  ['#b6a4ff', '#7ef0c4'], ['#ff3d6e', '#ff8fb1'], ['#7ef0c4', '#ffc46b'],
];

function thumb(id) {
  const [a, b] = posters[id % posters.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${a}" stop-opacity=".55"/><stop offset="1" stop-color="${b}" stop-opacity=".35"/></linearGradient></defs>
    <rect width="640" height="360" fill="#101013"/><rect width="640" height="360" fill="url(#g)"/>
    <circle cx="320" cy="180" r="46" fill="rgba(0,0,0,.35)"/>
    <path d="M310 160l28 20-28 20z" fill="#fff"/>
    <text x="24" y="332" font-family="sans-serif" font-size="22" fill="rgba(255,255,255,.75)">POSTER #${id}</text>
  </svg>`;
}

const titles = [
  'Morning Stretch — a gentle start to the day',
  'Long Bath, Slow Music — deep relaxation session',
  'Fresh Sheets & Candlelight — bedtime routine',
  'Sunrise Yoga — 30 minute full-body flow',
  'Slow Cooking — comfort food for a quiet night',
  'Wind-Down Stretch — tension release in 20 minutes',
  'Rainy Window Focus — study with ambience',
  'Evening Walk — city lights, calm mind',
  'Breath & Balance — guided reset',
  'Sunday Reset — deep clean with me',
  'Forest Bath — green therapy for the nervous system',
  'Night Reading — light pages before sleep',
];

const items = titles.map((t, i) => ({
  id: 9001 + i,
  title: t,
  description: 'A calm, cinematic session designed to slow your heart rate and reset your mood. Filmed in natural light, cut gently, scored with soft ambient audio.',
  embed_url: `https://pornapi.sbs/?vl_embed=${9001 + i}`,
  duration_seconds: 900 + i * 173,
  duration_formatted: `${10 + i}:${String((i * 37) % 60).padStart(2, '0')}`,
  release_date: `2026-12-${String(8 - (i % 8)).padStart(2, '0')}`,
  tags: ['relax', 'ambient', '4k', 'wellness', 'slow tv'].slice(0, 3 + (i % 3)),
  channel: { name: ['Quiet Corner', 'Morning Ritual', 'Home Calm', 'Slow Travel'][i % 4], slug: 'ch' + i },
  actors: [{ name: 'Performer ' + (i + 1), slug: 'p' + i }],
  poster: { local_url: `http://127.0.0.1:3999/thumb/${9001 + i}.svg` },
  has_4k: i % 3 === 0,
  views: 4000 + i * 9377,
  updated_at: '2026-12-08T10:00:00Z',
}));

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  const json = (o, code = 200, headers = {}) => {
    res.writeHead(code, {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'x-ratelimit-limit': '30',
      'x-ratelimit-remaining': '29',
      ...headers,
    });
    res.end(JSON.stringify(o));
  };

  if (p.startsWith('/thumb/')) {
    const id = Number(p.split('/').pop().replace('.svg', '')) || 0;
    res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(thumb(id)); return;
  }
  if (process.env.MOCK_MODE === 'cloudflare') {
    res.writeHead(403, { 'content-type': 'text/html' });
    res.end('<html><head><title>Just a moment...</title></head><body><div id="challenge-platform">Enable JavaScript and cookies to continue.</div></body></html>');
    return;
  }

  const providedKey = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
    || String(req.headers['x-vl-key'] || '').trim();
  if (process.env.MOCK_EXPECTED_KEY && providedKey !== process.env.MOCK_EXPECTED_KEY) {
    return json({ message: 'Invalid API key.' }, 401);
  }
  if (process.env.MOCK_REQUIRE_HEADER_ONLY && req.headers.authorization) {
    return json({ message: 'Authorization header not accepted.' }, 403);
  }
  if (process.env.MOCK_EXPECTED_ORIGIN && req.headers.origin !== process.env.MOCK_EXPECTED_ORIGIN) {
    return json({ message: 'Origin not approved.' }, 403);
  }
  if (process.env.MOCK_EXPECTED_UA && !String(req.headers['user-agent'] || '').includes(process.env.MOCK_EXPECTED_UA)) {
    return json({ message: 'User agent not accepted.' }, 403);
  }
  if (process.env.MOCK_MODE === 'unauthorized') return json({ message: 'Invalid API key.' }, 401);
  if (process.env.MOCK_MODE === 'forbidden') return json({ message: 'Access denied for this host.' }, 403);
  if (process.env.MOCK_MODE === 'rate-limit') {
    return json({ message: 'Rate limit exceeded.' }, 429, { 'retry-after': '30', 'x-ratelimit-remaining': '0' });
  }

  if (p.endsWith('/stats')) return json({ total_videos: 163478, default_per_page: 20, max_per_page: 100, total_pages: 8174, taxonomy_counts: { tags: 2622, channels: 972, networks: 274, actors: 23489 }, last_updated: '2026-12-09T09:00:00Z' });
  if (p.endsWith('/taxonomies')) return json({ tags: { items: [], total: 0 }, channels: { items: [], total: 0 }, networks: { items: [], total: 0 }, actors: { items: [], total: 0 } });
  if (/\/player\/\d+$/.test(p)) {
    const id = Number(p.split('/').pop());
    const v = items.find((x) => x.id === id) || items[0];
    return json({
      id: v.id,
      title: v.title,
      embed_url: v.embed_url,
      embed_code: `<iframe src="${v.embed_url}"></iframe>`,
      poster: v.poster,
      duration_seconds: v.duration_seconds,
      available_qualities: ['1080p', '720p'],
    });
  }
  if (/\/videos\/\d+$/.test(p)) {
    const id = Number(p.split('/').pop());
    const v = items.find((x) => x.id === id) || items[0];
    return json({ ...v, network: { name: 'StayWell Studio', slug: 'sw' }, embed_code: '<iframe></iframe>', available_qualities: ['1080p', '720p'], created_at: '2026-12-01T10:00:00Z' });
  }
  const taxonomy = ['tags', 'channels', 'networks', 'actors'].find((name) => p.endsWith('/' + name));
  if (taxonomy) {
    const source = taxonomy === 'tags'
      ? items.flatMap((v) => v.tags)
      : taxonomy === 'actors'
        ? items.flatMap((v) => v.actors.map((actor) => actor.name))
        : items.map((v) => v.channel.name);
    const names = [...new Set(source)];
    const q = (u.searchParams.get('q') || '').toLowerCase();
    const filtered = q ? names.filter((name) => name.toLowerCase().includes(q)) : names;
    const page = Number(u.searchParams.get('page') || 1);
    const per = Number(u.searchParams.get('per_page') || 100);
    const list = filtered.map((name, index) => ({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), video_count: items.length - index }));
    return json({
      items: list.slice((page - 1) * per, page * per),
      pagination: { page, per_page: per, total: list.length, total_pages: Math.ceil(list.length / per), has_prev: page > 1, has_next: page * per < list.length },
    });
  }
  if (p.endsWith('/videos') || p.endsWith('/search')) {
    const page = Number(u.searchParams.get('page') || 1);
    const per = Number(u.searchParams.get('per_page') || 20);
    const has4k = u.searchParams.get('has_4k');
    let list = items.slice();
    if (has4k) list = list.filter((v) => v.has_4k);
    const q = u.searchParams.get('q');
    if (q) list = list.filter((v) => v.title.toLowerCase().includes(q.toLowerCase()));
    if (u.searchParams.get('orderby') === 'views') list.sort((a, b) => b.views - a.views);
    return json({
      items: list.slice((page - 1) * per, page * per),
      pagination: { page, per_page: per, total: list.length * 12, total_pages: Math.ceil((list.length * 12) / per), has_prev: page > 1, has_next: page * per < list.length * 12 },
    });
  }
  json({ error: 'nope' }, 404);
});
server.listen(3999, '127.0.0.1', () => console.log('mock PornAPI on 3999'));
