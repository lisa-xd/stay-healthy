/* ============================================================================
   STAY HEALTHY — front-end
   Talks to /api/* on this origin backed by free multi-source embed providers
   (Eporner, RedTube, Dailymotion, PeerTube, Internet Archive). No API key needed.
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
    sourceSelect: $('#sourceSelect'),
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
  const SOURCES = {
    all: 'All sources',
    eporner: 'Eporner',
    pornhub: 'Pornhub',
    redtube: 'RedTube',
  };

  const FEEDS = {
    new:         { label: 'New releases',  orderby: 'release_date', order: 'desc', sub: 'Fresh across free video libraries — newest first.' },
    trending:    { label: 'Trending now',  orderby: 'views',        order: 'desc', sub: 'Most popular videos right now.' },
    'most-viewed': { label: 'Most viewed', orderby: 'views',        order: 'desc', sub: 'Top-viewed picks across providers.' },
    '4k':        { label: 'Ultra HD · 4K', orderby: 'release_date', order: 'desc', sub: 'Crisp high-resolution picks.', has_4k: 1 },
    longest:     { label: 'Full length',   orderby: 'duration',     order: 'desc', sub: 'Settle in — longest sessions first.' },
  };

  const state = {
    source: 'all',
    feed: 'new',
    q: '',
    page: 1,
    perPage: 24,
    items: [],
    pagination: null,
    reqSeq: 0,
    lastParams: null,
  };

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
    const timer = setTimeout(() => controller.abort(), 16000);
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
    E.liveDot.classList.toggle('is-error', mode === 'error');
    $('.status-text', E.liveDot).textContent =
      mode === 'live' ? 'Live' : mode === 'error' ? 'Offline' : '…';
  }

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

  /* ---------- card ---------- */
  function cardFor(v, idx) {
    const card = el('button', 'card');
    card.type = 'button';
    card.dataset.id = String(v.id ?? '');
    card.setAttribute('aria-label', 'Play: ' + (v.title || 'video'));
    card.style.animationDelay = Math.min(idx * 30, 280) + 'ms';

    const thumb = el('div', 'card-thumb');

    // decorative fallback behind poster image while loading
    const fallback = el('div', 'card-fallback');
    const hue = (idx * 47 + 320) % 360;
    fallback.style.background =
      `radial-gradient(70% 65% at 25% 20%, hsla(${hue},90%,70%,.20), transparent 70%),` +
      `radial-gradient(65% 65% at 80% 90%, hsla(${(hue + 60) % 360},85%,65%,.16), transparent 70%),` +
      `linear-gradient(160deg, #141417, #0a0a0c)`;
    fallback.append(icon('i-heart', 30));
    thumb.append(fallback);

    const poster = safeUrl(v.poster && (v.poster.local_url || v.poster));
    if (poster) {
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
    const channelName = (v.channel && v.channel.name) || v.source_label || '';
    if (channelName) sub.append(el('span', 'sub-channel', channelName));
    if (channelName && v.views != null) sub.append(el('span', 'sep', '·'));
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
    p.set('source', state.source);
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

    if (state.q) {
      const f = FEEDS[state.feed] || FEEDS.new;
      const p = new URLSearchParams({
        source: state.source,
        q: state.q,
        page: String(state.page),
        per_page: String(state.perPage),
        orderby: f.orderby,
        order: f.order,
      });
      state.lastParams = p;
      try {
        const data = await getJSON('/api/search?' + p);
        if (seq !== state.reqSeq) return;
        finishLoad(data, 'Search results');
      } catch (err) {
        if (seq !== state.reqSeq) return;
        failLoad(err);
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
    setLive('live');

    if (!items.length) {
      E.grid.innerHTML = '';
      E.grid.setAttribute('aria-busy', 'false');
      showState(
        'empty',
        state.q ? 'No results for “' + state.q + '”' : 'No videos returned',
        state.q
          ? 'Try a shorter word, switch Source, or browse a collection instead.'
          : 'This source did not return videos for this filter. Try switching Source above.',
        { retry: true }
      );
      E.pager.hidden = true;
      return;
    }

    renderItems(items);
    const sourceLabel = SOURCES[state.source] || 'All sources';
    E.browseTitle.textContent = state.q ? 'Results for “' + state.q + '”' : 'Explore the library';
    E.browseSub.textContent = state.q
      ? `${sourceLabel} · ${fmtNum(state.pagination ? state.pagination.total : items.length)} matches`
      : `${sourceLabel} · ${(FEEDS[state.feed] || FEEDS.new).sub}`;
    renderPager();
  }

  function failLoad(err) {
    const status = err && err.status;
    let title = 'The library is taking a moment';
    let text = (err && err.message) || 'Something interrupted the request. Give it another try or switch Source.';
    if (status === 504 || (err && err.code === 'CLIENT_TIMEOUT')) {
      title = 'The source timed out';
      text = 'That provider did not respond in time. Try again or pick another Source.';
    }

    setLive('error');
    E.grid.innerHTML = '';
    E.grid.setAttribute('aria-busy', 'false');
    E.pager.hidden = true;
    showState('error', title, text, { retry: true });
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
    try {
      const s = await getJSON('/api/stats?source=' + encodeURIComponent(state.source));
      renderStats(s);
    } catch { /* keep placeholders */ }
  }

  function renderStats(s) {
    if (!s) return;
    const n = $('[data-stat="videos"]');
    if (n && s.total_videos != null) n.textContent = fmtNum(s.total_videos);
    const srcEl = $('[data-stat="sources"]');
    if (srcEl) srcEl.textContent = state.source === 'all' ? '3' : (SOURCES[state.source] || '1');
  }

  E.stateRetry.addEventListener('click', () => {
    if (!E.stateRetry.disabled) load();
  });

  /* ---------- source & feed switching ---------- */
  if (E.sourceSelect) {
    E.sourceSelect.addEventListener('change', () => {
      state.source = SOURCES[E.sourceSelect.value] ? E.sourceSelect.value : 'all';
      state.page = 1;
      syncUrl();
      load();
      loadStats();
    });
  }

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
    if (state.source && state.source !== 'all') p.set('source', state.source);
    if (state.q) p.set('q', state.q);
    else if (state.feed !== 'new') p.set('feed', state.feed);
    if (state.page > 1) p.set('page', String(state.page));
    const qs = p.toString();
    setUrl(qs ? '?' + qs : location.pathname);
  }

  function readUrl() {
    const p = new URLSearchParams(location.search);
    if (p.get('source') && SOURCES[p.get('source')]) {
      state.source = p.get('source');
      if (E.sourceSelect) E.sourceSelect.value = state.source;
    }
    if (p.get('feed') && FEEDS[p.get('feed')]) state.feed = p.get('feed');
    if (p.get('q')) { state.q = p.get('q'); E.searchInput.value = state.q; E.searchClear.hidden = false; }
    if (p.get('page')) state.page = Math.max(1, parseInt(p.get('page'), 10) || 1);
    const v = p.get('v');
    if (v) setTimeout(() => openWatch(v), 350);
  }

  /* ---------- watch dialog ---------- */
  function clearWatchMedia() {
    const vid = E.watchPlayer.querySelector('video');
    if (vid) {
      try { vid.pause(); } catch {}
      vid.removeAttribute('src');
      try { vid.load(); } catch {}
    }
    E.watchPlayer.innerHTML = '';
  }

  function removeExtraWatchControls() {
    const actions = E.watch.querySelector('.watch-actions');
    if (!actions) return;
    actions.querySelectorAll('.watch-extra').forEach((n) => n.remove());
  }

  function renderIframePlayer(v) {
    const src = safeUrl(v.playback_url || v.embed_url);
    if (!src) {
      clearWatchMedia();
      const box = el('div', 'watch-skeleton');
      box.append(icon('i-bolt', 26), el('span', null, 'No playable stream or embed found for this video.'));
      E.watchPlayer.append(box);
      return;
    }
    clearWatchMedia();
    const frame = document.createElement('iframe');
    frame.src = src;
    frame.title = v.title || 'Video player';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.setAttribute('allowfullscreen', '');
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.addEventListener('load', () => { E.watchHint.textContent = 'Embed player · Tip: press Esc to close'; });
    E.watchPlayer.append(frame);
  }

  function renderVideoPlayer(v, streamUrl) {
    clearWatchMedia();
    const video = document.createElement('video');
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = 'metadata';
    const poster = safeUrl(v.poster && (v.poster.local_url || v.poster));
    if (poster) video.poster = poster;
    video.src = streamUrl;
    let fellBack = false;
    video.addEventListener('loadedmetadata', () => {
      E.watchHint.textContent = 'Proxied stream · No VPN needed';
    });
    video.addEventListener('error', () => {
      if (fellBack) return;
      fellBack = true;
      if (safeUrl(v.playback_url || v.embed_url)) {
        renderIframePlayer(v);
        E.watchHint.textContent = 'Switched to embed player';
      } else {
        clearWatchMedia();
        const box = el('div', 'watch-skeleton');
        box.append(icon('i-bolt', 26), el('span', null, 'Stream unavailable right now.'));
        E.watchPlayer.append(box);
      }
    });
    E.watchPlayer.append(video);
  }

  function mountWatchControls(v) {
    removeExtraWatchControls();
    const actions = E.watch.querySelector('.watch-actions');
    if (!actions) return;

    const streams = Array.isArray(v.streams) ? v.streams : [];
    if (streams.length > 1) {
      const wrap = el('label', 'sort watch-extra');
      const lbl = el('span', null, 'Quality');
      const sel = document.createElement('select');
      sel.setAttribute('aria-label', 'Video quality');
      streams.forEach((s, idx) => {
        const opt = document.createElement('option');
        opt.value = s.url;
        opt.textContent = s.quality || `Stream ${idx + 1}`;
        if (s.url === v.stream_url) opt.selected = true;
        sel.append(opt);
      });
      sel.addEventListener('change', () => {
        const existing = E.watchPlayer.querySelector('video');
        const currentTime = existing ? existing.currentTime : 0;
        renderVideoPlayer(v, sel.value);
        const nextVid = E.watchPlayer.querySelector('video');
        if (nextVid && currentTime > 0) {
          nextVid.addEventListener('loadedmetadata', () => {
            try { nextVid.currentTime = currentTime; } catch {}
          }, { once: true });
        }
      });
      wrap.append(lbl, sel);
      actions.insertBefore(wrap, E.watchOpenTab);
    }

    if (v.stream_url && safeUrl(v.playback_url || v.embed_url)) {
      let usingProxy = true;
      const toggleBtn = el('button', 'btn btn-ghost btn-sm watch-extra', 'Use embed player');
      toggleBtn.type = 'button';
      toggleBtn.addEventListener('click', () => {
        usingProxy = !usingProxy;
        if (usingProxy) {
          renderVideoPlayer(v, v.stream_url);
          toggleBtn.textContent = 'Use embed player';
        } else {
          renderIframePlayer(v);
          toggleBtn.textContent = 'Use proxy player';
        }
      });
      actions.insertBefore(toggleBtn, E.watchOpenTab);
    }
  }

  async function openWatch(id, fallbackItem) {
    if (!id) return;
    if (!E.watch.open) {
      if (typeof E.watch.showModal === 'function') E.watch.showModal();
      else E.watch.setAttribute('open', '');
      E.body.classList.add('modal-open');
    }
    const shell = E.watch.querySelector('.watch-shell');
    if (shell) shell.scrollTop = 0;
    clearWatchMedia();
    removeExtraWatchControls();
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

    const u = new URLSearchParams(location.search);
    u.set('v', id);
    setUrl('?' + u.toString());

    try {
      let player = null;
      try {
        player = await getJSON('/api/player/' + encodeURIComponent(id) + '?source=' + encodeURIComponent(state.source) + '&autoplay=1');
      } catch (playerError) {
        if (!fallbackItem || (!fallbackItem.playback_url && !fallbackItem.embed_url)) throw playerError;
      }

      const v = { ...(fallbackItem || {}), ...(player || {}) };
      renderWatchMeta(v);

      const embedSrc = safeUrl(v.playback_url || v.embed_url);
      if (embedSrc) {
        E.watchOpenTab.href = embedSrc;
        E.watchOpenTab.hidden = false;
      }

      if (v.stream_url) {
        renderVideoPlayer(v, v.stream_url);
        mountWatchControls(v);
        E.watchHint.textContent = 'Proxied stream · No VPN needed';
      } else if (embedSrc) {
        renderIframePlayer(v);
        E.watchHint.textContent = 'Tip: press Esc to close';
      } else {
        throw new Error('No playable stream or embed returned for this video.');
      }
    } catch (err) {
      clearWatchMedia();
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
    const ch = (v.channel && v.channel.name) || v.source_label || '';
    if (ch) {
      const a = el('a', null, ch);
      a.href = '#browse';
      a.addEventListener('click', (e) => {
        e.preventDefault();
        closeWatch();
        if (v.source && SOURCES[v.source]) {
          state.source = v.source;
          if (E.sourceSelect) E.sourceSelect.value = v.source;
          state.page = 1;
          syncUrl();
          load();
          loadStats();
        } else {
          E.searchInput.value = ch;
          runSearch();
        }
        E.browse.scrollIntoView({ behavior: 'smooth' });
      });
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
    clearWatchMedia();
    removeExtraWatchControls();
    if (typeof E.watch.close === 'function') E.watch.close();
    else E.watch.removeAttribute('open');
    E.body.classList.remove('modal-open');
    const u = new URLSearchParams(location.search);
    u.delete('v');
    setUrl(u.toString() ? '?' + u.toString() : location.pathname);
  }
  E.watchClose.addEventListener('click', closeWatch);
  E.watch.addEventListener('cancel', () => { clearWatchMedia(); E.body.classList.remove('modal-open'); });
  E.watch.addEventListener('close', () => {
    clearWatchMedia();
    removeExtraWatchControls();
    E.body.classList.remove('modal-open');
    const u = new URLSearchParams(location.search);
    u.delete('v');
    setUrl(u.toString() ? '?' + u.toString() : location.pathname);
  });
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
    getJSON('/api/videos?source=' + encodeURIComponent(state.source) + '&per_page=1&orderby=release_date&order=desc')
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
  E.ageGate.addEventListener('cancel', (e) => { e.preventDefault(); });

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
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const compact = window.matchMedia('(max-width: 640px)').matches && y > 180;
    E.header.classList.toggle('is-min', compact);
  }, { passive: true });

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

    readUrl();
    if (state.q) {
      [...E.chips.children].forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      load();
    } else {
      setFeed(state.feed, { push: false });
    }
    loadStats();
  }

  init();
}
