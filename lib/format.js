export const SOURCES = [
  { id: 'all', label: 'All' },
  { id: 'eporner', label: 'Eporner' },
  { id: 'pornhub', label: 'Pornhub' },
];

export const SOURCE_LABELS = {
  all: 'All sources',
  eporner: 'Eporner',
  pornhub: 'Pornhub',
};

export const FEEDS = {
  new: {
    id: 'new',
    label: 'New',
    title: 'New releases',
    orderby: 'release_date',
    order: 'desc',
    sub: 'Fresh across free video libraries — newest first.',
  },
  trending: {
    id: 'trending',
    label: 'Trending',
    title: 'Trending now',
    orderby: 'views',
    order: 'desc',
    sub: 'Most popular videos right now.',
  },
  'most-viewed': {
    id: 'most-viewed',
    label: 'Most viewed',
    title: 'Most viewed',
    orderby: 'views',
    order: 'desc',
    sub: 'Top-viewed picks across providers.',
  },
  '4k': {
    id: '4k',
    label: '4K UHD',
    title: 'Ultra HD · 4K',
    orderby: 'release_date',
    order: 'desc',
    sub: 'Crisp high-resolution picks.',
    has_4k: 1,
  },
  longest: {
    id: 'longest',
    label: 'Full length',
    title: 'Full length',
    orderby: 'duration',
    order: 'desc',
    sub: 'Settle in — longest sessions first.',
  },
};

export function fmtNum(n) {
  return Number(n || 0).toLocaleString();
}

export function fmtViews(n) {
  const num = Number(n || 0);
  if (num >= 1e6) return (num / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(num);
}

export function fmtDuration(seconds) {
  const total = Number(seconds || 0);
  if (!Number.isFinite(total) || total <= 0) return '';
  const s = Math.floor(total % 60);
  const m = Math.floor((total / 60) % 60);
  const h = Math.floor(total / 3600);
  return h
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function safeUrl(u) {
  if (!u || typeof u !== 'string') return '';
  if (u.startsWith('/')) return u;
  try {
    const url = new URL(u);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function watchHref(id) {
  return `/watch/${encodeURIComponent(String(id || ''))}`;
}
