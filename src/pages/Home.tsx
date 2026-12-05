import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { HomeResponse, Title } from '../lib/types';
import { useApp } from '../state/AppContext';
import { Counters, ChannelRow, EmptyState, Poster, Row, Spinner, TitleCard } from '../components/ui';
import { IconChevron, IconCheck, IconInfo, IconPlay, IconPlus, IconSparkles } from '../components/icons';
import { formatRuntime, type Lang } from '../lib/i18n';

export default function Home() {
  const { t, lang, library, toggle, isSaved, meta } = useApp();
  const [data, setData] = useState<HomeResponse | null>(null);
  const [error, setError] = useState('');
  const [savedTitles, setSavedTitles] = useState<Title[]>([]);

  useEffect(() => {
    let alive = true;
    api
      .home()
      .then((payload) => alive && setData(payload))
      .catch(() => alive && setError(t('common.error')));
    return () => {
      alive = false;
    };
  }, [t]);

  const watchedIds = useMemo(
    () => library.filter((item) => item.status === 'watching' || item.status === 'watchlist').map((item) => item.titleId),
    [library]
  );
  const watchedKey = watchedIds.slice(0, 12).join(',');

  useEffect(() => {
    if (!watchedKey) {
      setSavedTitles([]);
      return;
    }
    let alive = true;
    api
      .titles(watchedKey.split(','))
      .then((payload) => alive && setSavedTitles(payload.results))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [watchedKey]);

  const continueList = useMemo(
    () =>
      savedTitles
        .map((item) => ({ item, entry: library.find((entry) => entry.titleId === item.id) }))
        .filter((row) => row.entry && (row.entry.status === 'watching' || row.entry.progress > 0))
        .map((row) => ({ item: row.item, progress: row.entry?.progress || 0 })),
    [savedTitles, library]
  );

  if (error) {
    return (
      <EmptyState
        icon={<IconInfo width={26} height={26} />}
        title={t('common.error')}
        text={t('common.retry')}
        action={
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            {t('common.retry')}
          </button>
        }
      />
    );
  }

  if (!data) return <Spinner label={t('common.loading')} />;

  const hero = data.trending[0] || data.topMovies[0];
  const progressMap = Object.fromEntries(library.map((entry) => [entry.titleId, entry.progress]));

  return (
    <div className="page page--home">
      {hero ? <Hero item={hero} saved={isSaved(hero.id)} onToggle={() => toggle(hero)} /> : null}

      <div className="home-stats">
        <Counters users={data.users ?? meta?.users ?? 0} saves={data.saves ?? meta?.saves ?? 0} />
      </div>

      {continueList.length ? (
        <section className="row">
          <header className="row__head">
            <div>
              <h2>{t('home.continue')}</h2>
              <p className="row__subtitle">
                {continueList.length} {lang === 'fr' ? 'titres en cours' : 'in progress'}
              </p>
            </div>
            <Link to="/bibliotheque" className="row__more">
              {t('common.seeAll')} <IconChevron width={15} height={15} />
            </Link>
          </header>
          <div className="row__scroller">
            {continueList.map(({ item, progress }) => (
              <TitleCard key={item.id} item={item} progress={progress} />
            ))}
          </div>
        </section>
      ) : null}

      <Row title={t('home.trending')} items={data.trending} href="/explorer?sort=popular" progressMap={progressMap} />
      <ChannelRow title={t('home.live')} channels={data.channels || []} />
      <Row title={t('home.topMovies')} subtitle={t('common.movies')} items={data.topMovies} href="/explorer?type=movie&sort=rating" progressMap={progressMap} />
      <Row title={t('home.topSeries')} subtitle={t('common.series')} items={data.topSeries} href="/explorer?type=series&sort=rating" progressMap={progressMap} />
      {data.fresh.length ? <Row title={t('home.fresh')} items={data.fresh} href="/explorer?sort=recent" progressMap={progressMap} /> : null}

      <section className="genres">
        <h2>{t('home.genres')}</h2>
        <div className="genres__grid">
          {data.genres.slice(0, 12).map((genre, index) => (
            <Link
              key={genre}
              to={`/explorer?genre=${encodeURIComponent(genre)}`}
              className="genre-tile"
              style={{ '--hue': `${(index * 47) % 360}` } as CSSProperties}
            >
              <span>{genre}</span>
              <IconChevron width={15} height={15} />
            </Link>
          ))}
        </div>
      </section>

      <section className="manifesto">
        <div className="manifesto__icon">
          <IconSparkles width={22} height={22} />
        </div>
        <div>
          <h3>{t('app.tagline')}</h3>
          <p>{t('disclaimer')}</p>
        </div>
      </section>
    </div>
  );
}

function Hero({ item, saved, onToggle }: { item: Title; saved: boolean; onToggle: () => void }) {
  const { t, lang } = useApp();
  const style = {
    '--hero-hue': `${item.hue}`,
    '--hero-hue-2': `${item.backdropHue}`,
  } as CSSProperties;

  return (
    <section className="hero" style={style}>
      {item.backdropUrl ? <img className="hero__bg" src={item.backdropUrl} alt="" aria-hidden="true" /> : null}
      <div className="hero__gradient" />
      <div className="hero__content">
        <div className="hero__poster">
          <Poster item={item} size="lg" />
        </div>
        <div className="hero__text">
          <span className="hero__eyebrow">
            <IconSparkles width={14} height={14} /> {lang === 'fr' ? 'À la une' : 'Featured'}
          </span>
          <h1>{item.title}</h1>
          <div className="hero__meta">
            <span className="pill pill--accent">{item.type === 'series' ? t('common.series') : t('common.movies')}</span>
            {item.year ? <span>{item.year}</span> : null}
            {item.rating ? <span className="hero__rating">★ {item.rating.toFixed(1)}</span> : null}
            {item.runtime ? <span>{formatRuntime(lang as Lang, item.runtime)}</span> : null}
            {item.seasons ? <span>{item.seasons} {lang === 'fr' ? 'saisons' : 'seasons'}</span> : null}
          </div>
          <p className="hero__overview">{item.overview}</p>
          <div className="hero__actions">
            <Link to={`/titre/${encodeURIComponent(item.id)}`} className="btn btn--primary">
              <IconPlay width={17} height={17} /> {t('home.heroCta')}
            </Link>
            <button type="button" className={`btn btn--ghost ${saved ? 'is-saved' : ''}`} onClick={onToggle}>
              {saved ? <IconCheck width={17} height={17} /> : <IconPlus width={17} height={17} />}
              {saved ? t('title.added') : t('title.add')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
