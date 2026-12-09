/* ============================================================================
   STAY HEALTHY — front-end
   Talks only to /api/* on this origin. The PornAPI key never reaches the browser.
   ========================================================================== */
let booted = false;

export default function boot() {
  'use strict';

  if (booted) return;
  booted = true;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const icon = (id, size = 16) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  };
  const fmtNum = (n) => Number(n || 0).toLocaleString();
  const fmtViews = (n) => {
    n = Number(n || 0);
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  };
  const fmtDuration = (seconds) => {
    const total = Number(seconds || 0);
    if (!Number.isFinite(total) || total <= 0) return '';
    const s = Math.floor(total % 60);
    const m = Math.floor((total / 60) % 60);
    const h = Math.floor(total / 3600);
    return h
      ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
      : m + ':' + String(s).padStart(2, '0');
  };
  const debounce = (fn, ms) => {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };
  const setUrl = (qs) => {
    try { history.replaceState(null, '', qs); } catch { /* sandboxed preview */ }
  };
  const safeUrl = (u) => {
    try {
      const url = new URL(u, location.origin);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  };

  /* ---------- element refs ---------- */
  const E = {
    body: document.body,
    ageGate: $('#ageGate'),
    gateEnter: $('#gateEnter'),
    reopenGate: $('#reopenGate'),

    menuBtn: $('#menuBtn'),
    mobileMenu: $('#mobileMenu'),
    searchBtn: $('#searchBtn'),
    header: $('.site-header'),

    searchForm: $('#searchForm'),
    searchInput: $('#searchInput'),
    searchClear: $('#searchClear'),

    liveDot: $('#liveDot'),

    heroPlay: $('#heroPlay'),
    heroStats: $('#heroStats'),

    grid: $('#grid'),
    gridState: $('#gridState'),
    stateIco: $('#stateIco'),
    stateTitle: $('#stateTitle'),
    stateText: $('#stateText'),
    stateRetry: $('#stateRetry'),

    browse: $('#browse'),
    browseTitle: $('#browseTitle'),
    browseSub: $('#browseSub'),
    chips: $('#chips'),
    sortSelect: $('#sortSelect'),

    pager: $('#pager'),
    prevPage: $('#prevPage'),
    nextPage: $('#nextPage'),
    pagerInfo: $('#pagerInfo'),

    watch: $('#watch'),
    watchClose: $('#watchClose'),
    watchPlayer: $('#watchPlayer'),
    watchTitle: $('#watchTitle'),
    watchMeta: $('#watchMeta'),
    watchDesc: $('#watchDesc'),
    watchTags: $('#watchTags'),
    watchOpenTab: $('#watchOpenTab'),
    watchHint: $('#watchHint'),

    toast: $('#toast'),
    year: $('#year'),
  };

  /* ---------- state ---------- */
  const FEEDS = {
    new:         { label: 'New releases',  orderby: 'release_date', order: 'desc', sub: 'Fresh from the library — newest first.' },
    trending:    { label: 'Trending now',  orderby: 'views',        order: 'desc', sub: 'What everyone is watching right now.' },
    'most-viewed': { label: 'Most viewed', orderby: 'views',        order: 'desc', sub: 'All-time favourites, ranked by views.' },
    '4k':        { label: 'Ultra HD · 4K', orderby: 'release_date', order: 'desc', sub: 'Crisp, full-quality picks for big screens.', has_4k: 1 },
    longest:     { label: 'Full length',   orderby: 'duration',     order: 'desc', sub: 'Settle in — the longest sessions first.' },
  };

  const state = {
    feed: 'new',
    q: '',
    page: 1,
    perPage: 24,
    demo: false,
    items: [],
    pagination: null,
    reqSeq: 0,
    lastParams: null,
  };

  let config = { keyConfigured: true };

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    E.toast.textContent = msg;
    E.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => E.toast.classList.remove('show'), 2600);
  }

  /* ---------- API ---------- */
  async function getJSON(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
      });
      let data = null;
      try { data = await res.json(); } catch { /* not json */ }
      if (!res.ok || (data && data.error)) {
        const err = new Error((data && (data.error || data.message)) || 'Request failed (' + res.status + ')');
        err.status = res.status;
        err.code = data && data.code;
        err.retryAfter = res.headers.get('retry-after');
        err.rateLimitRemaining = res.headers.get('x-ratelimit-remaining');
        throw err;
      }
      if (!data || typeof data !== 'object') {
        const err = new Error('The server returned an invalid response.');
        err.status = 502;
        throw err;
      }
      return data;
    } catch (err) {
      if (err.name === 'AbortError') {
        const timeout = new Error('The library took too long to respond. Please try again.');
        timeout.status = 504;
        timeout.code = 'CLIENT_TIMEOUT';
        throw timeout;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function setLive(mode) {
    E.liveDot.classList.toggle('is-live', mode === 'live');
    E.liveDot.classList.toggle('is-error', mode === 'demo');
    $('.status-text', E.liveDot).textContent =
      mode === 'live' ? 'Live' : mode === 'demo' ? 'Preview' : '…';
  }

  /* ---------- demo data (used when the API key isn’t configured or a preview
       environment has no network — keeps the design visible) ---------- */
  const DEMO = {
    items: [
      { id: 101, title: 'Golden Hour Stretch — slow flow for tight days', duration_formatted: '18:24', channel: { name: 'Morning Ritual' }, views: 12840, has_4k: false, release_date: '2026-12-08' },
      { id: 102, title: 'Rain on the Window — a 30 minute wind-down', duration_formatted: '31:07', channel: { name: 'Quiet Corner' }, views: 88213, has_4k: true, release_date: '2026-12-07' },
      { id: 103, title: 'Kitchen Reset: five bright recipes in one take', duration_formatted: '22:41', channel: { name: 'Good Plate' }, views: 45120, has_4k: false, release_date: '2026-12-06' },
      { id: 104, title: 'Deep Green — forest walk with ambient sound', duration_formatted: '42:18', channel: { name: 'Slow Travel' }, views: 230771, has_4k: true, release_date: '2026-12-05' },
      { id: 105, title: 'Candlelight Pilates — 25 minutes, no equipment', duration_formatted: '25:02', channel: { name: 'Evening Body' }, views: 30218, has_4k: false, release_date: '2026-12-04' },
      { id: 106, title: 'The Sunday Reset — tidy, water, rest', duration_formatted: '16:55', channel: { name: 'Home Calm' }, views: 67410, has_4k: false, release_date: '2026-12-03' },
      { id: 107, title: 'Ocean Drive at Dusk — 4K ambience loop', duration_formatted: '58:30', channel: { name: 'Slow Travel' }, views: 512004, has_4k: true, release_date: '2026-12-02' },
      { id: 108, title: 'Breathwork for busy heads — guided 12 minutes', duration_formatted: '12:12', channel: { name: 'Quiet Corner' }, views: 19842, has_4k: false, release_date: '2026-12-01' },
      { id: 109, title: 'Warm Light Yoga — gentle hips & back', duration_formatted: '27:46', channel: { name: 'Evening Body' }, views: 41003, has_4k: true, release_date: '2026-11-30' },
      { id: 110, title: 'Night Kitchen — one-pot comfort for late hours', duration_formatted: '20:15', channel: { name: 'Good Plate' }, views: 22470, has_4k: false, release_date: '2026-11-29' },
      { id: 111, title: 'Cloud Study — slow pan, soft score', duration_formatted: '35:40', channel: { name: 'Home Calm' }, views: 15632, has_4k: true, release_date: '2026-11-28' },
      { id: 112, title: 'Sunday Stretch Club — full body, 40 minutes', duration_formatted: '40:08', channel: { name: 'Morning Ritual' }, views: 89311, has_4k: false, release_date: '2026-11-27' },
    ],
    stats: { total_videos: 163478, taxonomy_counts: { channels: 972, networks: 274, actors: 23489 } },
  };

  /* ---------- skeletons ---------- */
  function skeleton(n = 12) {
    E.grid.innerHTML = '';
    E.grid.setAttribute('aria-busy', 'true');
    for (let i = 0; i < n; i++) {
      const c = el('div', 'card sk');
      const th = el('div', 'card-thumb');
      const b = el('div', 'card-body');
      b.append(el('span', 'sk-line'), el('span', 'sk-line short'));
      b.style.padding = '14px';
      c.append(th, b);
      E.grid.append(c);
    }
  }

  /* ---------- state panel ---------- */
  const STATE_ICONS = { error: 'i-bolt', empty: 'i-search', info: 'i-sparkles' };
  function showState(kind, title, text, { retry = true } = {}) {
    E.grid.innerHTML = '';
    E.grid.setAttribute('aria-busy', 'false');
    E.gridState.hidden = false;
    E.stateIco.innerHTML = '';
    E.stateIco.append(icon(STATE_ICONS[kind] || 'i-sparkles', 26));
    E.stateTitle.textContent = title;
    E.stateText.textContent = text;
    E.stateRetry.hidden = !retry;
  }
  function hideState() { E.gridState.hidden = true; }

  /* ---------- notice bar (preview / config hint) ---------- */
  let noticeEl = null;
  function showNotice(text) {
    if (!noticeEl) {
      noticeEl = el('div', 'notice');
      noticeEl.append(el('span', 'notice-dot'));
      noticeEl.append(el('span', 'notice-text'));
      E.browse.insertBefore(noticeEl, E.chips);
    }
    $('.notice-text', noticeEl).textContent = text;
    noticeEl.hidden = false;
  }
  function hideNotice() {
    if (noticeEl) noticeEl.hidden = true;
  }

  /* ---------- card ---------- */
  function cardFor(v, idx) {
    const card = el('button', 'card');
    card.type = 'button';
    card.dataset.id = String(v.id ?? '');
    card.setAttribute('aria-label', 'Play: ' + (v.title || 'video'));
    card.style.animationDelay = Math.min(idx * 30, 280) + 'ms';

    const thumb = el('div', 'card-thumb');

    // decorative fallback (also covers missing/broken posters, incl. offline preview)
    const fallback = el('div', 'card-fallback');
    const hue = (idx * 47 + 320) % 360;
    fallback.style.background =
      `radial-gradient(70% 65% at 25% 20%, hsla(${hue},90%,70%,.20), transparent 70%),` +
      `radial-gradient(65% 65% at 80% 90%, hsla(${(hue + 60) % 360},85%,65%,.16), transparent 70%),` +
      `linear-gradient(160deg, #141417, #0a0a0c)`;
    fallback.append(icon('i-heart', 30));
    thumb.append(fallback);

    const poster = safeUrl(v.poster && (v.poster.local_url || v.poster));
    if (poster && !state.demo) {
      const img = new Image();
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => img.classList.add('is-loaded');
      img.onerror = () => img.remove();
      img.src = poster;
      thumb.append(img);
    }

    // badges
    const badges = el('div', 'card-badges');
    if (v.has_4k) badges.append(el('span', 'badge badge-4k', '4K'));
    if (isRecent(v.release_date)) badges.append(el('span', 'badge badge-new', 'NEW'));
    if (badges.childElementCount) thumb.append(badges);

    if (v.duration_formatted) thumb.append(el('span', 'card-dur', v.duration_formatted));

    const play = el('span', 'card-play');
    play.append(icon('i-play', 22));
    thumb.append(play);

    // body
    const body = el('div', 'card-body');
    const title = el('h3', 'card-title', v.title || 'Untitled');
    const sub = el('div', 'card-sub');
    const channelName = v.channel && v.channel.name ? v.channel.name : (v.network && v.network.name) || '';
    if (channelName) sub.append(el('span', 'sub-channel', channelName));
    if (channelName && (v.views || v.release_date)) sub.append(el('span', 'sep', '·'));
    if (v.views != null) {
      sub.append(icon('i-eye', 13), el('span', null, fmtViews(v.views)));
    }
    body.append(title, sub);

    card.append(thumb, body);
    card.addEventListener('click', () => openWatch(v.id, v));
    return card;
  }

  function isRecent(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d)) return false;
    return Date.now() - d.getTime() < 1000 * 60 * 60 * 24 * 21;
  }

  function renderItems(items) {
    E.grid.innerHTML = '';
    E.grid.setAttribute('aria-busy', 'false');
    hideState();
    items.forEach((v, i) => E.grid.append(cardFor(v, i)));
  }

  /* ---------- data loading ---------- */
  function buildQuery() {
    const f = FEEDS[state.feed] || FEEDS.new;
    const p = new URLSearchParams();
    p.set('page', String(state.page));
    p.set('per_page', String(state.perPage));
    p.set('orderby', f.orderby);
    p.set('order', f.order);
    if (f.has_4k) p.set('has_4k', '1');
    return p;
  }

  async function load() {
    const seq = ++state.reqSeq;
    skeleton(state.perPage > 12 ? 12 : state.perPage);

    // Without a key there is no reason to spend a request or wait on a 503.
    if (!config.keyConfigured) {
      enterDemo();
      return;
    }

    // search mode
    if (state.q) {
      const p = new URLSearchParams({ q: state.q, page: String(state.page), per_page: String(state.perPage) });
      state.lastParams = p;
      try {
        const data = await getJSON('/api/search?' + p);
        if (seq !== state.reqSeq) return;
        finishLoad(data, 'Search results');
      } catch (err) {
        if (seq !== state.reqSeq) return;
        failLoad(err, 'search');
      }
      return;
    }

    const p = buildQuery();
    state.lastParams = p;
    try {
      const data = await getJSON('/api/videos?' + p);
      if (seq !== state.reqSeq) return;
      finishLoad(data, (FEEDS[state.feed] || FEEDS.new).label);
    } catch (err) {
      if (seq !== state.reqSeq) return;
      failLoad(err);
    }
  }

  function finishLoad(data, label) {
    const items = (data && Array.isArray(data.items)) ? data.items : [];
    state.items = items;
    state.pagination = data && data.pagination ? data.pagination : null;
    state.demo = false;
    setLive('live');
    hideNotice();

    if (!items.length) {
      E.grid.innerHTML = '';
      E.grid.setAttribute('aria-busy', 'false');
      showState('empty', state.q ? 'No results for “' + state.q + '”' : 'The library is empty',
        state.q
          ? 'Try a shorter word, a different spelling, or browse a collection instead.'
          : 'There are no videos to show right now. Please check back soon.', { retry: !state.q });
      E.pager.hidden = true;
      return;
    }

    renderItems(items);
    E.browseTitle.textContent = state.q ? 'Results for “' + state.q + '”' : 'Explore the library';
    E.browseSub.textContent = state.q
      ? label + ' · ' + fmtNum(state.pagination ? state.pagination.total : items.length) + ' matches'
      : (FEEDS[state.feed] || FEEDS.new).sub + ' Synced live.';
    renderPager();
  }

  function failLoad(err) {
    if (!config.keyConfigured) {
      enterDemo(err);
      return;
    }

    const status = err && err.status;
    let title = 'The library is taking a moment';
    let text = (err && err.message) || 'Something interrupted the request. Give it another try.';
    if (err && err.code === 'UPSTREAM_CLOUDFLARE_CHALLENGE') {
      title = 'Provider security challenge';
      text = 'PornAPI’s Cloudflare is challenging this server’s IP before the request reaches the API. Your API key and domain are not the cause. Ask PornAPI to allowlist the host or disable the challenge for the API routes.';
    } else if (status === 401) {
      title = 'API key rejected';
      text = 'Check PORNAPI_KEY in your deployment, then redeploy. The key is read on the server and is never sent to the browser.';
    } else if (status === 403) {
      title = 'Catalogue access blocked';
      text = ((err && err.message) ? err.message + ' ' : '') +
        'Verify PORNAPI_BASE and approve your deployment domain with PornAPI. If both are correct, the provider may be blocking the host IP.';
    } else if (status === 429) {
      title = 'API limit reached';
      const retryAfter = err && err.retryAfter;
      const wait = retryAfter && /^\d+$/.test(retryAfter) ? ` Try again in ${retryAfter} seconds.` : ' Wait a moment and try again.';
      text = ((err && err.message) || 'The provider rate limit or monthly quota has been reached.') + wait;
    } else if (status === 504 || (err && err.code === 'CLIENT_TIMEOUT')) {
      title = 'The library timed out';
      text = 'The provider did not respond in time. Check the connection and try again.';
    } else if (err && err.code === 'KEY_NOT_CONFIGURED') {
      title = 'API key missing';
      text = 'Add PORNAPI_KEY to .env.local (or your hosting provider’s environment settings), then restart or redeploy.';
    }

    setLive('error');
    hideNotice();
    E.grid.innerHTML = '';
    E.grid.setAttribute('aria-busy', 'false');
    E.pager.hidden = true;
    showState('error', title, text, { retry: true });
  }

  function demoList() {
    let list = DEMO.items.slice();
    if (state.q) {
      const q = state.q.toLowerCase();
      list = list.filter((v) => (v.title + ' ' + (v.channel && v.channel.name)).toLowerCase().includes(q));
    } else if (state.feed === '4k') {
      list = list.filter((v) => v.has_4k);
    } else if (state.feed === 'trending' || state.feed === 'most-viewed') {
      list.sort((a, b) => b.views - a.views);
    } else if (state.feed === 'longest') {
      list.sort((a, b) => (b.duration_formatted || '').localeCompare(a.duration_formatted || ''));
    } else {
      list.sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)));
    }
    return list;
  }

  function enterDemo(err) {
    state.demo = true;
    setLive('demo');
    const list = demoList();
    state.items = list;
    state.pagination = null;
    E.pager.hidden = true;
    if (!list.length) {
      showState('empty', 'No matches in the sample set',
        'This is sample data only — the live catalogue (and full search) unlocks once PORNAPI_KEY is set.', { retry: false });
      return;
    }
    renderItems(list);
    E.browseTitle.textContent = state.q ? 'Results for “' + state.q + '”' : 'Explore the library';
    E.browseSub.textContent = 'Sample preview — live catalogue appears once the API key is configured.';
    showNotice(config.keyConfigured === false
      ? 'Preview mode: add PORNAPI_KEY in your hosting provider’s environment settings (or .env.local) — the grid will fill with the live library.'
      : 'Preview mode: the catalogue could not be reached. Sample cards are shown so you can see the design.');
    renderStats(DEMO.stats);
  }

  /* ---------- pager ---------- */
  function renderPager() {
    const pg = state.pagination;
    if (!pg || pg.total_pages <= 1) { E.pager.hidden = true; return; }
    E.pager.hidden = false;
    E.pagerInfo.textContent = 'Page ' + pg.page + ' of ' + fmtNum(pg.total_pages);
    E.prevPage.disabled = !pg.has_prev;
    E.nextPage.disabled = !pg.has_next;
  }

  /* ---------- stats ---------- */
  async function loadStats() {
    if (!config.keyConfigured) {
      renderStats(DEMO.stats);
      return;
    }
    try {
      const s = await getJSON('/api/stats');
      renderStats(s);
    } catch {
      if (!config.keyConfigured) renderStats(DEMO.stats);
    }
  }
  function renderStats(s) {
    if (!s) return;
    const t = s.taxonomy_counts || {};
    const set = (k, v) => {
      const n = $('[data-stat="' + k + '"]');
      if (n && v != null) n.textContent = fmtNum(v);
    };
    set('videos', s.total_videos);
    set('channels', t.channels);
    set('networks', t.networks);
    set('actors', t.actors);
  }

  E.stateRetry.addEventListener('click', () => {
    if (!E.stateRetry.disabled) load();
  });

  /* ---------- feed switching ---------- */
  function setFeed(feed, { push = true } = {}) {
    if (!FEEDS[feed]) feed = 'new';
    state.feed = feed;
    state.q = '';
    state.page = 1;
    E.searchInput.value = '';
    E.searchClear.hidden = true;
    [...E.chips.children].forEach((b) => {
      const on = b.dataset.feed === feed;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    // reflect the feed's native sort in the select when it matches an option
    const f = FEEDS[feed];
    const opt = f.orderby + ':' + f.order;
    const exists = [...E.sortSelect.options].some((o) => o.value === opt);
    if (exists) E.sortSelect.value = opt;
    if (push) syncUrl();
    load();
  }

  E.chips.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-feed]');
    if (b) { setFeed(b.dataset.feed); }
  });

  E.sortSelect.addEventListener('change', () => {
    const [orderby, order] = E.sortSelect.value.split(':');
    if (FEEDS[state.feed]) {
      FEEDS[state.feed].orderby = orderby;
      FEEDS[state.feed].order = order;
    }
    state.page = 1;
    load();
  });

  // header/footer "New / Trending / 4K" links
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-jump]');
    if (!a) return;
    ev.preventDefault();
    setFeed(a.dataset.jump);
    closeMobileMenu();
    E.browse.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- search ---------- */
  const runSearch = debounce(() => {
    const q = E.searchInput.value.trim();
    E.searchClear.hidden = !q;
    if (q.length === 1) return;
    state.q = q.length >= 2 ? q : '';
    state.page = 1;
    syncUrl();
    load();
    if (state.q) {
      [...E.chips.children].forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
    } else {
      const active = [...E.chips.children].find((b) => b.dataset.feed === state.feed);
      if (active) { active.classList.add('is-active'); active.setAttribute('aria-selected', 'true'); }
    }
  }, 380);

  E.searchInput.addEventListener('input', runSearch);
  E.searchForm.addEventListener('submit', (ev) => { ev.preventDefault(); runSearch(); });
  E.searchClear.addEventListener('click', () => {
    E.searchInput.value = '';
    E.searchClear.hidden = true;
    runSearch();
    E.searchInput.focus();
  });

  /* ---------- pages ---------- */
  E.prevPage.addEventListener('click', () => {
    if (state.pagination && state.pagination.has_prev) { state.page = state.pagination.page - 1; syncUrl(); load(); scrollBrowse(); }
  });
  E.nextPage.addEventListener('click', () => {
    if (state.pagination && state.pagination.has_next) { state.page = state.pagination.page + 1; syncUrl(); load(); scrollBrowse(); }
  });
  function scrollBrowse() {
    const y = E.browse.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  /* ---------- URL sync ---------- */
  function syncUrl() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    else if (state.feed !== 'new') p.set('feed', state.feed);
    if (state.page > 1) p.set('page', String(state.page));
    const qs = p.toString();
    setUrl(qs ? '?' + qs : location.pathname);
  }

  function readUrl() {
    const p = new URLSearchParams(location.search);
    if (p.get('feed') && FEEDS[p.get('feed')]) state.feed = p.get('feed');
    if (p.get('q')) { state.q = p.get('q'); E.searchInput.value = state.q; E.searchClear.hidden = false; }
    if (p.get('page')) state.page = Math.max(1, parseInt(p.get('page'), 10) || 1);
    const v = p.get('v');
    if (v && /^\d+$/.test(v)) setTimeout(() => openWatch(v), 350);
  }

  /* ---------- watch dialog ---------- */
  async function openWatch(id, fallbackItem) {
    if (!id) return;
    if (!E.watch.open) {
      if (typeof E.watch.showModal === 'function') E.watch.showModal();
      else E.watch.setAttribute('open', '');
      E.body.classList.add('modal-open');
    }
    // reset
    const shell = E.watch.querySelector('.watch-shell');
    if (shell) shell.scrollTop = 0;
    E.watchPlayer.innerHTML = '';
    const sk = el('div', 'watch-skeleton');
    sk.append(el('span', 'spinner'));
    sk.append(el('span', null, 'Loading player…'));
    E.watchPlayer.append(sk);
    E.watchTitle.textContent = (fallbackItem && fallbackItem.title) || 'Loading…';
    E.watchMeta.innerHTML = '';
    E.watchTags.innerHTML = '';
    E.watchDesc.hidden = true;
    E.watchOpenTab.hidden = true;
    E.watchHint.textContent = 'Starting the player…';

    // deep link
    const u = new URLSearchParams(location.search);
    u.set('v', id);
    setUrl('?' + u.toString());

    // preview mode → no live embed, explain instead
    if (state.demo) {
      E.watchPlayer.innerHTML = '';
      const demo = el('div', 'demo-player');
      const ico = el('div', 'demo-ico');
      ico.append(icon('i-play', 30));
      demo.append(ico, el('b', null, fallbackItem ? (fallbackItem.title || 'Preview') : 'Preview'));
      demo.append(el('span', null, 'The live player streams here once PORNAPI_KEY is configured in your server environment.'));
      const back = el('button', 'btn btn-ghost btn-sm', 'Browse more');
      back.type = 'button';
      back.addEventListener('click', closeWatch);
      demo.append(back);
      E.watchPlayer.append(demo);
      if (fallbackItem) renderWatchMeta(fallbackItem);
      return;
    }

    try {
      let player;
      try {
        player = await getJSON('/api/player/' + encodeURIComponent(id) + '?autoplay=1');
      } catch (playerError) {
        // Older/custom API deployments may not expose /player. The video
        // detail endpoint contains the same embed_url, so keep it as fallback.
        if (![404, 405, 502].includes(playerError.status)) throw playerError;
        player = await getJSON('/api/videos/' + encodeURIComponent(id) + '?autoplay=1');
      }
      const v = { ...(fallbackItem || {}), ...player };
      renderWatchMeta(v);

      const src = safeUrl(v.playback_url || v.embed_url);
      if (!src) throw new Error('No embed address returned for this video.');

      E.watchPlayer.innerHTML = '';
      const frame = document.createElement('iframe');
      frame.src = src;
      frame.title = v.title || 'Video player';
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.setAttribute('allowfullscreen', '');
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.addEventListener('load', () => { E.watchHint.textContent = ''; });
      E.watchPlayer.append(frame);

      E.watchOpenTab.href = src;
      E.watchOpenTab.hidden = false;
      E.watchHint.textContent = 'Tip: press Esc to close';
      // window.open fallback lives on the explicit button — keeps the menu clean
    } catch (err) {
      E.watchPlayer.innerHTML = '';
      const box = el('div', 'watch-skeleton');
      box.append(icon('i-bolt', 26));
      box.append(el('span', null, (err && err.message) || 'The player could not be loaded.'));
      E.watchPlayer.append(box);
      if (fallbackItem) renderWatchMeta(fallbackItem);
      toast('Player unavailable right now.');
    }
  }

  function renderWatchMeta(v) {
    E.watchTitle.textContent = v.title || 'Untitled';
    const meta = E.watchMeta;
    meta.innerHTML = '';
    const add = (node) => meta.append(node);
    const m = (iconId, text) => {
      const s = el('span', 'm');
      s.append(icon(iconId, 14), el('span', null, text));
      return s;
    };

    const duration = v.duration_formatted || fmtDuration(v.duration_seconds);
    if (duration) add(m('i-clock', duration));
    if (v.views != null) add(m('i-eye', fmtNum(v.views) + ' views'));
    if (v.release_date) {
      const d = new Date(v.release_date);
      if (!isNaN(d)) add(m('i-sparkles', d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })));
    }
    if (v.has_4k) {
      const s = el('span', 'badge badge-4k'); s.textContent = '4K'; add(s);
    }
    const ch = v.channel && v.channel.name ? v.channel.name : (v.network && v.network.name) || '';
    if (ch) {
      const a = el('a', null, ch);
      a.href = '#browse';
      a.addEventListener('click', (e) => { e.preventDefault(); closeWatch(); E.searchInput.value = ch; runSearch(); E.browse.scrollIntoView({ behavior: 'smooth' }); });
      add(a);
    }

    E.watchDesc.hidden = !v.description;
    if (v.description) E.watchDesc.textContent = String(v.description).slice(0, 420);

    E.watchTags.innerHTML = '';
    (Array.isArray(v.tags) ? v.tags : []).slice(0, 10).forEach((t) => {
      const name = typeof t === 'string' ? t : (t && (t.name || t.slug)) || '';
      if (!name) return;
      const a = el('a', 'tag-link', '#' + name);
      a.href = '#browse';
      a.addEventListener('click', (e) => { e.preventDefault(); closeWatch(); E.searchInput.value = name; runSearch(); E.browse.scrollIntoView({ behavior: 'smooth' }); });
      E.watchTags.append(a);
    });
  }

  function closeWatch() {
    if (!E.watch.open) return;
    E.watchPlayer.innerHTML = '';
    if (typeof E.watch.close === 'function') E.watch.close();
    else E.watch.removeAttribute('open');
    E.body.classList.remove('modal-open');
    const u = new URLSearchParams(location.search);
    u.delete('v');
    setUrl(u.toString() ? '?' + u.toString() : location.pathname);
  }
  E.watchClose.addEventListener('click', closeWatch);
  E.watch.addEventListener('cancel', () => { E.body.classList.remove('modal-open'); });
  E.watch.addEventListener('close', () => {
    E.watchPlayer.innerHTML = '';
    E.body.classList.remove('modal-open');
    const u = new URLSearchParams(location.search);
    u.delete('v');
    setUrl(u.toString() ? '?' + u.toString() : location.pathname);
  });
  // click on backdrop closes
  E.watch.addEventListener('click', (ev) => {
    const r = E.watch.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) closeWatch();
  });
  E.watchOpenTab.addEventListener('click', (e) => {
    if (!E.watchOpenTab.href || E.watchOpenTab.href === '#') e.preventDefault();
  });

  /* ---------- hero ---------- */
  E.heroPlay.addEventListener('click', () => {
    if (state.items && state.items.length) return openWatch(state.items[0].id, state.items[0]);
    if (state.demo) return toast('Add PORNAPI_KEY to stream the live library.');
    getJSON('/api/videos?per_page=1&orderby=release_date&order=desc')
      .then((d) => { if (d.items && d.items[0]) openWatch(d.items[0].id, d.items[0]); })
      .catch(() => toast('The library is busy — try again in a moment.'));
  });

  /* ---------- age gate ---------- */
  const hasAgeCookie = () => document.cookie.split('; ').some((c) => c.startsWith('sh_age=1'));
  function openGate() {
    if (!E.ageGate) return;
    if (typeof E.ageGate.showModal === 'function') {
      if (!E.ageGate.open) E.ageGate.showModal();
    } else E.ageGate.setAttribute('open', '');
    E.body.classList.add('modal-open');
  }
  E.gateEnter.addEventListener('click', () => {
    document.cookie = 'sh_age=1; max-age=' + 60 * 60 * 24 * 365 + '; path=/; SameSite=Lax';
    if (typeof E.ageGate.close === 'function') E.ageGate.close();
    else E.ageGate.removeAttribute('open');
    E.body.classList.remove('modal-open');
    toast('Welcome — enjoy the good stuff.');
  });
  E.reopenGate.addEventListener('click', (e) => { e.preventDefault(); openGate(); });
  E.ageGate.addEventListener('cancel', (e) => { e.preventDefault(); }); // must choose explicitly

  /* ---------- mobile menu ---------- */
  function closeMobileMenu() {
    E.mobileMenu.hidden = true;
    E.menuBtn.setAttribute('aria-expanded', 'false');
  }
  E.menuBtn.addEventListener('click', () => {
    const open = E.mobileMenu.hidden;
    E.mobileMenu.hidden = !open;
    E.menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (ev) => {
    if (!E.mobileMenu.hidden && !ev.target.closest('#mobileMenu') && !ev.target.closest('#menuBtn')) closeMobileMenu();
  });

  /* ---------- compact header on scroll (mobile) ---------- */
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const compact = window.matchMedia('(max-width: 640px)').matches && y > 180;
    E.header.classList.toggle('is-min', compact);
    lastY = y;
  }, { passive: true });

  /* search icon (mobile) reveals the search field */
  E.searchBtn.addEventListener('click', () => {
    E.header.classList.remove('is-min');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => E.searchInput.focus(), 250);
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', (ev) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (ev.key === '/' && !typing) {
      ev.preventDefault();
      E.header.classList.remove('is-min');
      E.searchInput.focus();
    }
    if (ev.key === 'Escape') closeMobileMenu();
  });

  /* ---------- init ---------- */
  async function init() {
    E.year.textContent = String(new Date().getFullYear());
    if (!hasAgeCookie()) setTimeout(openGate, 250);

    const shell = document.querySelector('.site-shell');
    if (shell && shell.dataset.keyConfigured) {
      config = { keyConfigured: shell.dataset.keyConfigured === 'true' };
    } else {
      try { config = await getJSON('/api/config'); } catch { config = { keyConfigured: true }; }
    }

    readUrl();
    if (state.q) {
      [...E.chips.children].forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      load();
    } else {
      // setFeed() owns the initial request; calling load() again here doubled
      // quota usage and could leave two competing requests on slow connections.
      setFeed(state.feed, { push: false });
    }
    loadStats();
  }

  init();
}
