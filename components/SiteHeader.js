'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CloseIcon,
  FlameIcon,
  GridIcon,
  PlayIcon,
  SearchIcon,
  SparklesIcon,
} from './Icons';

const NAV_ITEMS = [
  { feed: 'new', label: 'Explore' },
  { feed: 'trending', label: 'Trending' },
  { feed: '4k', label: '4K UHD' },
  { feed: 'longest', label: 'Full length' },
];

export default function SiteHeader({
  activeFeed = '',
  searchValue = '',
  onSelectFeed = null,
  onSearchChange = null,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(searchValue);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const desktopInputRef = useRef(null);
  const mobileInputRef = useRef(null);

  useEffect(() => {
    setQuery(searchValue);
  }, [searchValue]);

  useEffect(() => {
    const onKeyDown = (ev) => {
      const active = document.activeElement;
      const typing =
        active &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable);
      if (ev.key === '/' && !typing) {
        ev.preventDefault();
        if (window.matchMedia('(max-width: 767px)').matches) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileInputRef.current?.focus(), 60);
        } else {
          desktopInputRef.current?.focus();
        }
      } else if (ev.key === 'Escape' && mobileSearchOpen) {
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSearchOpen]);

  function navigateFeed(feed) {
    if (pathname === '/' && onSelectFeed) {
      onSelectFeed(feed);
      const browseEl = document.getElementById('browse');
      if (browseEl) browseEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const qs = feed && feed !== 'new' ? `?feed=${encodeURIComponent(feed)}#browse` : '/#browse';
    router.push(qs === '/#browse' ? '/#browse' : `/${qs}`);
  }

  function submitSearch(rawValue) {
    const term = String(rawValue || '').trim();
    if (pathname === '/' && onSearchChange) {
      onSearchChange(term);
      setMobileSearchOpen(false);
      const browseEl = document.getElementById('browse');
      if (browseEl) browseEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setMobileSearchOpen(false);
    if (term) {
      router.push(`/?q=${encodeURIComponent(term)}#browse`);
    } else {
      router.push('/#browse');
    }
  }

  function handleInputChange(val) {
    setQuery(val);
    if (pathname === '/' && onSearchChange) {
      onSearchChange(val);
    }
  }

  function handleClear() {
    setQuery('');
    if (pathname === '/' && onSearchChange) {
      onSearchChange('');
    }
    desktopInputRef.current?.focus();
    mobileInputRef.current?.focus();
  }

  function openMobileSearch() {
    setMobileSearchOpen((prev) => {
      const next = !prev;
      if (next) setTimeout(() => mobileInputRef.current?.focus(), 60);
      return next;
    });
  }

  return (
    <>
      <header className="site-header" id="top">
        <div className="container header-inner">
          <Link className="brand" href="/" aria-label="Stay Healthy — Home">
            <img src="/assets/img/logo.svg?v=20261210" alt="Stay Healthy" width="160" height="38" />
          </Link>

          <nav className="nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === '/' && !searchValue && activeFeed === item.feed;
              return (
                <a
                  key={item.feed}
                  href={item.feed === 'new' ? '/#browse' : `/?feed=${item.feed}#browse`}
                  className={isActive ? 'is-active' : ''}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateFeed(item.feed);
                  }}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <form
            className="search desktop-search"
            role="search"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch(query);
            }}
          >
            <SearchIcon size={17} className="search-icon" />
            <input
              ref={desktopInputRef}
              name="q"
              type="search"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="Search videos, tags, topics…"
              aria-label="Search videos"
              enterKeyHint="search"
              spellCheck={false}
              maxLength={100}
            />
            {!query ? (
              <kbd className="search-hint" aria-hidden="true">/</kbd>
            ) : (
              <button
                className="search-clear"
                type="button"
                aria-label="Clear search"
                onClick={handleClear}
              >
                <CloseIcon size={15} />
              </button>
            )}
          </form>

          <div className="header-actions">
            <button
              className={`icon-btn mobile-search-toggle ${mobileSearchOpen ? 'is-open' : ''}`}
              type="button"
              aria-label={mobileSearchOpen ? 'Close search' : 'Search videos'}
              aria-expanded={mobileSearchOpen}
              onClick={openMobileSearch}
            >
              {mobileSearchOpen ? <CloseIcon size={20} /> : <SearchIcon size={20} />}
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="mobile-search-drawer">
            <div className="container">
              <form
                className="search mobile-search-form"
                role="search"
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSearch(query);
                }}
              >
                <SearchIcon size={17} className="search-icon" />
                <input
                  ref={mobileInputRef}
                  name="q"
                  type="search"
                  value={query}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Search videos, tags, topics…"
                  aria-label="Search videos"
                  enterKeyHint="search"
                  spellCheck={false}
                  maxLength={100}
                />
                {query ? (
                  <button
                    className="search-clear"
                    type="button"
                    aria-label="Clear search"
                    onClick={handleClear}
                  >
                    <CloseIcon size={15} />
                  </button>
                ) : null}
                <button className="btn btn-primary btn-sm mobile-search-go" type="submit">
                  Go
                </button>
              </form>
            </div>
          </div>
        )}
      </header>

      <nav className="mobile-tabbar" aria-label="Mobile quick navigation">
        <button
          type="button"
          className={`tabbar-item ${pathname === '/' && !searchValue && (!activeFeed || activeFeed === 'new') ? 'is-active' : ''}`}
          onClick={() => navigateFeed('new')}
        >
          <GridIcon size={19} />
          <span>Explore</span>
        </button>
        <button
          type="button"
          className={`tabbar-item ${pathname === '/' && activeFeed === 'trending' ? 'is-active' : ''}`}
          onClick={() => navigateFeed('trending')}
        >
          <FlameIcon size={19} />
          <span>Trending</span>
        </button>
        <button
          type="button"
          className={`tabbar-item ${pathname === '/' && activeFeed === '4k' ? 'is-active' : ''}`}
          onClick={() => navigateFeed('4k')}
        >
          <SparklesIcon size={19} />
          <span>4K UHD</span>
        </button>
        <button
          type="button"
          className={`tabbar-item ${mobileSearchOpen ? 'is-active' : ''}`}
          onClick={() => {
            setMobileSearchOpen(true);
            setTimeout(() => mobileInputRef.current?.focus(), 60);
          }}
        >
          <SearchIcon size={19} />
          <span>Search</span>
        </button>
      </nav>
    </>
  );
}
