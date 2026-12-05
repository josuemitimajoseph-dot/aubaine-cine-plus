import { Link } from 'react-router-dom';
import type { CSSProperties, ReactNode } from 'react';
import type { Title, Provider, Channel } from '../lib/types';
import { formatRuntime, formatNumber, type Lang } from '../lib/i18n';
import { useApp } from '../state/AppContext';
import { IconChevron, IconExternal, IconPlay, IconStar } from './icons';

/* ------------------------------- affiche -------------------------------- */

export function Poster({ item, size = 'md' }: { item: Title; size?: 'sm' | 'md' | 'lg' }) {
  const style = {
    '--poster-hue': `${item.hue}`,
    '--poster-hue-2': `${item.backdropHue}`,
  } as CSSProperties;

  return (
    <div className={`poster poster--${size}`} style={style}>
      {item.posterUrl ? (
        <img src={item.posterUrl} alt={`Affiche de ${item.title}`} loading="lazy" className="poster__img" />
      ) : (
        <div className="poster__art" aria-hidden="true">
          <span className="poster__initial">{item.title.slice(0, 1)}</span>
          <span className="poster__title">{item.title}</span>
          <span className="poster__year">{item.year || ''}</span>
          <span className="poster__grain" />
        </div>
      )}
      {item.rating ? (
        <span className="poster__rating" title={`${item.rating}/10`}>
          <IconStar width={12} height={12} /> {item.rating.toFixed(1)}
        </span>
      ) : null}
      <span className="poster__type">{item.type === 'series' ? 'SÉRIE' : 'FILM'}</span>
    </div>
  );
}

export function RatingBadge({ value }: { value: number | null }) {
  if (!value) return null;
  return (
    <span className="rating-badge">
      <IconStar width={13} height={13} /> {value.toFixed(1)}
    </span>
  );
}

/* -------------------------------- carte --------------------------------- */

export function TitleCard({
  item,
  progress,
  wide = false,
}: {
  item: Title;
  progress?: number;
  wide?: boolean;
}) {
  const { lang } = useApp();
  const meta = [
    item.year,
    item.type === 'series'
      ? item.seasons
        ? `${item.seasons} ${lang === 'fr' ? 'saisons' : 'seasons'}`
        : lang === 'fr'
          ? 'Série'
          : 'Show'
      : formatRuntime(lang as Lang, item.runtime),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Link to={`/titre/${encodeURIComponent(item.id)}`} className={`card ${wide ? 'card--wide' : ''}`}>
      <div className="card__poster">
        <Poster item={item} />
        {typeof progress === 'number' && progress > 0 ? (
          <span className="card__progress">
            <span style={{ width: `${Math.min(100, progress)}%` }} />
          </span>
        ) : null}
        <span className="card__play" aria-hidden="true">
          <IconPlay width={18} height={18} />
        </span>
      </div>
      <div className="card__body">
        <p className="card__title">{item.title}</p>
        <p className="card__meta">{meta}</p>
      </div>
    </Link>
  );
}

/* -------------------------------- rangée -------------------------------- */

