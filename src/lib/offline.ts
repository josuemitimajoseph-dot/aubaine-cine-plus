import type { OfflineEntry, Title } from './types';

const KEY = 'ac_offline';
const IMAGE_CACHE = 'ac-images';
const EVENT = 'ac-offline-changed';

export function listOffline(): OfflineEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is OfflineEntry => Boolean(item && typeof item.id === 'string' && typeof item.title === 'string'))
      .sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export function isOffline(id: string): boolean {
  return listOffline().some((entry) => entry.id === id);
}

function persist(entries: OfflineEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    /* quota atteint : on garde l'affichage en mémoire */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function saveOffline(title: Title): OfflineEntry[] {
  const entry: OfflineEntry = {
    id: title.id,
    title: title.title,
    year: title.year,
    type: title.type,
    posterUrl: title.posterUrl || null,
    savedAt: Date.now(),
  };
  const entries = [entry, ...listOffline().filter((item) => item.id !== title.id)];
  persist(entries);
  void cacheArtwork([title.posterUrl, title.backdropUrl]);
  return entries;
}

export function removeOffline(id: string): OfflineEntry[] {
  const entries = listOffline().filter((entry) => entry.id !== id);
  persist(entries);
  return entries;
}

export function clearOffline(): void {
  persist([]);
}

export function subscribeOffline(listener: () => void) {
  const handler = () => listener();
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

async function cacheArtwork(urls: Array<string | null | undefined>) {
  if (typeof caches === 'undefined') return;
  const targets = urls.filter((url): url is string => Boolean(url));
  if (!targets.length) return;
  try {
    const cache = await caches.open(IMAGE_CACHE);
    await Promise.all(
      targets.map(async (url) => {
        try {
          const response = await fetch(url, { mode: 'cors' });
          if (response.ok) await cache.put(url, response);
        } catch {
          /* image indisponible */
        }
      })
    );
  } catch {
    /* stockage de cache indisponible */
  }
}

export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}

export function formatBytes(value: number): string {
  if (!value) return '0 Ko';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024)));
  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`;
}
