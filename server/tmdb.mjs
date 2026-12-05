// Adaptateur TMDB -> format interne. Actif uniquement si TMDB_API_KEY est défini.
const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';
const KEY = process.env.TMDB_API_KEY || '';
const LANG = process.env.TMDB_LANG || 'fr-FR';
const REGION = process.env.TMDB_REGION || 'FR';

export const tmdbEnabled = Boolean(KEY);

const GENRE_NAMES = {
  28: 'Action', 12: 'Aventure', 16: 'Animation', 35: 'Comédie', 80: 'Policier',
  99: 'Documentaire', 18: 'Drame', 10751: 'Famille', 14: 'Fantastique', 36: 'Histoire',
  27: 'Horreur', 10402: 'Musique', 9648: 'Mystère', 10749: 'Romance', 878: 'Science-fiction',
  10770: 'Téléfilm', 53: 'Thriller', 10752: 'Guerre', 37: 'Western',
  10759: 'Action & Aventure', 10762: 'Kids', 10763: 'News', 10764: 'Téléréalité',
  10765: 'SF & Fantastique', 10766: 'Série', 10767: 'Talk', 10768: 'Guerre & Politique',
};

const cache = new Map();
const TTL = 10 * 60 * 1000;

async function get(path, params = {}) {
  const url = new URL(API + path);
  url.searchParams.set('api_key', KEY);
  url.searchParams.set('language', LANG);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  const cacheKey = url.toString();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`TMDB ${response.status} sur ${path}`);
  const data = await response.json();
  cache.set(cacheKey, { at: Date.now(), data });
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  return data;
}

const image = (path, size = 'w500') => (path ? `${IMG}/${size}${path}` : null);

const colors = ['#e50914', '#00a8e1', '#7b2ff7', '#f5a623', '#19c37d', '#ff5a00', '#e91e63'];

function mapProviders(payload) {
  const region = payload?.results?.[REGION] || {};
  const groups = [
    ['flatrate', 'Inclus'],
    ['free', 'Gratuit'],
    ['ads', 'Avec pub'],
    ['rent', 'Location'],
    ['buy', 'Achat'],
  ];
  const out = [];
  groups.forEach(([kind, label]) => {
    for (const provider of region[kind] || []) {
      if (out.some((entry) => entry.name === provider.provider_name)) continue;
      out.push({
        key: `${provider.provider_id}`,
        name: provider.provider_name,
        color: colors[provider.provider_id % colors.length],
        kind,
        kindLabel: label,
        url: region.link || `https://www.themoviedb.org/${provider.provider_id}`,
      });
    }
  });
  return out;
}

export function mapTitle(item, forcedType) {
  const type = forcedType || (item.media_type === 'tv' || item.first_air_date ? 'series' : 'movie');
  const isSeries = type === 'series';
  const date = item.release_date || item.first_air_date || '';
  const genres = (item.genres || []).map((genre) => genre.name);
  const genreIds = item.genre_ids || [];
  const names = genres.length
    ? genres
    : [...new Set(genreIds.map((id) => GENRE_NAMES[id]).filter(Boolean))];

  return {
    id: `${isSeries ? 'tv' : 'movie'}:${item.id}`,
    tmdbId: item.id,
    source: 'tmdb',
    title: item.title || item.name || 'Sans titre',
    originalTitle: item.original_title || item.original_name || '',
    year: date ? Number(date.slice(0, 4)) : null,
    type: isSeries ? 'series' : 'movie',
    genres: names.length ? names : ['Drame'],
    rating: item.vote_average ? Math.round(item.vote_average * 10) / 10 : null,
    votes: item.vote_count || 0,
    runtime: isSeries ? null : item.runtime || null,
    seasons: isSeries ? item.number_of_seasons || null : null,
    episodeRuntime: isSeries ? item.episode_run_time?.[0] || null : null,
    director: '',
    overview: item.overview || 'Résumé indisponible pour le moment.',
    cast: [],
    tags: names.slice(0, 2),
    hue: (item.id * 37) % 360,
    backdropHue: (item.id * 53) % 360,
    posterUrl: image(item.poster_path),
    backdropUrl: image(item.backdrop_path, 'w1280'),
    trailerUrl: null,
    providers: [],
    popularity: item.popularity || 0,
  };
}

