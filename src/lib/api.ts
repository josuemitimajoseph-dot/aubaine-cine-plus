import type { CatalogResponse, ChannelsResponse, DownloadsResponse, HomeResponse, LibraryEntry, Meta, Referral, SportSource, Title, User } from './types';

const TOKEN_KEY = 'ac_token';

// Base de l'API : Worker Cloudflare en production, serveur local en dev.
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || '';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible */
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('accept', 'application/json');
  if (options.body) headers.set('content-type', 'application/json');
  const token = getToken();
  if (token) headers.set('authorization', `Bearer ${token}`);

  const response = await fetch(API_BASE + path, { ...options, headers });
  const text = await response.text();
  const payload = text ? safeJson(text) : null;
  if (!response.ok) {
    let message = `Erreur ${response.status}`;
    if (payload && typeof payload === 'object' && 'error' in payload) {
      const raw = (payload as { error?: unknown }).error;
      if (typeof raw === 'string' && raw) message = raw;
    }
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const query = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const suffix = search.toString();
  return suffix ? `?${suffix}` : '';
};

export const api = {
  meta: () => request<Meta>('/api/meta'),
  home: () => request<HomeResponse>('/api/home'),
  catalog: (params: { q?: string; type?: string; genre?: string; sort?: string; page?: number }) =>
    request<CatalogResponse>(`/api/catalog${query(params)}`),
  channels: (params: { q?: string; category?: string } = {}) =>
    request<ChannelsResponse>(`/api/channels${query(params)}`),
  sports: () => request<{ sources: SportSource[]; notice: string }>('/api/sports'),
  downloads: (params: { q?: string; license?: string } = {}) =>
    request<DownloadsResponse>(`/api/downloads${query(params)}`),
  title: (id: string) => request<Title>(`/api/title/${encodeURIComponent(id)}`),
  titles: (ids: string[]) =>
    request<{ results: Title[] }>(`/api/titles${query({ ids: ids.join(',') })}`).catch(() => ({ results: [] })),
  session: (body: { lang?: string; ref?: string | null; name?: string }) =>
    request<{ token: string; user: User }>('/api/session', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<{ user: User; library: LibraryEntry[]; referrals: Referral[] }>('/api/me'),
  updateMe: (body: Partial<Pick<User, 'name' | 'lang' | 'theme'>>) =>
    request<{ user: User }>('/api/me', { method: 'PATCH', body: JSON.stringify(body) }),
  claim: (code: string) =>
    request<{ ok: boolean; referredBy?: string; user: User }>('/api/me/claim', { method: 'POST', body: JSON.stringify({ code }) }),
  putLibrary: (id: string, body: { status?: string; progress?: number; rating?: number | null }) =>
    request<{ item: LibraryEntry; user: User }>(`/api/me/library/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteLibrary: (id: string) =>
    request<{ ok: boolean; user: User }>(`/api/me/library/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  invite: (code: string) =>
    request<{ valid: boolean; code: string; inviterName: string; referrals: number; memberSince: number }>(
      `/api/invite/${encodeURIComponent(code)}`
    ),
  leaderboard: () => request<{ leaders: Array<{ name: string; code: string; referrals: number }> }>('/api/leaderboard'),
  event: (type: string, meta: Record<string, unknown> = {}) =>
    request<{ ok: boolean }>('/api/events', { method: 'POST', body: JSON.stringify({ type, meta }) }).catch(() => ({ ok: false })),
  adminStats: (token: string) =>
    request<unknown>('/api/admin/stats', { headers: { 'x-admin-token': token } }),
};

export function exportUrl(format: 'json' | 'csv' = 'json') {
  return `${API_BASE}/api/me/export${format === 'csv' ? '?format=csv' : ''}`;
}
