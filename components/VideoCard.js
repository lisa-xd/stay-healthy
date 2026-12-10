'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { fmtViews, safeUrl, watchHref } from '@/lib/format';
import { PlayIcon } from './Icons';

export default function VideoCard({ video, index = 0, variant = 'grid' }) {
  const imgRef = useRef(null);
  const posterSrc = safeUrl(video?.poster?.local_url || video?.poster);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [posterSrc]);

  const sourceLabel = video?.channel?.name || video?.source_label || '';
  const viewsText = video?.views != null ? `${fmtViews(video.views)} views` : '';
  const qualityText = video?.has_4k ? '4K' : '';
  const metaParts = [sourceLabel, viewsText, qualityText].filter(Boolean);

  const hue = (index * 47 + 320) % 360;
  const fallbackBg =
    `radial-gradient(70% 65% at 25% 20%, hsla(${hue},85%,68%,.18), transparent 70%),` +
    `radial-gradient(65% 65% at 80% 90%, hsla(${(hue + 55) % 360},80%,62%,.14), transparent 70%),` +
    `linear-gradient(160deg, #141417, #0a0a0c)`;

  return (
    <Link
      href={watchHref(video.id)}
      className={variant === 'compact' ? 'card card-compact' : 'card'}
      aria-label={`Watch ${video.title || 'video'}`}
      style={variant === 'grid' ? { animationDelay: `${Math.min(index * 24, 240)}ms` } : undefined}
    >
      <div className="card-thumb">
        <div className="card-fallback" style={{ background: fallbackBg }} aria-hidden="true">
          <PlayIcon size={24} />
        </div>

        {posterSrc && !errored ? (
          <img
            ref={imgRef}
            src={posterSrc}
            alt={video.title || ''}
            loading={index < 4 ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            className={loaded ? 'is-loaded' : ''}
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
          />
        ) : null}

        {video.duration_formatted ? (
          <span className="card-dur">{video.duration_formatted}</span>
        ) : null}

        <span className="card-play" aria-hidden="true">
          <PlayIcon size={19} />
        </span>
      </div>

      <div className="card-body">
        <h3 className="card-title">{video.title || 'Untitled'}</h3>
        <div className="card-meta">
          {metaParts.map((part, i) => (
            <span key={i} className={part === '4K' ? 'meta-4k' : undefined}>
              {i > 0 ? <span className="meta-sep" aria-hidden="true"> · </span> : null}
              {part}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
