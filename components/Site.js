'use client';

import { useEffect } from 'react';
import boot from '@/lib/ui';

export default function Site() {
  useEffect(() => {
    boot();
  }, []);

  return (
    <>
      {/* ══════════════ ICON SPRITE (inline, no network) ══════════════ */}
      <svg className="sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
        <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.2c0-1 1.1-1.6 1.9-1.1l9.2 6a1.3 1.3 0 0 1 0 2.2l-9.2 6c-.8.5-1.9-.1-1.9-1.1V5.2Z"/></symbol>
        <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2"/><path d="m16.5 16.5 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></symbol>
        <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></symbol>
        <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></symbol>
        <symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20.3S3.8 15.6 3.8 9.9c0-2.8 2.2-5 4.6-5 1.6 0 2.9.9 3.6 2.1.7-1.2 2-2.1 3.6-2.1 2.4 0 4.6 2.2 4.6 5 0 5.7-8.2 10.4-8.2 10.4Z"/></symbol>
        <symbol id="i-flame" viewBox="0 0 24 24"><path d="M12.6 2.6c.6 3.5-1.9 4.9-3.3 7-1 1.5-1.6 2.9-1.6 4.4a4.3 4.3 0 0 0 8.6 0c0-1.2-.4-2.3-1.1-3.4 2.4 1.3 3.8 3.6 3.8 6.1A7.1 7.1 0 0 1 12 23h-.1a7.1 7.1 0 0 1-7-7.1c0-2.2.8-3.9 2-5.7 1.5-2.2 4.4-4.3 5.7-7.6Z"/></symbol>
        <symbol id="i-sparkles" viewBox="0 0 24 24"><path d="M11 3l1.4 3.9L16.3 8.3l-3.9 1.4L11 13.6 9.6 9.7 5.7 8.3l3.9-1.4L11 3Zm7 9.2 1 2.7 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1 1-2.7ZM5.6 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2L2.6 18l2.2-.8.8-2.2Z"/></symbol>
        <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 2.8 20 6v6.1c0 4.5-3.2 8.1-8 9.1-4.8-1-8-4.6-8-9.1V6l8-3.2Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="m8.6 12.1 2.3 2.3 4.5-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></symbol>
        <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13.4 2 4.8 13.2h5.4L9.4 22l8.8-11.4h-5.5L13.4 2Z"/></symbol>
        <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h13m-5-5.5L18.5 12 13 17.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></symbol>
        <symbol id="i-left" viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></symbol>
        <symbol id="i-right" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></symbol>
        <symbol id="i-external" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></symbol>
        <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></symbol>
        <symbol id="i-eye" viewBox="0 0 24 24"><path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.8"/></symbol>
      </svg>

      {/* ══════════════ AGE GATE ══════════════ */}
      <dialog id="ageGate" className="gate" aria-labelledby="gateTitle">
        <div className="gate-card">
          <div className="gate-badge" aria-hidden="true">
            <svg width="30" height="30"><use href="#i-shield"/></svg>
          </div>
          <h2 id="gateTitle">Are you 18 or older?</h2>
          <p className="gate-sub">Stay Healthy is for adults only. Please confirm your age to continue. We set one small cookie so we don’t ask again.</p>
          <div className="gate-actions">
            <button className="btn btn-primary" id="gateEnter" type="button">Yes, I’m 18+ — let’s go</button>
            <a className="btn btn-ghost" href="https://www.google.com/" rel="noopener">No, take me back</a>
          </div>
          <p className="gate-foot"><svg width="14" height="14" aria-hidden="true"><use href="#i-shield"/></svg> We never store personal data — this is just an age check.</p>
        </div>
      </dialog>

      <div className="site-shell">
        <header className="site-header" id="top">
          <div className="container header-inner">
            <a className="brand" href="#top" aria-label="Stay Healthy — home">
              <img src="/assets/img/logo.svg" alt="Stay Healthy" width="260" height="64" />
            </a>

            <nav className="nav" id="desktopNav" aria-label="Primary">
              <a href="#browse" data-jump="new">New</a>
              <a href="#browse" data-jump="trending">Trending</a>
              <a href="#browse" data-jump="4k">4K</a>
              <a href="#browse" data-jump="most-viewed">Most viewed</a>
            </nav>

            <form className="search" id="searchForm" role="search" autoComplete="off">
              <svg className="search-icon" width="18" height="18" aria-hidden="true"><use href="#i-search"/></svg>
              <input id="searchInput" name="q" type="search" placeholder="Search videos, tags, topics…"
                     aria-label="Search videos" enterKeyHint="search" spellCheck="false" maxLength="100" />
              <kbd className="search-hint" aria-hidden="true">/</kbd>
              <button className="search-clear" id="searchClear" type="button" aria-label="Clear search" hidden>
                <svg width="16" height="16" aria-hidden="true"><use href="#i-close"/></svg>
              </button>
            </form>

            <div className="header-actions">
              <span className="status-dot" id="liveDot" title="Library connection">
                <span className="dot" aria-hidden="true"></span><span className="status-text">Live</span>
              </span>
              <button className="icon-btn search-btn" id="searchBtn" type="button" aria-label="Search">
                <svg width="20" height="20" aria-hidden="true"><use href="#i-search"/></svg>
              </button>
              <button className="icon-btn menu-btn" id="menuBtn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobileMenu">
                <svg width="22" height="22" aria-hidden="true"><use href="#i-menu"/></svg>
              </button>
            </div>
          </div>

          <div className="mobile-menu" id="mobileMenu" hidden>
            <nav aria-label="Mobile">
              <a href="#browse" data-jump="new">New</a>
              <a href="#browse" data-jump="trending">Trending</a>
              <a href="#browse" data-jump="4k">4K</a>
              <a href="#browse" data-jump="most-viewed">Most viewed</a>
            </nav>
          </div>
        </header>

        <main>
          <section className="hero" aria-labelledby="heroTitle">
            <div className="hero-glow" aria-hidden="true"></div>
            <div className="hero-grid-lines" aria-hidden="true"></div>

            <div className="container hero-inner">
              <div className="hero-copy">
                <p className="pill"><span className="pulse" aria-hidden="true"></span> Multi-source free streaming · 5 open libraries</p>
                <h1 id="heroTitle">Stay <span className="grad-text">Healthy.</span><br />Stay happy, stay tuned.</h1>
                <p className="hero-sub">
                  Stream from five free video libraries in one dark interface — instant thumbnails,
                  free embed players, and zero API key setup required.
                </p>

                <div className="hero-cta">
                  <button className="btn btn-primary btn-lg" id="heroPlay" type="button">
                    <svg width="18" height="18" aria-hidden="true"><use href="#i-play"/></svg>
                    Play something great
                  </button>
                  <a className="btn btn-ghost btn-lg" href="#browse">
                    Browse the library
                    <svg width="18" height="18" aria-hidden="true"><use href="#i-arrow"/></svg>
                  </a>
                </div>

                <dl className="hero-stats" id="heroStats" aria-live="polite">
                  <div><dt>Videos</dt><dd data-stat="videos">—</dd></div>
                  <div><dt>Sources</dt><dd data-stat="sources">5</dd></div>
                  <div><dt>Embeds</dt><dd data-stat="embeds">Free</dd></div>
                  <div><dt>API Key</dt><dd data-stat="key">None</dd></div>
                </dl>
              </div>

              <div className="hero-art" aria-hidden="true">
                <div className="art-card art-card-a">
                  <div className="art-thumb">
                    <svg viewBox="0 0 64 64" width="54" height="54"><use href="#i-heart"/></svg>
                    <span className="art-play"><svg width="22" height="22"><use href="#i-play"/></svg></span>
                  </div>
                  <div className="art-meta"><span className="art-line w70"></span><span className="art-line w40"></span></div>
                </div>
                <div className="art-card art-card-b">
                  <div className="art-thumb alt">
                    <svg viewBox="0 0 64 64" width="46" height="46"><use href="#i-sparkles"/></svg>
                  </div>
                  <div className="art-meta"><span className="art-line w55"></span><span className="art-line w30"></span></div>
                </div>
                <div className="art-badge art-badge-4k">4K</div>
                <div className="art-badge art-badge-live"><span className="pulse" aria-hidden="true"></span> LIVE</div>
              </div>
            </div>
          </section>

          <section className="strip container" aria-label="Why Stay Healthy">
            <div className="strip-item">
              <span className="strip-ico pink"><svg width="18" height="18"><use href="#i-bolt"/></svg></span>
              <div><b>Instant playback</b><small>Free embed players from 5 open providers.</small></div>
            </div>
            <div className="strip-item">
              <span className="strip-ico mint"><svg width="18" height="18"><use href="#i-shield"/></svg></span>
              <div><b>Adults only · 18+</b><small>Age-gated, privacy-first experience.</small></div>
            </div>
            <div className="strip-item">
              <span className="strip-ico peach"><svg width="18" height="18"><use href="#i-sparkles"/></svg></span>
              <div><b>No API key needed</b><small>Live thumbnails and streams work out of the box.</small></div>
            </div>
            <div className="strip-item">
              <span className="strip-ico violet"><svg width="18" height="18"><use href="#i-eye"/></svg></span>
              <div><b>Every screen</b><small>Pixel-perfect on phone, tablet &amp; desktop.</small></div>
            </div>
          </section>

          <section className="browse container" id="browse" aria-labelledby="browseTitle">
            <div className="browse-head">
              <div className="browse-title-wrap">
                <h2 id="browseTitle">Explore the library</h2>
                <p className="browse-sub" id="browseSub">Streaming live from free embed providers.</p>
              </div>

              <div className="browse-controls">
                <label className="sort" htmlFor="sourceSelect">
                  <span>Source</span>
                  <select id="sourceSelect" defaultValue="all">
                    <option value="all">All sources</option>
                    <option value="eporner">Eporner</option>
                    <option value="redtube">RedTube</option>
                    <option value="dailymotion">Dailymotion</option>
                    <option value="peertube">PeerTube</option>
                    <option value="archive">Internet Archive</option>
                  </select>
                </label>

                <label className="sort" htmlFor="sortSelect">
                  <span>Sort</span>
                  <select id="sortSelect">
                    <option value="release_date:desc">Newest first</option>
                    <option value="views:desc">Most viewed</option>
                    <option value="duration:desc">Longest</option>
                    <option value="duration:asc">Shortest</option>
                    <option value="title:asc">A → Z</option>
                    <option value="release_date:asc">Oldest first</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="chips" id="chips" role="tablist" aria-label="Collections">
              <button className="chip is-active" data-feed="new" role="tab" aria-selected="true">
                <svg width="15" height="15" aria-hidden="true"><use href="#i-play"/></svg> New
              </button>
              <button className="chip" data-feed="trending" role="tab" aria-selected="false">
                <svg width="15" height="15" aria-hidden="true"><use href="#i-flame"/></svg> Trending
              </button>
              <button className="chip" data-feed="most-viewed" role="tab" aria-selected="false">
                <svg width="15" height="15" aria-hidden="true"><use href="#i-eye"/></svg> Most viewed
              </button>
              <button className="chip" data-feed="4k" role="tab" aria-selected="false">
                <b className="chip-4k">4K</b> Ultra HD
              </button>
              <button className="chip" data-feed="longest" role="tab" aria-selected="false">
                <svg width="15" height="15" aria-hidden="true"><use href="#i-clock"/></svg> Full length
              </button>
            </div>

            <div className="grid" id="grid" aria-live="polite" aria-busy="true">
            </div>

            <div className="grid-state" id="gridState" hidden>
              <div className="state-ico" id="stateIco"></div>
              <h3 id="stateTitle">Something went quiet…</h3>
              <p id="stateText">We couldn’t reach the library just now.</p>
              <button className="btn btn-ghost" id="stateRetry" type="button">Try again</button>
            </div>

            <nav className="pager" id="pager" aria-label="Pages" hidden>
              <button className="btn btn-ghost pager-btn" id="prevPage" type="button">
                <svg width="18" height="18" aria-hidden="true"><use href="#i-left"/></svg> Prev
              </button>
              <span className="pager-info" id="pagerInfo">Page 1</span>
              <button className="btn btn-ghost pager-btn" id="nextPage" type="button">
                Next <svg width="18" height="18" aria-hidden="true"><use href="#i-right"/></svg>
              </button>
            </nav>
          </section>
        </main>

        <footer className="site-footer">
          <div className="container footer-inner">
            <div className="footer-brand">
              <img src="/assets/img/logo.svg" alt="Stay Healthy" width="220" height="54" loading="lazy" />
              <p>A calmer, cleaner way to unwind. Built for adults — <b>18+ only</b>.</p>
              <div className="footer-social" aria-label="Shortcuts">
                <a className="chip-mini" href="#browse">New</a>
                <a className="chip-mini" href="#browse">Trending</a>
                <a className="chip-mini" href="#browse">4K</a>
              </div>
            </div>

            <div className="footer-col">
              <h4>Explore</h4>
              <a href="#browse">New releases</a>
              <a href="#browse">Trending now</a>
              <a href="#browse">Ultra HD</a>
              <a href="#browse">Full length</a>
            </div>

            <div className="footer-col">
              <h4>About</h4>
              <a href="#top">Home</a>
              <a href="#browse">Library</a>
              <a href="#ageGate" id="reopenGate">Age verification</a>
            </div>

            <div className="footer-col footer-note">
              <h4>Good to know</h4>
              <p>Content is served through public embed APIs (Eporner, RedTube, Dailymotion, PeerTube &amp; Internet Archive). Stay Healthy never hosts video files.</p>
              <p className="muted-small">No personal data is collected. Must be 18 or older to enter.</p>
            </div>
          </div>

          <div className="container footer-bottom">
            <span>© <span id="year">2026</span> Stay Healthy. All rights reserved.</span>
            <span className="badge-18">18+</span>
            <span>Made with care · <a href="#top">Back to top ↑</a></span>
          </div>
        </footer>
      </div>

      {/* ══════════════ WATCH DIALOG ══════════════ */}
      <dialog id="watch" className="watch" aria-labelledby="watchTitle">
        <div className="watch-shell">
          <button className="watch-close" id="watchClose" type="button" aria-label="Close player">
            <svg width="20" height="20" aria-hidden="true"><use href="#i-close"/></svg>
          </button>

          <div className="watch-player" id="watchPlayer">
            <div className="watch-skeleton"><span className="spinner" aria-hidden="true"></span> Loading player…</div>
          </div>

          <div className="watch-body">
            <h3 id="watchTitle">Loading…</h3>
            <div className="watch-meta" id="watchMeta"></div>
            <p className="watch-desc" id="watchDesc" hidden></p>
            <div className="watch-tags" id="watchTags"></div>
            <div className="watch-actions">
              <a className="btn btn-ghost btn-sm" id="watchOpenTab" href="#" target="_blank" rel="noopener">
                <svg width="16" height="16" aria-hidden="true"><use href="#i-external"/></svg>
                Open player in new tab
              </a>
              <span className="watch-hint" id="watchHint"></span>
            </div>
          </div>
        </div>
      </dialog>

      <div className="toast" id="toast" role="status" aria-live="polite"></div>
    </>
  );
}
