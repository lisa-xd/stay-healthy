'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { fmtDate, fmtDuration, fmtNum, safeUrl } from '@/lib/format';
import {
  ArrowLeftIcon,
  BoltIcon,
  ExternalIcon,
  ShareIcon,
  SparklesIcon,
} from './Icons';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import VideoCard from './VideoCard';
import AgeGate from './AgeGate';

export default function WatchClient({
  video,
  initialRelated = [],
  errorMessage = '',
}) {
  const streams = useMemo(
    () => (Array.isArray(video?.streams) ? video.streams : []),
    [video]
  );
  const embedSrc = safeUrl(video?.playback_url || video?.embed_url);
  const posterSrc = safeUrl(video?.poster?.local_url || video?.poster);

  const [selectedStreamUrl, setSelectedStreamUrl] = useState(
    video?.stream_url || (streams[0] && streams[0].url) || ''
  );
  const [playerMode, setPlayerMode] = useState(
    video?.stream_url || streams.length ? 'proxy' : 'embed'
  );
  const [proxyFailed, setProxyFailed] = useState(false);
  const [related, setRelated] = useState(initialRelated);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const videoRef = useRef(null);
  const resumeTimeRef = useRef(0);
  const shouldPlayRef = useRef(false);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    setSelectedStreamUrl(video?.stream_url || (streams[0] && streams[0].url) || '');
    setPlayerMode(video?.stream_url || streams.length ? 'proxy' : 'embed');
    setProxyFailed(false);
    setRelated(initialRelated);
    resumeTimeRef.current = 0;
  }, [video, streams, initialRelated]);

  useEffect(() => {
    if (!video?.id || initialRelated.length > 0) return;
    let active = true;
    setLoadingRelated(true);
    fetch(`/api/related/${encodeURIComponent(video.id)}?limit=12`, {
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d && Array.isArray(d.items)) {
          setRelated(d.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingRelated(false);
      });
    return () => {
      active = false;
    };
  }, [video?.id, initialRelated.length]);

  function showToast(msg) {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2500);
  }

  function handleQualityChange(nextUrl) {
    const el = videoRef.current;
    if (el) {
      resumeTimeRef.current = el.currentTime || 0;
      shouldPlayRef.current = !el.paused;
    }
    setProxyFailed(false);
    setPlayerMode('proxy');
    setSelectedStreamUrl(nextUrl);
  }

  function handleVideoLoadedMetadata() {
    const el = videoRef.current;
    if (!el) return;
    if (resumeTimeRef.current > 0) {
      try {
        el.currentTime = resumeTimeRef.current;
      } catch {
        /* ignore seek failure */
      }
      resumeTimeRef.current = 0;
    }
    if (shouldPlayRef.current) {
      shouldPlayRef.current = false;
      el.play().catch(() => {});
    }
  }

  function handleStreamError() {
    if (embedSrc) {
      setProxyFailed(true);
      setPlayerMode('embed');
    } else {
      setProxyFailed(true);
    }
  }

  async function handleCopyLink() {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Video link copied');
    } catch {
      showToast('Copy the URL from your browser bar');
    }
  }

  if (!video || errorMessage) {
    return (
      <div className="site-shell">
        <SiteHeader />
        <main className="main-content container watch-error-wrap">
          <div className="grid-state">
            <div className="state-ico">
              <BoltIcon size={24} />
            </div>
            <h1>Video unavailable</h1>
            <p>
              {errorMessage ||
                'This video could not be loaded right now or may have been removed upstream.'}
            </p>
            <div className="state-actions">
              <Link className="btn btn-primary" href="/">
                Back to Library
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
        <AgeGate />
      </div>
    );
  }

  const duration = video.duration_formatted || fmtDuration(video.duration_seconds);
  const dateText = fmtDate(video.release_date);
  const sourceLabel = video.source_label || video.channel?.name || 'Stream';
  const tags = Array.isArray(video.tags) ? video.tags.slice(0, 14) : [];
  const externalTarget = safeUrl(selectedStreamUrl) || embedSrc;

  return (
    <div className="site-shell">
      <SiteHeader />

      <main className="main-content container watch-page">
        <div className="watch-crumb">
          <Link href="/" className="crumb-back">
            <ArrowLeftIcon size={16} />
            <span>Back to library</span>
          </Link>
          <span className="crumb-sep" aria-hidden="true">/</span>
          <Link href={`/?source=${encodeURIComponent(video.source || 'all')}#browse`} className="crumb-source">
            {sourceLabel}
          </Link>
        </div>

        <div className="watch-layout">
          {/* ══════════════ PRIMARY THEATER COLUMN ══════════════ */}
          <section className="watch-primary" aria-label="Video player">
            <div className="theater-stage">
              <div className="theater-glow" aria-hidden="true" />
              <div className="theater-frame">
                {playerMode === 'proxy' && selectedStreamUrl && !proxyFailed ? (
                  <video
                    key={selectedStreamUrl}
                    ref={videoRef}
                    src={selectedStreamUrl}
                    poster={posterSrc || undefined}
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onError={handleStreamError}
                  />
                ) : embedSrc ? (
                  <iframe
                    src={embedSrc}
                    title={video.title || 'Video player'}
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <div className="watch-unavailable">
                    <BoltIcon size={26} />
                    <p>No playable stream or embed is available for this video.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="watch-toolbar">
              <div className="watch-toolbar-left">
                {streams.length > 1 && (
                  <label className="sort-select" htmlFor="qualitySelect">
                    <span>Quality</span>
                    <select
                      id="qualitySelect"
                      value={selectedStreamUrl}
                      onChange={(e) => handleQualityChange(e.target.value)}
                    >
                      {streams.map((s, idx) => (
                        <option key={s.url || idx} value={s.url}>
                          {s.quality || `Stream ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {selectedStreamUrl && embedSrc && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setProxyFailed(false);
                      setPlayerMode((m) => (m === 'proxy' ? 'embed' : 'proxy'));
                    }}
                  >
                    {playerMode === 'proxy' ? 'Switch to Embed' : 'Switch to Proxy MP4'}
                  </button>
                )}

                <span className="playback-mode-note">
                  {playerMode === 'proxy' && !proxyFailed
                    ? 'Proxied MP4 · No VPN needed'
                    : 'Embed player active'}
                </span>
              </div>

              <div className="watch-toolbar-right">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleCopyLink}
                >
                  <ShareIcon size={15} />
                  <span>Copy link</span>
                </button>

                {externalTarget && (
                  <a
                    href={externalTarget}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost btn-sm"
                  >
                    <ExternalIcon size={15} />
                    <span>Open stream</span>
                  </a>
                )}
              </div>
            </div>

            <div className="watch-details">
              <h1 className="watch-heading">{video.title || 'Untitled'}</h1>

              <div className="watch-meta-line">
                <Link
                  href={`/?source=${encodeURIComponent(video.source || 'all')}#browse`}
                  className="watch-source-link"
                >
                  {sourceLabel}
                </Link>
                {video.views != null && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{fmtNum(video.views)} views</span>
                  </>
                )}
                {duration && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{duration}</span>
                  </>
                )}
                {dateText && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{dateText}</span>
                  </>
                )}
                {video.has_4k && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="meta-4k">4K UHD</span>
                  </>
                )}
              </div>

              {video.description ? (
                <p className="watch-description">{String(video.description).slice(0, 480)}</p>
              ) : null}

              {tags.length > 0 && (
                <div className="watch-topics" aria-label="Topics and tags">
                  {tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/?q=${encodeURIComponent(tag)}#browse`}
                      className="topic-link"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ══════════════ SUGGESTIONS / UP NEXT COLUMN ══════════════ */}
          <aside className="watch-sidebar" aria-label="Suggested videos">
            <div className="sidebar-head">
              <h2>
                <SparklesIcon size={17} className="sidebar-ico" />
                <span>Up Next &amp; Suggestions</span>
              </h2>
              {related.length > 0 && (
                <span className="sidebar-count">{related.length} picks</span>
              )}
            </div>

            {loadingRelated ? (
              <div className="suggestions-list">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="card card-compact sk" aria-hidden="true">
                    <div className="card-thumb" />
                    <div className="card-body">
                      <span className="sk-line" />
                      <span className="sk-line short" />
                    </div>
                  </div>
                ))}
              </div>
            ) : related.length > 0 ? (
              <div className="suggestions-list">
                {related.map((item, idx) => (
                  <VideoCard
                    key={item.id}
                    video={item}
                    index={idx}
                    variant="compact"
                  />
                ))}
              </div>
            ) : (
              <div className="suggestions-empty">
                <p>No related picks right now.</p>
                <Link href="/" className="btn btn-ghost btn-sm">
                  Browse full library
                </Link>
              </div>
            )}
          </aside>
        </div>
      </main>

      <div className={`toast ${toastMsg ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>

      <SiteFooter />
      <AgeGate />
    </div>
  );
}
