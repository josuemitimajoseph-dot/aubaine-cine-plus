import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import type { Channel, SportSource } from '../lib/types';
import { useApp } from '../state/AppContext';
import { ChannelCard, EmptyState, SkeletonCards } from '../components/ui';
import { IconClose, IconExternal, IconSearch, IconStar, IconTv } from '../components/icons';

const FAV_KEY = 'ac_channels_fav';

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

export default function Channels() {
  const { t, lang } = useApp();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [sportSources, setSportSources] = useState<SportSource[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => readFavorites());

  useEffect(() => {
    let alive = true;
    api
      .channels()
      .then((payload) => {
        if (!alive) return;
        setChannels(payload.channels);
        setCategories(payload.categories);
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api.sports()
      .then((payload) => { if (alive) setSportSources(payload.sources); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        /* stockage indisponible */
      }
      return next;
    });
  };

  const filtered = useMemo(() => {
    const needle = query
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    return channels.filter((channel) => {
      if (category && channel.category !== category) return false;
      if (onlyFavorites && !favorites.includes(channel.id)) return false;
      if (!needle) return true;
      return `${channel.name} ${channel.network} ${channel.category} ${channel.description}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(needle);
    });
  }, [channels, category, onlyFavorites, favorites, query]);

  return (
    <div className="page page--channels">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <IconTv width={14} height={14} /> {t('nav.live')}
          </p>
          <h1>{t('live.title')}</h1>
          <p className="muted">{t('live.subtitle')}</p>
        </div>
        <div className="page-head__source">
          <span className="pill pill--accent">{channels.length} {t('live.channels')}</span>
        </div>
      </header>

      {sportSources.length ? (
        <section className="sports-hub" aria-labelledby="sports-hub-title">
          <div className="sports-hub__intro">
            <div>
              <p className="eyebrow">{lang === 'fr' ? 'SPORT GRATUIT' : 'FREE SPORTS'}</p>
              <h2 id="sports-hub-title">{lang === 'fr' ? 'Matchs & compétitions accessibles gratuitement' : 'Free matches & competitions'}</h2>
              <p className="muted">
                {lang === 'fr'
                  ? 'Consulte le programme officiel pour savoir ce qui est réellement diffusé aujourd’hui.'
                  : 'Check the official schedule to see what is actually available today.'}
              </p>
            </div>
            <span className="pill pill--accent">{lang === 'fr' ? 'Sans abonnement payant' : 'No paid subscription'}</span>
          </div>
          <div className="sports-hub__grid">
            {sportSources.map((source) => (
              <article className="sports-source" key={source.id}>
                <span className="sports-source__mark" style={{ backgroundColor: source.color }} aria-hidden="true">▶</span>
                <div className="sports-source__body">
                  <h3>{source.name}</h3>
                  <p>{source.description}</p>
                  <span className="sports-source__caveat">
                    {lang === 'fr' ? source.account : source.id === 'eurovision-sport' ? 'Free account required after preview' : 'Account may be required'}
                    {' · '}
                    {lang === 'fr' ? source.territory : 'Availability varies by region'}
                  </span>
                  <div className="sports-source__actions">
                    <a className="btn btn--primary btn--sm" href={source.url} target="_blank" rel="noopener noreferrer">
                      <IconExternal width={14} height={14} /> {lang === 'fr' ? 'Voir sur le site officiel' : 'Open official site'}
                    </a>
                    {source.scheduleUrl !== source.url ? (
                      <a className="btn btn--ghost btn--sm" href={source.scheduleUrl} target="_blank" rel="noopener noreferrer">
                        {lang === 'fr' ? 'Programme' : 'Schedule'}
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
          <p className="fineprint">
            {lang === 'fr'
              ? 'Aubaine Ciné+ ne diffuse pas les matchs et ne contient aucune publicité. Les sites externes peuvent afficher des publicités ; tous les matchs ne sont pas gratuits. Droits et géorestrictions selon l’événement.'
              : 'Aubaine Ciné+ does not stream matches or show ads. External sites may show ads; not every match is free. Rights and regional restrictions vary by event.'}
          </p>
        </section>
      ) : null}

      <div className="searchbar">
        <IconSearch width={18} height={18} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('live.search')}
          aria-label={t('live.search')}
          enterKeyHint="search"
        />
        {query ? (
          <button type="button" className="icon-btn" onClick={() => setQuery('')} aria-label={t('common.close')}>
            <IconClose width={16} height={16} />
          </button>
        ) : null}
      </div>

      <div className="chips">
        <button type="button" className={`chip ${!category && !onlyFavorites ? 'is-active' : ''}`} onClick={() => { setCategory(''); setOnlyFavorites(false); }}>
          {t('live.all')}
        </button>
        <button
          type="button"
          className={`chip ${onlyFavorites ? 'is-active' : ''}`}
          onClick={() => setOnlyFavorites((value) => !value)}
        >
          <IconStar width={13} height={13} /> {t('live.favorites')}
          {favorites.length ? <span className="chip__count">{favorites.length}</span> : null}
        </button>
        {categories.map((value) => (
          <button
            key={value}
            type="button"
            className={`chip ${category === value ? 'is-active' : ''}`}
            onClick={() => { setCategory(category === value ? '' : value); setOnlyFavorites(false); }}
          >
            {value}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCards count={8} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconTv width={28} height={28} />}
          title={onlyFavorites ? t('live.emptyFav') : t('common.noResults')}
          text={onlyFavorites ? t('live.emptyFavText') : t('common.noResultsText')}
          action={
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setQuery('');
                setCategory('');
                setOnlyFavorites(false);
              }}
            >
              {t('live.all')}
            </button>
          }
        />
      ) : (
        <div className="channels-grid">
          {filtered.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              favorite={favorites.includes(channel.id)}
              onToggleFavorite={() => toggleFavorite(channel.id)}
            />
          ))}
        </div>
      )}

      <p className="fineprint">{lang === 'fr'
        ? 'Les liens ouvrent les lecteurs officiels des diffuseurs. Certaines chaînes nécessitent un abonnement ou la création d’un compte.'
        : 'Links open the broadcasters’ official players. Some channels require a subscription or an account.'}
      </p>
    </div>
  );
}