export function Row({
  title,
  subtitle,
  items,
  href,
  progressMap,
}: {
  title: string;
  subtitle?: string;
  items: Title[];
  href?: string;
  progressMap?: Record<string, number>;
}) {
  const { t } = useApp();
  if (!items.length) return null;
  return (
    <section className="row">
      <header className="row__head">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p className="row__subtitle">{subtitle}</p> : null}
        </div>
        {href ? (
          <Link to={href} className="row__more">
            {t('common.seeAll')} <IconChevron width={15} height={15} />
          </Link>
        ) : null}
      </header>
      <div className="row__scroller">
        {items.map((item) => (
          <TitleCard key={item.id} item={item} progress={progressMap?.[item.id]} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------- providers ------------------------------ */

export function ProviderList({ providers, note }: { providers: Provider[]; note?: string }) {
  const { t } = useApp();
  if (!providers.length) {
    return <p className="muted">{t('common.noProviders')}</p>;
  }
  return (
    <div className="providers">
      <div className="providers__chips">
        {providers.map((provider) => (
          <a
            key={`${provider.key}-${provider.kind || 'flatrate'}`}
            className="provider"
            href={provider.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            style={{ '--provider-color': provider.color } as CSSProperties}
          >
            <span className="provider__dot" />
            <span className="provider__name">{provider.name}</span>
            {provider.kindLabel ? <span className="provider__kind">{provider.kindLabel}</span> : null}
            <IconExternal width={13} height={13} />
          </a>
        ))}
      </div>
      {note ? <p className="fineprint">{note}</p> : null}
    </div>
  );
}

/* -------------------------------- étoiles ------------------------------- */

export function Stars({ value, onChange, lang }: { value: number | null; onChange: (value: number | null) => void; lang: Lang }) {
  return (
    <div className="stars" role="group" aria-label={lang === 'fr' ? 'Note sur 10' : 'Rating out of 10'}>
      {Array.from({ length: 10 }, (_, index) => {
        const score = index + 1;
        const filled = (value || 0) >= score;
        return (
          <button
            key={score}
            type="button"
            className={`stars__star ${filled ? 'is-on' : ''}`}
            aria-label={lang === 'fr' ? `${score} sur 10` : `${score} out of 10`}
            aria-pressed={filled}
            onClick={() => onChange(value === score ? null : score)}
          >
            <IconStar width={18} height={18} />
          </button>
        );
      })}
      <span className="stars__value">{value ? `${value}/10` : '—'}</span>
    </div>
  );
}

/* ------------------------------- divers --------------------------------- */

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty__icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function SkeletonCards({ count = 6 }: { count?: number }) {
  return (
    <div className="row__scroller" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton-card">
          <div className="skeleton skeleton--poster" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--short" />
        </div>
      ))}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="spinner-wrap">
      <span className="spinner" />
      {label ? <p>{label}</p> : null}
    </div>
  );
}

export function Counters({ users, saves }: { users: number; saves: number }) {
  const { t, lang } = useApp();
  return <p className="counters">{t('home.stats', { users: formatNumber(lang, users), saves: formatNumber(lang, saves) })}</p>;
}

/* -------------------------------- chaînes ------------------------------- */

export function ChannelCard({
  channel,
  compact = false,
  favorite = false,
  onToggleFavorite,
}: {
  channel: Channel;
  compact?: boolean;
  favorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const { t } = useApp();
  return (
    <div className={`channel-card ${compact ? 'channel-card--compact' : ''}`}>
      <a
        className="channel-card__link"
        href={channel.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        aria-label={`${channel.name} — ${t('live.watch')}`}
      >
        <span className="channel-card__logo" style={{ '--channel-color': channel.color } as CSSProperties}>
          {channel.logo}
          <span className="channel-card__live">{channel.quality}</span>
        </span>
        <span className="channel-card__info">
          <span className="channel-card__name">{channel.name}</span>
          <span className="channel-card__network">{channel.network}</span>
          {!compact ? <span className="channel-card__desc">{channel.description}</span> : null}
          <span className="channel-card__badges">
            <span className="channel-badge channel-badge--live">
              <span className="channel-badge__dot" /> Direct
            </span>
            <span className={`channel-badge ${channel.free ? 'channel-badge--free' : 'channel-badge--paid'}`}>
              {channel.free ? t('live.free') : t('live.premium')}
            </span>
            <span className="channel-badge">{channel.category}</span>
          </span>
        </span>
        <span className="channel-card__go" aria-hidden="true">
          <IconExternal width={15} height={15} />
        </span>
      </a>
      {onToggleFavorite ? (
        <button
          type="button"
          className={`channel-card__fav ${favorite ? 'is-on' : ''}`}
          onClick={onToggleFavorite}
          aria-pressed={favorite}
          aria-label={favorite ? t('live.removeFav') : t('live.addFav')}
        >
          <IconStar width={15} height={15} />
        </button>
      ) : null}
    </div>
  );
}

export function ChannelRow({ title, channels }: { title: string; channels: Channel[] }) {
  if (!channels.length) return null;
  return (
    <section className="row">
      <header className="row__head">
        <div>
          <h2>{title}</h2>
        </div>
      </header>
      <div className="row__scroller row__scroller--channels">
        {channels.map((channel) => (
          <ChannelCard key={channel.id} channel={channel} compact />
        ))}
      </div>
    </section>
  );
}
