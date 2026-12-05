import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Title } from '../lib/types';
import { useApp } from '../state/AppContext';
import { EmptyState, SkeletonCards, TitleCard } from '../components/ui';
import { IconCompass, IconSearch, IconClose } from '../components/icons';

const SORTS = ['popular', 'rating', 'recent', 'oldest', 'az'] as const;

export default function Explore() {
  const { t, library, meta } = useApp();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const type = params.get('type') || 'all';
  const genre = params.get('genre') || '';
  const sort = params.get('sort') || 'popular';

  const [query, setQuery] = useState(q);
  const [items, setItems] = useState<Title[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const debounce = useRef<number | undefined>(undefined);
  const firstRender = useRef(true);

  // Synchronise la recherche locale -> URL après une courte pause.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (query.trim()) next.set('q', query.trim());
        else next.delete('q');
        return next;
      }, { replace: true });
    }, 380);
    return () => window.clearTimeout(debounce.current);
  }, [query, setParams]);

  // Le paramètre URL peut changer depuis l'extérieur (lien, retour arrière).
  useEffect(() => {
    setQuery(q);
  }, [q]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    api
      .catalog({ q, type, genre, sort, page: 1 })
      .then((data) => {
        if (!alive) return;
        setItems(data.results);
        setPage(1);
        setTotalPages(data.totalPages || 1);
        setTotal(typeof data.total === 'number' ? data.total : null);
      })
      .catch(() => alive && setError(t('common.error')))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [q, type, genre, sort, t]);

  const update = (key: string, value: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  };

  const loadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    try {
      const data = await api.catalog({ q, type, genre, sort, page: page + 1 });
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...data.results.filter((item) => !seen.has(item.id))];
      });
      setPage(page + 1);
      setTotalPages(data.totalPages || totalPages);
    } catch {
      /* silencieux : bouton réessayable */
    } finally {
      setLoadingMore(false);
    }
  };

  const progressMap = Object.fromEntries(library.map((entry) => [entry.titleId, entry.progress]));

  return (
    <div className="page page--explore">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <IconCompass width={14} height={14} /> {t('nav.explore')}
          </p>
          <h1>{t('nav.explore')}</h1>
          <p className="muted">
            {loading
              ? t('common.loading')
              : `${formatCount(items.length, total)} ${t('common.results')}`}
          </p>
        </div>
        <div className="page-head__source">
          <span className="pill">{meta?.source === 'tmdb' ? 'TMDB' : 'Démo'}</span>
          <span className="pill">{meta?.region || 'FR'}</span>
        </div>
      </header>

      <div className="searchbar">
        <IconSearch width={18} height={18} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('common.search')}
          aria-label={t('common.search')}
          enterKeyHint="search"
        />
        {query ? (
          <button type="button" className="icon-btn" onClick={() => setQuery('')} aria-label={t('common.close')}>
            <IconClose width={16} height={16} />
          </button>
        ) : null}
      </div>

      <div className="filters">
        <div className="segmented" role="tablist" aria-label={t('common.filters')}>
          {[
            ['all', t('common.all')],
            ['movie', t('common.movies')],
            ['series', t('common.series')],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={type === value}
              className={type === value ? 'is-active' : ''}
              onClick={() => update('type', value === 'all' ? '' : value)}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="select">
          <span>{t('common.sort')}</span>
          <select value={sort} onChange={(event) => update('sort', event.target.value)}>
            {SORTS.map((value) => (
              <option key={value} value={value}>
                {t(`common.sort.${value}` as Parameters<typeof t>[0])}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="chips" role="list">
        <button type="button" className={`chip ${!genre ? 'is-active' : ''}`} onClick={() => update('genre', '')}>
          {t('common.all')}
        </button>
        {(meta?.genres || []).map((value) => (
          <button
            key={value}
            type="button"
            className={`chip ${genre === value ? 'is-active' : ''}`}
            onClick={() => update('genre', genre === value ? '' : value)}
          >
            {value}
          </button>
        ))}
      </div>

      {error ? (
        <EmptyState
          icon={<IconCompass width={26} height={26} />}
          title={t('common.error')}
          text={error}
          action={
            <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
              {t('common.retry')}
            </button>
          }
        />
      ) : loading ? (
        <SkeletonCards count={10} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<IconSearch width={26} height={26} />}
          title={t('common.noResults')}
          text={t('common.noResultsText')}
          action={
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setQuery('');
                setParams(new URLSearchParams(), { replace: true });
              }}
            >
              {t('common.all')}
            </button>
          }
        />
      ) : (
        <>
          <div className="grid">
            {items.map((item) => (
              <TitleCard key={item.id} item={item} progress={progressMap[item.id]} />
            ))}
          </div>
          {page < totalPages ? (
            <div className="load-more">
              <button type="button" className="btn btn--ghost" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? t('common.loading') : t('common.seeAll')}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function formatCount(loaded: number, total: number | null) {
  const value = total ?? loaded;
  return new Intl.NumberFormat('fr-FR').format(value);
}
