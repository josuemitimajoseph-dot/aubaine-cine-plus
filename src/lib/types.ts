export type MediaType = 'movie' | 'series';

export interface Provider {
  key: string;
  name: string;
  color: string;
  url: string;
  kind?: 'flatrate' | 'free' | 'ads' | 'rent' | 'buy';
  kindLabel?: string;
}

export interface Title {
  id: string;
  tmdbId?: number;
  source: 'demo' | 'tmdb';
  title: string;
  originalTitle?: string;
  year: number | null;
  type: MediaType;
  genres: string[];
  rating: number | null;
  votes: number;
  runtime: number | null;
  seasons: number | null;
  episodeRuntime: number | null;
  director: string;
  overview: string;
  cast: string[];
  tags: string[];
  hue: number;
  backdropHue: number;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  trailerUrl?: string | null;
  providers: Provider[];
  tagline?: string;
  status?: string;
  popularity?: number;
}

export interface Channel {
  id: string;
  name: string;
  network: string;
  category: string;
  lang: string;
  free: boolean;
  color: string;
  description: string;
  url: string;
  quality: string;
  logo: string;
  tags: string[];
}

export interface SportSource {
  id: string;
  name: string;
  url: string;
  scheduleUrl: string;
  description: string;
  cost: 'free';
  account: string;
  ads: string;
  territory: string;
  color: string;
}

export interface DownloadItem {
  id: string;
  title: string;
  year: number;
  director: string;
  country: string;
  runtime: number;
  license: string;
  source: string;
  pageUrl: string;
  description: string;
  hue: number;
}

export interface OfflineEntry {
  id: string;
  title: string;
  year: number | null;
  type: MediaType;
  posterUrl?: string | null;
  savedAt: number;
}

export interface LibraryEntry {
  titleId: string;
  status: 'watchlist' | 'watching' | 'done' | 'dropped';
  progress: number;
  rating: number | null;
  updatedAt: number;
}

export interface Badge {
  id: string;
  label: string;
}

export interface User {
  id: string;
  code: string;
  name: string;
  lang: 'fr' | 'en';
  theme: 'dark' | 'light';
  createdAt: number;
  referrals: number;
  stats: {
    watchlist: number;
    watching: number;
    done: number;
    dropped: number;
    minutes: number;
    library: number;
  };
  badges: Badge[];
}

export interface Referral {
  name: string;
  code: string;
  created_at: number;
}

export interface Meta {
  version: string;
  source: 'demo' | 'tmdb';
  tmdb: boolean;
  genres: string[];
  channelCategories: string[];
  channelCount: number;
  downloadCount: number;
  downloadLicenses: string[];
  region: string;
  users: number;
  saves: number;
}

export interface CatalogResponse {
  results: Title[];
  page: number;
  totalPages: number;
  total?: number;
  source: string;
}

export interface HomeResponse extends Meta {
  trending: Title[];
  topMovies: Title[];
  topSeries: Title[];
  fresh: Title[];
  channels: Channel[];
}

export interface ChannelsResponse {
  channels: Channel[];
  total: number;
  categories: string[];
}

export interface DownloadsResponse {
  downloads: DownloadItem[];
  total: number;
  licenses: string[];
}
