'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FEEDS,
  SOURCE_LABELS,
  SOURCES,
  fmtNum,
  fmtViews,
  safeUrl,
  watchHref,
} from '@/lib/format';
import {
  ArrowRightIcon,
  BoltIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  FlameIcon,
  PlayIcon,
  SearchIcon,
  SparklesIcon,
} from './Icons';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import VideoCard from './VideoCard';
import AgeGate from './AgeGate';

const FEED_LIST = [
  { id: 'new', label: 'New', Icon: PlayIcon },
  { id: 'trending', label: 'Trending', Icon: FlameIcon },
  { id: 'most-viewed', label: 'Most viewed', Icon: SparklesIcon },
  { id: '4k', label: '4K UHD', Icon: BoltIcon },
  { id: 'longest', label: 'Full length', Icon: ClockIcon },
];

export default function BrowseClient({
  initialState,
  initialData,
  initialStats,
  initialError = '',
}) {
  const [source, setSource] = useState(initialState.source || 'all');
  const [feed, setFeed] = useState(initialState.feed || 'new');
  const [q, setQ] = useState(initialState.q || '');
  const [searchInput, setSearchInput] = useState(initialState.q || '');
  const [page, setPage] = useState(initialState.page || 1);
  const [orderby, setOrderby] = useState(initialState.orderby || 'release_date');
  const [order, setOrder] = useState(initialState.order || 'desc');

  const [items, setItems] = useState(initialData?.items || []);
  const [pagination, setPagination] = useState(initialData?.pagination || null);
  const [stats, setStats] = useState(initialStats || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError || '');

  const [spotlight, setSpotlight] = useState(
    (initialData?.items && initialData.items[0]) || null
  );
  const [spotlightImgLoaded, setSpotlightImgLoaded] = useState(false);
  const [spotlightImgErr, setSpotlightImgErr] = useState(false);

  const reqSeqRef = useRef(0);
  const searchDebounceRef = useRef(null);
  const browseRef = useRef(null);
  const spotlightImgRef = useRef(null);

  useEffect(() => {
    setSource(initialState.source || 'all');
    setFeed(initialState.feed || 'new');
    setQ(initialState.q || '');
    setSearchInput(initialState.q || '');
    setPage(initialState.page || 1);
    setOrderby(initialState.orderby || 'release_date');
    setOrder(initialState.order || 'desc');
    setItems(initialData?.items || []);
    setPagination(initialData?.pagination || null);
    setStats(initialStats || null);
    setError(initialError || '');
    if (initialData?.items && initialData.items[0]) {
      setSpotlight(initialData.items[0]);
    }
  }, [initialState, initialData, initialStats, initialError]);

  const featured = useMemo(() => spotlight || items[0] || null, [spotlight, items]);
  const featuredPoster = safeUrl(featured?.poster?.local_url || featured?.poster);

  useEffect(() => {
    setSpotlightImgLoaded(false);
    setSpotlightImgErr(false);
    const img = spotlightImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setSpotlightImgLoaded(true);
    }
  }, [featuredPoster]);

  const syncUrl = useCallback((next) => {
    try {
      const p = new URLSearchParams();
      if (next.source && next.source !== 'all') p.set('source', next.source);
      if (next.q) p.set('q', next.q);
      else if (next.feed && next.feed !== 'new') p.set('feed', next.feed);
      if (next.page && next.page > 1) p.set('page', String(next.page));
      const qs = p.toString();
      window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
    } catch {
      /* ignore sandboxed history restrictions */
    }
  }, []);

  const fetchStats = useCallback(async (src) => {
    try {
      const res = await fetch(`/api/stats?source=${encodeURIComponent(src)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data === 'object') setStats(data);
    } catch {
      /* keep existing stats */
    }
  }, []);

  const fetchVideos = useCallback(
    async ({ nextSource, nextFeed, nextQ, nextPage, nextOrderby, nextOrder }) => {
      const seq = ++reqSeqRef.current;
      setLoading(true);
      setError('');

      const f = FEEDS[nextFeed] || FEEDS.new;
      const params = new URLSearchParams({
        source: nextSource,
        page: String(nextPage),
        per_page: '24',
        orderby: nextOrderby,
        order: nextOrder,
      });

      let endpoint = '/api/videos';
      if (nextQ) {
        endpoint = '/api/search';
        params.set('q', nextQ);
      } else if (f.has_4k) {
        params.set('has_4k', '1');
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);

      try {
        const res = await fetch(`${endpoint}?${params.toString()}`, {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (seq !== reqSeqRef.current) return;

        if (!res.ok || !data || data.error) {
          throw new Error(
            (data && (data.error || data.message)) ||
              `Provider error (${res.status}). Try another source or retry.`
          );
        }

        const nextItems = Array.isArray(data.items) ? data.items : [];
        setItems(nextItems);
        setPagination(data.pagination || null);
        if (nextItems[0] && !nextQ && nextPage === 1) {
          setSpotlight(nextItems[0]);
        }
      } catch (err) {
        if (seq !== reqSeqRef.current) return;
        const msg =
          err?.name === 'AbortError'
            ? 'The provider took too long to respond. Try again or switch source.'
            : err?.message || 'Could not load videos right now.';
        setError(msg);
        setItems([]);
        setPagination(null);
      } finally {
        clearTimeout(timer);
        if (seq === reqSeqRef.current) setLoading(false);
      }
    },
    []
  );

  function handleSelectFeed(nextFeed) {
    const f = FEEDS[nextFeed] || FEEDS.new;
    const nextState = {
      nextSource: source,
      nextFeed: f.id,
      nextQ: '',
      nextPage: 1,
      nextOrderby: f.orderby,
      nextOrder: f.order,
    };
    setFeed(f.id);
    setQ('');
    setSearchInput('');
    setPage(1);
    setOrderby(f.orderby);
    setOrder(f.order);
    syncUrl({ source, feed: f.id, q: '', page: 1 });
    fetchVideos(nextState);
  }

  function handleSourceChange(nextSource) {
    const valid = SOURCE_LABELS[nextSource] ? nextSource : 'all';
    setSource(valid);
    setPage(1);
    syncUrl({ source: valid, feed, q, page: 1 });
    fetchVideos({
      nextSource: valid,
      nextFeed: feed,
      nextQ: q,
      nextPage: 1,
      nextOrderby: orderby,
      nextOrder: order,
    });
    fetchStats(valid);
  }

  function handleSortChange(val) {
    const [nextOrderby, nextOrder] = val.split(':');
    setOrderby(nextOrderby || 'release_date');
    setOrder(nextOrder || 'desc');
    setPage(1);
    fetchVideos({
      nextSource: source,
      nextFeed: feed,
      nextQ: q,
      nextPage: 1,
      nextOrderby: nextOrderby || 'release_date',
      nextOrder: nextOrder || 'desc',
    });
  }

  function handleSearchChange(val) {
    setSearchInput(val);
    clearTimeout(searchDebounceRef.current);
    const trimmed = val.trim();
    if (trimmed.length === 1) return;

    searchDebounceRef.current = setTimeout(() => {
      const activeQuery = trimmed.length >= 2 ? trimmed : '';
      setQ(activeQuery);
      setPage(1);
      syncUrl({ source, feed, q: activeQuery, page: 1 });
      fetchVideos({
        nextSource: source,
        nextFeed: feed,
        nextQ: activeQuery,
        nextPage: 1,
        nextOrderby: orderby,
        nextOrder: order,
      });
    }, 360);
  }

  function handlePageChange(nextPage) {
    setPage(nextPage);
    syncUrl({ source, feed, q, page: nextPage });
    fetchVideos({
      nextSource: source,
      nextFeed: feed,
      nextQ: q,
      nextPage,
      nextOrderby: orderby,
      nextOrder: order,
    });
    if (browseRef.current) {
      const y = browseRef.current.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  }

  function handleRetry() {
    fetchVideos({
      nextSource: source,
      nextFeed: feed,
      nextQ: q,
      nextPage: page,
      nextOrderby: orderby,
      nextOrder: order,
    });
  }

  const activeFeedObj = FEEDS[feed] || FEEDS.new;
  const sourceName = SOURCE_LABELS[source] || 'All sources';
  const totalCount = pagination?.total ?? items.length;
  const statVideos = stats?.total_videos ? fmtNum(stats.total_videos) : totalCount ? fmtNum(totalCount) : '—';

  return (
    <div className="site-shell">
      <SiteHeader
        activeFeed={feed}
        searchValue={searchInput}
        onSelectFeed={handleSelectFeed}
        onSearchChange={handleSearchChange}
      />

      <main className="main-content">
        {/* ══════════════ SPLIT HERO + LIVE SPOTLIGHT ══════════════ */}
        <section className="hero" aria-labelledby="heroTitle">
          <div className="hero-glow" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow">Direct Proxy Streaming · No VPN or API Key</p>
              <h1 id="heroTitle">
                Stay <span className="grad-text">Healthy.</span>
                <br />
                Stream straight, zero friction.
              </h1>
              <p className="hero-lead">
                Watch full HD and 4K videos from Eporner and Pornhub through our built-in server proxy. Every video opens on its own cinema page with quality controls and tailored suggestions.
              </p>

              <div className="hero-actions">
                {featured ? (
                  <Link className="btn btn-primary btn-lg" href={watchHref(featured.id)}>
                    <PlayIcon size={18} />
                    <span>Watch Spotlight</span>
                  </Link>
                ) : (
                  <a className="btn btn-primary btn-lg" href="#browse">
                    <PlayIcon size={18} />
                    <span>Start Watching</span>
                  </a>
                )}
                <a className="btn btn-ghost btn-lg" href="#browse">
                  <span>Explore Library</span>
                  <ArrowRightIcon size={18} />
                </a>
              </div>

              <dl className="hero-stats" aria-label="Library overview">
                <div className="hero-stat">
                  <dt>Catalog</dt>
                  <dd>{statVideos}</dd>
                </div>
                <div className="hero-stat">
                  <dt>Providers</dt>
                  <dd>{source === 'all' ? '2 Live' : sourceName}</dd>
                </div>
                <div className="hero-stat">
                  <dt>Playback</dt>
                  <dd>Proxy MP4</dd>
                </div>
                <div className="hero-stat">
                  <dt>Access</dt>
                  <dd>No VPN</dd>
                </div>
              </dl>
            </div>

            <div className="hero-spotlight">
              {featured ? (
                <Link
                  href={watchHref(featured.id)}
                  className="spotlight-card"
                  aria-label={`Watch featured video: ${featured.title}`}
                >
                  <div className="spotlight-media">
                    <div className="card-fallback" aria-hidden="true">
                      <PlayIcon size={34} />
                    </div>
                    {featuredPoster && !spotlightImgErr ? (
                      <img
                        ref={spotlightImgRef}
                        src={featuredPoster}
                        alt={featured.title || 'Featured video'}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={spotlightImgLoaded ? 'is-loaded' : ''}
                        onLoad={() => setSpotlightImgLoaded(true)}
                        onError={() => setSpotlightImgErr(true)}
                      />
                    ) : null}
                    <div className="spotlight-scrim" aria-hidden="true" />
                    <span className="spotlight-tag">Featured</span>
                    {featured.duration_formatted ? (
                      <span className="card-dur">{featured.duration_formatted}</span>
                    ) : null}
                    <span className="spotlight-play" aria-hidden="true">
                      <PlayIcon size={24} />
                    </span>
                  </div>
                  <div className="spotlight-info">
                    <h2 className="spotlight-title">{featured.title}</h2>
                    <p className="spotlight-meta">
                      <span>{featured.source_label || featured.channel?.name || 'Live'}</span>
                      {featured.views != null ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{fmtViews(featured.views)} views</span>
                        </>
                      ) : null}
                      {featured.has_4k ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="meta-4k">4K UHD</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="spotlight-card spotlight-placeholder" aria-hidden="true">
                  <div className="spotlight-media" />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ══════════════ BROWSE LIBRARY ══════════════ */}
        <section className="browse container" id="browse" ref={browseRef} aria-labelledby="browseTitle">
          <div className="browse-header">
            <div className="browse-heading">
              <h2 id="browseTitle">
                {q ? `Results for “${q}”` : activeFeedObj.title}
              </h2>
              <p className="browse-sub">
                {q
                  ? `${sourceName} · ${fmtNum(totalCount)} matching videos`
                  : `${sourceName} · ${activeFeedObj.sub}`}
              </p>
            </div>

            <div className="browse-controls">
              <div className="source-switch" role="group" aria-label="Filter by source">
                {SOURCES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`source-btn ${source === s.id ? 'is-active' : ''}`}
                    onClick={() => handleSourceChange(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <label className="sort-select" htmlFor="sortSelect">
                <span>Sort</span>
                <select
                  id="sortSelect"
                  value={`${orderby}:${order}`}
                  onChange={(e) => handleSortChange(e.target.value)}
                >
                  <option value="release_date:desc">Newest first</option>
                  <option value="views:desc">Most viewed</option>
                  <option value="duration:desc">Longest</option>
                  <option value="duration:asc">Shortest</option>
                  <option value="title:asc">A → Z</option>
                </select>
              </label>
            </div>
          </div>

          <div className="feed-tabs" role="tablist" aria-label="Collections">
            {FEED_LIST.map(({ id, label, Icon }) => {
              const active = !q && feed === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`feed-tab ${active ? 'is-active' : ''}`}
                  onClick={() => handleSelectFeed(id)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="video-grid" aria-busy="true" aria-label="Loading videos">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div key={idx} className="card sk" aria-hidden="true">
                  <div className="card-thumb" />
                  <div className="card-body">
                    <span className="sk-line" />
                    <span className="sk-line short" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="grid-state" role="alert">
              <div className="state-ico">
                <BoltIcon size={24} />
              </div>
              <h3>The library is taking a moment</h3>
              <p>{error}</p>
              <div className="state-actions">
                <button type="button" className="btn btn-primary" onClick={handleRetry}>
                  Try again
                </button>
                {source !== 'all' && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => handleSourceChange('all')}
                  >
                    Switch to All sources
                  </button>
                )}
              </div>
            </div>
          ) : !items.length ? (
            <div className="grid-state">
              <div className="state-ico">
                <SearchIcon size={24} />
              </div>
              <h3>{q ? `No videos found for “${q}”` : 'No videos returned'}</h3>
              <p>
                {q
                  ? 'Try a broader search term, switch sources, or return to the latest feed.'
                  : 'This filter returned no results right now. Try switching source or collection.'}
              </p>
              <div className="state-actions">
                {q ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSelectFeed('new')}
                  >
                    Clear search
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={handleRetry}>
                    Retry
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="video-grid">
              {items.map((video, idx) => (
                <VideoCard key={video.id} video={video} index={idx} />
              ))}
            </div>
          )}

          {pagination && pagination.total_pages > 1 && !loading && !error && (
            <nav className="pager" aria-label="Pagination">
              <button
                type="button"
                className="btn btn-ghost pager-btn"
                disabled={!pagination.has_prev}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                <ChevronLeftIcon size={17} />
                <span>Prev</span>
              </button>

              <span className="pager-info">
                Page {pagination.page} of {fmtNum(pagination.total_pages)}
              </span>

              <button
                type="button"
                className="btn btn-ghost pager-btn"
                disabled={!pagination.has_next}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                <span>Next</span>
                <ChevronRightIcon size={17} />
              </button>
            </nav>
          )}
        </section>
      </main>

      <SiteFooter />
      <AgeGate />
    </div>
  );
}