export async function tmdbCatalog({ q, type = 'all', genre = '', sort = 'popular', page = 1 } = {}) {
  if (q) {
    const data = await get('/search/multi', { query: q, page, include_adult: 'false' });
    let results = (data.results || []).filter((item) => item.media_type !== 'person');
    if (type !== 'all') results = results.filter((item) => (type === 'series' ? item.media_type === 'tv' : item.media_type === 'movie'));
    return {
      results: results.map((item) => mapTitle(item)),
      page: data.page || 1,
      totalPages: Math.min(data.total_pages || 1, 500),
      source: 'tmdb',
    };
  }

  const sorts = {
    popular: 'popularity.desc',
    rating: 'vote_average.desc',
    recent: 'primary_release_date.desc',
    oldest: 'primary_release_date.asc',
    revenue: 'revenue.desc',
  };
  const endpoint = type === 'series' ? '/discover/tv' : type === 'movie' ? '/discover/movie' : '/trending/all/week';
  const params = { page, sort_by: sorts[sort] || sorts.popular, 'vote_count.gte': 50 };
  if (type === 'series' && sort === 'recent') params['first_air_date.desc'] = undefined;
  if (type !== 'all') params.with_genres = genreMapToId(genre);

  const data = await get(endpoint, params);
  const results = (data.results || [])
    .filter((item) => item.media_type !== 'person')
    .map((item) => mapTitle(item, type === 'all' ? undefined : type));
  return { results, page: data.page || 1, totalPages: Math.min(data.total_pages || 1, 500), source: 'tmdb' };
}

function genreMapToId(name) {
  if (!name) return undefined;
  const entry = Object.entries(GENRE_NAMES).find(([, label]) => label.toLowerCase() === name.toLowerCase());
  return entry ? entry[0] : undefined;
}

export async function tmdbTitle(id) {
  const [kind, rawId] = String(id).split(':');
  if (!rawId || !['movie', 'tv'].includes(kind)) return null;
  const [details, videos, providers] = await Promise.all([
    get(`/${kind}/${rawId}`, { append_to_response: 'credits' }),
    get(`/${kind}/${rawId}/videos`).catch(() => ({ results: [] })),
    get(`/${kind}/${rawId}/watch/providers`).catch(() => ({ results: {} })),
  ]);

  const base = mapTitle({ ...details, media_type: kind }, kind === 'tv' ? 'series' : 'movie');
  const crew = details.credits?.crew || [];
  const director = crew.filter((person) => person.job === 'Director').map((person) => person.name).join(', ');
  const trailer = (videos.results || []).find(
    (video) => video.site === 'YouTube' && ['Trailer', 'Teaser'].includes(video.type) && video.official
  ) || (videos.results || []).find((video) => video.site === 'YouTube' && video.type === 'Trailer');

  return {
    ...base,
    director: director || (details.created_by || []).map((person) => person.name).join(', '),
    cast: (details.credits?.cast || []).slice(0, 8).map((person) => person.name),
    tagline: details.tagline || '',
    status: details.status || '',
    trailerUrl: trailer ? `https://www.youtube.com/embed/${trailer.key}` : null,
    providers: mapProviders(providers),
    seasons: details.number_of_seasons || base.seasons,
    episodeRuntime: details.episode_run_time?.[0] || base.episodeRuntime,
    genres: (details.genres || []).map((genre) => genre.name),
    rating: details.vote_average ? Math.round(details.vote_average * 10) / 10 : base.rating,
  };
}

export async function tmdbTrending() {
  const data = await get('/trending/all/week');
  return (data.results || []).filter((item) => item.media_type !== 'person').map((item) => mapTitle(item));
}
