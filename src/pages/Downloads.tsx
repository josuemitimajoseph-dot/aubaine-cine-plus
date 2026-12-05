import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { DownloadItem, OfflineEntry } from '../lib/types';
import { useApp } from '../state/AppContext';
import {
  clearOffline, formatBytes, listOffline, removeOffline, storageEstimate, subscribeOffline,
} from '../lib/offline';
import { EmptyState, SkeletonCards } from '../components/ui';
import {
  IconClose, IconDownload, IconExternal, IconFilm, IconInfo, IconSearch, IconTrash,
} from '../components/icons';
import { formatRuntime, type Lang } from '../lib/i18n';

export default function Downloads() {
  const { t, lang } = useApp();
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [licenses, setLicenses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [license, setLicense] = useState('');
  const [offline, setOffline] = useState<OfflineEntry[]>(() => listOffline());
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .downloads()
      .then((payload) => {
        if (!alive) return;
        setItems(payload.downloads);
        setLicenses(payload.licenses);
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setOffline(listOffline());
    void storageEstimate().then(setStorage);
    return subscribeOffline(() => {
      setOffline(listOffline());
      void storageEstimate().then(setStorage);
    });
  }, []);

  const filtered = useMemo(() => {
    const needle = query
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    return items.filter((item) => {
      const isCc = item.license.toLowerCase().startsWith('cc');
      if (license === 'Creative Commons' && !isCc) return false;
      if (license === 'Domaine public' && isCc) return false;
      if (!needle) return true;
      return `${item.title} ${item.director} ${item.description}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(needle);
    });
  }, [items, license, query]);

  return (
    <div className="page page--downloads">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <IconDownload width={14} height={14} /> {t('nav.downloads')}
          </p>
          <h1>{t('downloads.title')}</h1>
          <p className="muted">{t('downloads.subtitle')}</p>
        </div>
        <div className="page-head__source">
          <span className="pill pill--accent">{items.length} {lang === 'fr' ? 'œuvres libres' : 'free works'}</span>
        </div>
      </header>

      <div className="searchbar">
        <IconSearch width={18} height={18} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('downloads.search')}
          aria-label={t('downloads.search')}
          enterKeyHint="search"
        />
        {query ? (
          <button type="button" className="icon-btn" onClick={() => setQuery('')} aria-label={t('common.close')}>
            <IconClose width={16} height={16} />
          </button>
        ) : null}
      </div>

      {offline.length ? (
        <section className="panel">
          <h2>
            <IconDownload width={16} height={16} /> {t('downloads.offlineTitle')}
            <span className="panel__count">{offline.length}</span>
          </h2>
          <ul className="offline-list">
            {offline.map((entry) => (
              <li key={entry.id}>
                <Link to={`/titre/${encodeURIComponent(entry.id)}`} className="offline-item__thumb">
                  {entry.posterUrl ? (
                    <img src={entry.posterUrl} alt="" loading="lazy" />
                  ) : (
                    <span>{entry.title.slice(0, 1)}</span>
                  )}
                </Link>
                <div className="offline-item__body">
                  <Link to={`/titre/${encodeURIComponent(entry.id)}`} className="offline-item__title">{entry.title}</Link>
                  <span className="offline-item__meta">
                    {[entry.year, entry.type === 'series' ? (lang === 'fr' ? 'Série' : 'Show') : (lang === 'fr' ? 'Film' : 'Movie')]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <button
                  type="button"
                  className="mini-btn mini-btn--danger"
                  onClick={() => setOffline(removeOffline(entry.id))}
                  aria-label={t('common.remove')}
                >
                  <IconTrash width={14} height={14} />
                </button>
              </li>
            ))}
          </ul>
          <div className="offline-foot">
            <span className="fineprint">
              {t('downloads.storage')} : {formatBytes(storage?.usage || 0)}
            </span>
            <button type="button" className="link-btn" onClick={() => { clearOffline(); setOffline([]); }}>
              {t('downloads.clear')}
            </button>
          </div>
        </section>
      ) : null}

      <div className="chips">
        <button type="button" className={`chip ${!license ? 'is-active' : ''}`} onClick={() => setLicense('')}>
          {t('downloads.all')}
        </button>
        {licenses.map((value) => (
          <button
            key={value}
            type="button"
            className={`chip ${license === value ? 'is-active' : ''}`}
            onClick={() => setLicense(license === value ? '' : value)}
          >
            {value}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCards count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconFilm width={26} height={26} />}
          title={t('common.noResults')}
          text={t('common.noResultsText')}
          action={
            <button type="button" className="btn btn--primary" onClick={() => { setQuery(''); setLicense(''); }}>
              {t('downloads.all')}
            </button>
          }
        />
      ) : (
        <div className="downloads-grid">
          {filtered.map((item) => (
            <article key={item.id} className="download-card">
              <div
                className="download-card__art"
                style={{ '--hue': `${item.hue}` } as CSSProperties}
                aria-hidden="true"
              >
                <span className="download-card__initial">{item.title.slice(0, 1)}</span>
                <span className="download-card__license">{item.license}</span>
              </div>
              <div className="download-card__body">
                <h3>{item.title}</h3>
                <p className="download-card__meta">
                  {[item.year, item.director, formatRuntime(lang as Lang, item.runtime)].filter(Boolean).join(' · ')}
                </p>
                <p className="download-card__desc">{item.description}</p>
                <div className="download-card__foot">
                  <a
                    className="btn btn--primary btn--sm"
                    href={item.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconDownload width={15} height={15} /> {t('downloads.download')}
                  </a>
                  <span className="fineprint">
                    <IconExternal width={11} height={11} /> {item.source}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="panel">
        <h2>
          <IconInfo width={16} height={16} /> {t('downloads.platforms')}
        </h2>
        <p className="muted">{t('downloads.platformsText')}</p>
        <div className="platform-row">
          {['Netflix', 'Prime Video', 'Canal+', 'Disney+', 'Apple TV'].map((name) => (
            <span key={name} className="provider-chip">{name}</span>
          ))}
        </div>
      </section>

      <p className="fineprint">
        <IconInfo width={12} height={12} /> {t('downloads.note')} {t('footer.noAds')}.
      </p>
    </div>
  );
}
