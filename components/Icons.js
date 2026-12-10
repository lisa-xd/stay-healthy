function Icon({ name, size = 18, className = '' }) {
  const classes = ['ui-ico', `ui-ico-${name}`, `ui-ico-${size}`, className]
    .filter(Boolean)
    .join(' ');
  return <span aria-hidden="true" className={classes} />;
}

export function PlayIcon({ size = 18, className = '' }) {
  return <Icon name="play" size={size} className={className} />;
}

export function SearchIcon({ size = 18, className = '' }) {
  return <Icon name="search" size={size} className={className} />;
}

export function CloseIcon({ size = 18, className = '' }) {
  return <Icon name="close" size={size} className={className} />;
}

export function FlameIcon({ size = 16, className = '' }) {
  return <Icon name="flame" size={size} className={className} />;
}

export function ClockIcon({ size = 16, className = '' }) {
  return <Icon name="clock" size={size} className={className} />;
}

export function EyeIcon({ size = 16, className = '' }) {
  return <Icon name="eye" size={size} className={className} />;
}

export function ShieldIcon({ size = 20, className = '' }) {
  return <Icon name="shield" size={size} className={className} />;
}

export function BoltIcon({ size = 18, className = '' }) {
  return <Icon name="bolt" size={size} className={className} />;
}

export function ArrowRightIcon({ size = 18, className = '' }) {
  return <Icon name="arrow-right" size={size} className={className} />;
}

export function ArrowLeftIcon({ size = 18, className = '' }) {
  return <Icon name="arrow-left" size={size} className={className} />;
}

export function ChevronLeftIcon({ size = 18, className = '' }) {
  return <Icon name="chevron-left" size={size} className={className} />;
}

export function ChevronRightIcon({ size = 18, className = '' }) {
  return <Icon name="chevron-right" size={size} className={className} />;
}

export function ExternalIcon({ size = 16, className = '' }) {
  return <Icon name="external" size={size} className={className} />;
}

export function ShareIcon({ size = 16, className = '' }) {
  return <Icon name="share" size={size} className={className} />;
}

export function SparklesIcon({ size = 16, className = '' }) {
  return <Icon name="sparkles" size={size} className={className} />;
}

export function GridIcon({ size = 18, className = '' }) {
  return <Icon name="grid" size={size} className={className} />;
}
