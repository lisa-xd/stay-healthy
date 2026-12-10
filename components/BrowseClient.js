'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FEEDS,
  SOURCE_LABELS,
  SOURCES,
  fmtNum,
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError || '');

  const reqSeqRef = useRef(0);
  const searchDebounceRef = useRef(null);
  const browseRef = useRef(null);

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
    setError(initialError || '');
  }, [initialState, initialData, initialError]);

  const featured = items[0] || null;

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

  const scrollToBrowse = () => {
    if (browseRef.current) {
      const y = browseRef.current.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const jumpToCollection = (nextFeed) => {
    handleSelectFeed(nextFeed);
    scrollToBrowse();
  };

  const jumpToTopic = (topic) => {
    clearTimeout(searchDebounceRef.current);
    setSearchInput(topic);
    setQ(topic);
    setPage(1);
    syncUrl({ source, feed, q: topic, page: 1 });
    fetchVideos({
      nextSource: source,
      nextFeed: feed,
      nextQ: topic,
      nextPage: 1,
      nextOrderby: orderby,
      nextOrder: order,
    });
    scrollToBrowse();
  };

  const QUICK_PICKS = [
    {
      num: '01',
      feed: 'new',
      title: 'Fresh Releases',
      desc: 'Newest additions updated continuously',
      accent: 'rose',
      Icon: PlayIcon,
    },
    {
      num: '02',
      feed: 'trending',
      title: 'Trending Now',
      desc: 'Most watched picks right now',
      accent: 'peach',
      Icon: FlameIcon,
    },
    {
      num: '03',
      feed: '4k',
      title: '4K Ultra HD',
      desc: 'Sharp high-definition streams',
      accent: 'mint',
      Icon: BoltIcon,
    },
    {
      num: '04',
      feed: 'longest',
      title: 'Full Length',
      desc: 'Extended uninterrupted sessions',
      accent: 'violet',
      Icon: ClockIcon,
    },
  ];

  const QUICK_TOPICS = ['HD', 'POV', 'Amateur', 'Latina', 'Massage', 'Brunette'];

  return (
    <div className="site-shell">
      <SiteHeader
        activeFeed={feed}
        searchValue={searchInput}
        onSelectFeed={handleSelectFeed}
        onSearchChange={handleSearchChange}
      />

      <main className="main-content">
        {/* ══════════════ CLEAN SPLIT HERO + QUICK DISCOVER ══════════════ */}
        <section className="hero" aria-labelledby="heroTitle">
          <div className="hero-glow" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow">18+ Curated Dark Cinema</p>
              <h1 id="heroTitle">
                Stay <span className="grad-text">Healthy.</span>
                <br />
                Feel-good cinema, anytime.
              </h1>
              <p className="hero-lead">
                Explore thousands of HD and 4K titles in a calm, distraction-free theater made for every screen.
              </p>

              <div className="hero-actions">
                {featured ? (
                  <Link className="btn btn-primary btn-lg" href={watchHref(featured.id)}>
                    <PlayIcon size={18} />
                    <span>Watch Now</span>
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
            </div>

            <div className="hero-discover" aria-label="Quick collections">
              <div className="discover-grid">
                {QUICK_PICKS.map(({ num, feed: fId, title, desc, accent, Icon }) => {
                  const isCurrent = !q && feed === fId;
                  return (
                    <button
                      key={fId}
                      type="button"
                      className={`discover-tile accent-${accent} ${isCurrent ? 'is-selected' : ''}`}
                      onClick={() => jumpToCollection(fId)}
                    >
                      <div className="tile-top">
                        <span className="tile-num">{num}</span>
                        <span className="tile-ico" aria-hidden="true">
                          <Icon size={17} />
                        </span>
                      </div>
                      <div className="tile-body">
                        <span className="tile-title">{title}</span>
                        <span className="tile-desc">{desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="discover-topics">
                <span className="topics-label">Quick topics</span>
                <div className="topics-row">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      className={`topic-jump ${q.toLowerCase() === topic.toLowerCase() ? 'is-active' : ''}`}
                      onClick={() => jumpToTopic(topic)}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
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
