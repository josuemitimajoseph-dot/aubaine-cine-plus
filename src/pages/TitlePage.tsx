import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Title } from '../lib/types';
import { useApp } from '../state/AppContext';
import { EmptyState, Poster, ProviderList, Row, Spinner, Stars } from '../components/ui';
import {
  IconArrowLeft, IconBookmark, IconCheck, IconDownload, IconExternal, IconPlay, IconPlus, IconShare, IconSparkles,
} from '../components/icons';
import { formatRuntime, type Lang } from '../lib/i18n';
import { isOffline, removeOffline, saveOffline, subscribeOffline } from '../lib/offline';

export default function TitlePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { t, lang, toggle, isSaved, entryOf, setStatus, setProgress, rate, notify } = useApp();
  const [item, setItem] = useState<Title | null>(null);
  const [related, setRelated] = useState<Title[]>([]);
  const [status, setLocalStatus] = useState<'idle' | 'loading' | 'error'>('loading');
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(isOffline(id));
    return subscribeOffline(() => setOffline(isOffline(id)));
  }, [id]);

  useEffect(() => {
    let alive = true;
    setLocalStatus('loading');
    setItem(null);
    api
      .title(id)
      .then((payload) => {
        if (!alive) return;
        setItem(payload);
        setLocalStatus('idle');
        const genre = payload.genres[0];
        if (genre) {
          api
            .catalog({ genre, type: payload.type, sort: 'rating', page: 1 })
            .then((data) => alive && setRelated(data.results.filter((entry) => entry.id !== payload.id).slice(0, 12)))
            .catch(() => undefined);
        }
      })
      .catch(() => alive && setLocalStatus('error'));
    return () => {
      alive = false;
    };
  }, [id]);

  const entry = item ? entryOf(item.id) : undefined;
  const saved = item ? isSaved(item.id) : false;

  const style = useMemo(
    () =>
      ({
        '--hero-hue': `${item?.hue ?? 260}`,
        '--hero-hue-2': `${item?.backdropHue ?? 300}`,
      }) as CSSProperties,
    [item]
  );

  if (status === 'loading') return <Spinner label={t('common.loading')} />;
  if (status === 'error' || !item) {
    return (
      <EmptyState
        icon={<IconSparkles width={26} height={26} />}
        title={t('common.error')}
        text={t('common.noResultsText')}
        action={
          <button type="button" className="btn btn--primary" onClick={() => navigate(-1)}>
            {t('common.retry')}
          </button>
        }
      />
    );
  }

  const share = async () => {
    const url = `${window.location.origin}/titre/${encodeURIComponent(item.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, text: item.overview.slice(0, 120), url });
      } else {
        await navigator.clipboard.writeText(url);
        notify(t('common.copied'), 'success');
      }
      api.event('title_share', { id: item.id });
    } catch {
      /* annulé */
    }
  };

  const markWatching = async () => {
    await setStatus(item.id, 'watching');
    if (!entry?.progress) await setProgress(item.id, 5);
  };

  const toggleOffline = () => {
    if (offline) {
      removeOffline(item.id);
      notify(`${item.title} — ${t('common.remove')}`, 'info');
    } else {
      saveOffline(item);
      notify(`${item.title} — ${t('title.offlineAdd')}`, 'success');
    }
  };

  return (
    <article className="detail" style={style}>
      <section className="detail__hero">
        {item.backdropUrl ? <img className="detail__bg" src={item.backdropUrl} alt="" aria-hidden="true" /> : null}
        <div className="detail__gradient" />
        <button type="button" className="detail__back icon-btn" onClick={() => navigate(-1)} aria-label={t('common.close')}>
          <IconArrowLeft width={20} height={20} />
        </button>
        <div className="detail__heroInner">
          <div className="detail__poster">
            <Poster item={item} size="lg" />
          </div>
          <div className="detail__intro">
            <div className="detail__badges">
              <span className="pill pill--accent">{item.type === 'series' ? t('common.series') : t('common.movies')}</span>
              {item.genres.slice(0, 3).map((genre) => (
                <Link key={genre} to={`/explorer?genre=${encodeURIComponent(genre)}`} className="pill">
                  {genre}
                </Link>
              ))}
            </div>
            <h1>{item.title}</h1>
            {item.tagline ? <p className="detail__tagline">« {item.tagline} »</p> : null}
            <ul className="detail__meta">
              {item.year ? <li>{item.year}</li> : null}
              {item.runtime ? <li>{formatRuntime(lang as Lang, item.runtime)}</li> : null}
              {item.seasons ? <li>{item.seasons} {lang === 'fr' ? 'saisons' : 'seasons'}</li> : null}
              {item.rating ? <li className="detail__score">★ {item.rating.toFixed(1)} <span>/ 10</span></li> : null}
              {item.source === 'demo' ? <li className="detail__demo">{lang === 'fr' ? 'Démo' : 'Demo'}</li> : null}
            </ul>

            <div className="detail__actions">
              <button type="button" className={`btn btn--primary ${saved ? 'is-saved' : ''}`} onClick={() => toggle(item)}>
                {saved ? <IconCheck width={17} height={17} /> : <IconPlus width={17} height={17} />}
                {saved ? t('title.added') : t('title.add')}
              </button>
              {entry?.status === 'done' ? (
                <button type="button" className="btn btn--ghost is-saved" onClick={() => setStatus(item.id, 'watching')}>
                  <IconCheck width={17} height={17} /> {t('title.watched')}
                </button>
              ) : (
                <button type="button" className="btn btn--ghost" onClick={markWatching}>
                  <IconPlay width={17} height={17} /> {entry?.status === 'watching' ? t('library.watching') : t('title.watch')}
                </button>
              )}
              <button type="button" className="btn btn--ghost" onClick={share} aria-label={t('common.share')}>
                <IconShare width={17} height={17} /> {t('common.share')}
              </button>
              <button
                type="button"
                className={`btn btn--ghost ${offline ? 'is-saved' : ''}`}
                onClick={toggleOffline}
                aria-pressed={offline}
                title={t('title.offlineText')}
              >
                {offline ? <IconCheck width={17} height={17} /> : <IconDownload width={17} height={17} />}
                {offline ? t('title.offlineSaved') : t('title.offlineAdd')}
              </button>
            </div>

            {entry ? (
              <div className="progress-box">
                <div className="progress-box__head">
                  <span>{t('library.progress')}</span>
                  <strong>{Math.round(entry.progress)}%</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={entry.progress}
                  aria-label={t('library.progress')}
                  onChange={(event) => setProgress(item.id, Number(event.target.value))}
                />
                <div className="progress-box__foot">
                  <Stars value={entry.rating} onChange={(value) => rate(item.id, value)} lang={lang} />
                  <button type="button" className="link-btn" onClick={() => toggle(item)}>
                    {t('library.remove')}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="detail__body">
        <div className="detail__main">
          <section>
            <h2>{t('common.synopsis')}</h2>
            <p className="detail__overview">{item.overview}</p>
            {item.tags.length ? (
              <div className="chips chips--static">
                {item.tags.map((tag) => (
                  <span key={tag} className="chip chip--static">{tag}</span>
                ))}
              </div>
            ) : null}
          </section>

          <section>
            <h2>{t('common.where')}</h2>
            <ProviderList providers={item.providers} note={t('title.legalNotice')} />
          </section>

          {item.trailerUrl ? (
            <section>
              <h2>{t('common.trailer')}</h2>
              <div className="trailer">
                <iframe
                  src={item.trailerUrl}
                  title={`${t('common.trailer')} — ${item.title}`}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          ) : (
            <section>
              <h2>{t('common.trailer')}</h2>
              <a
                className="btn btn--ghost"
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.title} ${item.year || ''} bande annonce`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconExternal width={16} height={16} /> {t('common.trailerSearch')}
              </a>
            </section>
          )}

          {item.cast.length || item.director ? (
            <section className="detail__team">
              {item.director ? (
                <div>
                  <h3>{t('common.director')}</h3>
                  <p>{item.director}</p>
                </div>
              ) : null}
              {item.cast.length ? (
                <div>
                  <h3>{t('common.cast')}</h3>
                  <p>{item.cast.join(' · ')}</p>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        <aside className="detail__aside">
          <div className="aside-card">
            <h3>{t('nav.library')}</h3>
            <p>{saved ? t('title.added') : t('title.add')}</p>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => toggle(item)}>
              <IconBookmark width={16} height={16} /> {saved ? t('common.remove') : t('common.add')}
            </button>
          </div>
          <p className="fineprint">{t('title.demoNotice')}</p>
        </aside>
      </div>

      {related.length ? <Row title={lang === 'fr' ? 'Dans la même veine' : 'More like this'} items={related} /> : null}
    </article>
  );
}
