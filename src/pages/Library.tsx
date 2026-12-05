import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { LibraryEntry, Title } from '../lib/types';
import { useApp } from '../state/AppContext';
import { EmptyState, Poster, Spinner } from '../components/ui';
import { IconBookmark, IconCheck, IconChevron, IconPlay, IconTrash } from '../components/icons';
import { formatNumber, formatRuntime, type Lang } from '../lib/i18n';

type Filter = 'all' | LibraryEntry['status'];

export default function Library() {
  const { t, lang, library, user, setStatus, setProgress, toggle } = useApp();
  const [titles, setTitles] = useState<Title[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');

  const idsKey = useMemo(() => library.map((entry) => entry.titleId).sort().join(','), [library]);

  useEffect(() => {
    if (!idsKey) {
      setTitles([]);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    api
      .titles(idsKey.split(','))
      .then((payload) => alive && setTitles(payload.results))
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [idsKey]);

  const entries = useMemo(() => {
    const byId = new Map(titles.map((item) => [item.id, item]));
    return library
      .map((entry) => ({ entry, item: byId.get(entry.titleId) }))
      .filter((row): row is { entry: LibraryEntry; item: Title } => Boolean(row.item))
      .filter((row) => filter === 'all' || row.entry.status === filter)
      .sort((a, b) => b.entry.updatedAt - a.entry.updatedAt);
  }, [library, titles, filter]);

  const tabs: Array<[Filter, string, number]> = [
    ['all', t('common.all'), library.length],
    ['watchlist', t('library.watchlist'), user?.stats.watchlist || 0],
    ['watching', t('library.watching'), user?.stats.watching || 0],
    ['done', t('library.done'), user?.stats.done || 0],
    ['dropped', t('library.dropped'), user?.stats.dropped || 0],
  ];

  if (loading && !library.length) return <Spinner label={t('common.loading')} />;

  return (
    <div className="page page--library">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <IconBookmark width={14} height={14} /> {t('nav.library')}
          </p>
          <h1>{t('library.title')}</h1>
          <p className="muted">
            {library.length} {lang === 'fr' ? 'titres' : 'titles'}
            {user ? ` · ${formatNumber(lang, Math.round(user.stats.minutes / 60))} h ${lang === 'fr' ? 'vues' : 'watched'}` : ''}
          </p>
        </div>
      </header>

      {!library.length ? (
        <EmptyState
          icon={<IconBookmark width={28} height={28} />}
          title={t('library.empty')}
          text={t('library.emptyText')}
          action={
            <Link to="/explorer" className="btn btn--primary">
              {t('library.discover')} <IconChevron width={16} height={16} />
            </Link>
          }
        />
      ) : (
        <>
          <div className="chips chips--tabs">
            {tabs.map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                className={`chip ${filter === value ? 'is-active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {label} <span className="chip__count">{count}</span>
              </button>
            ))}
          </div>

          {entries.length === 0 ? (
            <EmptyState
              icon={<IconBookmark width={26} height={26} />}
              title={t('common.noResults')}
              text={t('common.noResultsText')}
            />
          ) : (
            <ul className="library-list">
              {entries.map(({ entry, item }) => (
                <li key={entry.titleId} className="library-item">
                  <Link to={`/titre/${encodeURIComponent(item.id)}`} className="library-item__poster">
                    <Poster item={item} size="sm" />
                  </Link>
                  <div className="library-item__body">
                    <div className="library-item__head">
                      <Link to={`/titre/${encodeURIComponent(item.id)}`} className="library-item__title">
                        {item.title}
                      </Link>
                      <span className={`status status--${entry.status}`}>{t(`library.${entry.status}` as Parameters<typeof t>[0])}</span>
                    </div>
                    <p className="library-item__meta">
                      {[item.year, item.type === 'series' ? `${item.seasons || '?'} ${lang === 'fr' ? 'saisons' : 'seasons'}` : formatRuntime(lang as Lang, item.runtime)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {entry.status === 'watching' || entry.progress > 0 ? (
                      <div className="library-item__progress">
                        <span>
                          <span style={{ width: `${Math.min(100, entry.progress)}%` }} />
                        </span>
                        <em>{Math.round(entry.progress)}%</em>
                      </div>
                    ) : null}
                    <div className="library-item__actions">
                      {entry.status !== 'done' ? (
                        <button type="button" className="mini-btn" onClick={() => setStatus(item.id, 'done')}>
                          <IconCheck width={14} height={14} /> {t('library.markDone')}
                        </button>
                      ) : (
                        <button type="button" className="mini-btn" onClick={() => setStatus(item.id, 'watching')}>
                          <IconPlay width={14} height={14} /> {t('library.start')}
                        </button>
                      )}
                      {entry.status !== 'watching' ? (
                        <button type="button" className="mini-btn" onClick={() => setProgress(item.id, 10)}>
                          {t('library.watching')}
                        </button>
                      ) : null}
                      <button type="button" className="mini-btn mini-btn--danger" onClick={() => toggle(item)} aria-label={t('library.remove')}>
                        <IconTrash width={14} height={14} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
