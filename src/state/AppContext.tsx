import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { api, setToken, getToken } from '../lib/api';
import type { LibraryEntry, Meta, Referral, Title, User } from '../lib/types';
import { detectLang, translate, type Lang, type TKey } from '../lib/i18n';
import { readTvPreference, writeTvPreference } from '../lib/tv';

type Toast = { id: number; message: string; tone: 'info' | 'success' | 'error' };

interface AppState {
  ready: boolean;
  user: User | null;
  library: LibraryEntry[];
  referrals: Referral[];
  meta: Meta | null;
  lang: Lang;
  theme: 'dark' | 'light';
  tvMode: boolean;
  toasts: Toast[];
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  notify: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: number) => void;
  setLang: (lang: Lang) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setTvMode: (value: boolean) => void;
  rename: (name: string) => Promise<void>;
  toggle: (title: Title) => Promise<void>;
  setStatus: (id: string, status: LibraryEntry['status']) => Promise<void>;
  setProgress: (id: string, progress: number) => Promise<void>;
  rate: (id: string, rating: number | null) => Promise<void>;
  claim: (code: string) => Promise<boolean>;
  refresh: () => Promise<void>;
  reset: () => void;
  entryOf: (id: string) => LibraryEntry | undefined;
  isSaved: (id: string) => boolean;
}

const AppContext = createContext<AppState | null>(null);

const PENDING_REF_KEY = 'ac_pending_ref';

function readStored<T extends string>(key: string, allowed: readonly T[]): T | null {
  try {
    const value = localStorage.getItem(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : null;
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [lang, setLangState] = useState<Lang>(() => readStored<'fr' | 'en'>('ac_lang', ['fr', 'en']) || detectLang());
  const [theme, setThemeState] = useState<'dark' | 'light'>(
    () => readStored<'dark' | 'light'>('ac_theme', ['dark', 'light']) || 'dark'
  );
  const [tvMode, setTvModeState] = useState<boolean>(() => readTvPreference());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const booted = useRef(false);

  const notify = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 3200);
  }, []);

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((item) => item.id !== id)), []);

  const applySession = useCallback((payload: { user: User; library: LibraryEntry[]; referrals: Referral[] }) => {
    setUser(payload.user);
    setLibrary(payload.library);
    setReferrals(payload.referrals);
  }, []);

  const refresh = useCallback(async () => {
    if (!getToken()) return;
    try {
      applySession(await api.me());
    } catch (error) {
      const status = (error as { status?: number }).status;
      if (status === 401) {
        setToken('');
        setUser(null);
        setLibrary([]);
      }
    }
  }, [applySession]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;

    let cancelled = false;
    (async () => {
      const metaPromise = api.meta().then((value) => !cancelled && setMeta(value)).catch(() => undefined);
      try {
        if (getToken()) {
          const payload = await api.me();
          if (!cancelled) applySession(payload);
        } else {
          const pendingRef = (() => {
            try {
              return localStorage.getItem(PENDING_REF_KEY);
            } catch {
              return null;
            }
          })();
          const payload = await api.session({ lang: detectLang(), ref: pendingRef });
          if (!cancelled) {
            setToken(payload.token);
            const full = await api.me();
            applySession(full);
            try {
              localStorage.removeItem(PENDING_REF_KEY);
            } catch {
              /* ignore */
            }
          }
        }
      } catch {
        /* mode hors ligne : l'app reste utilisable en lecture */
      } finally {
        await metaPromise;
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applySession]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('ac_theme', theme);
      localStorage.setItem('ac_lang', lang);
    } catch {
      /* ignore */
    }
  }, [theme, lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('tv-mode', tvMode);
  }, [tvMode]);

  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);

  const setLang = useCallback(
    (next: Lang) => {
      setLangState(next);
      if (user) api.updateMe({ lang: next }).then((payload) => setUser(payload.user)).catch(() => undefined);
    },
    [user]
  );

  const setTheme = useCallback(
    (next: 'dark' | 'light') => {
      setThemeState(next);
      if (user) api.updateMe({ theme: next }).then((payload) => setUser(payload.user)).catch(() => undefined);
    },
    [user]
  );

  const setTvMode = useCallback((value: boolean) => {
    setTvModeState(value);
    writeTvPreference(value);
  }, []);

  const rename = useCallback(
    async (name: string) => {
      const payload = await api.updateMe({ name });
      setUser(payload.user);
    },
    []
  );

  const entryOf = useCallback((id: string) => library.find((item) => item.titleId === id), [library]);
  const isSaved = useCallback((id: string) => library.some((item) => item.titleId === id), [library]);

  const mutate = useCallback(
    async (id: string, patch: { status?: LibraryEntry['status']; progress?: number; rating?: number | null }, fallback?: () => void) => {
      const previous = library;
      setLibrary((current) => {
        const existing = current.find((item) => item.titleId === id);
        const next: LibraryEntry = {
          titleId: id,
          status: patch.status || existing?.status || 'watchlist',
          progress: patch.progress ?? existing?.progress ?? 0,
          rating: patch.rating !== undefined ? patch.rating : existing?.rating ?? null,
          updatedAt: Date.now(),
        };
        return [next, ...current.filter((item) => item.titleId !== id)];
      });
      try {
        const payload = await api.putLibrary(id, patch);
        setUser(payload.user);
        setLibrary((current) =>
          current.map((item) => (item.titleId === id ? payload.item : item)).filter(Boolean)
        );
      } catch (error) {
        setLibrary(previous);
        fallback?.();
        notify((error as Error).message, 'error');
      }
    },
    [library, notify]
  );

  const toggle = useCallback(
    async (title: Title) => {
      const existing = entryOf(title.id);
      if (existing) {
        const previous = library;
        setLibrary((current) => current.filter((item) => item.titleId !== title.id));
        try {
          const payload = await api.deleteLibrary(title.id);
          setUser(payload.user);
          notify(lang === 'fr' ? 'Retiré de ta liste' : 'Removed from your list', 'info');
        } catch (error) {
          setLibrary(previous);
          notify((error as Error).message, 'error');
        }
      } else {
        await mutate(title.id, { status: 'watchlist' });
        notify(lang === 'fr' ? 'Ajouté à ta liste' : 'Added to your list', 'success');
      }
    },
    [entryOf, lang, library, mutate, notify]
  );

  const setStatus = useCallback(
    async (id: string, status: LibraryEntry['status']) => {
      await mutate(id, { status, progress: status === 'done' ? 100 : undefined });
    },
    [mutate]
  );

  const setProgress = useCallback(
    async (id: string, progress: number) => {
      await mutate(id, { progress, status: progress >= 95 ? 'done' : 'watching' });
    },
    [mutate]
  );

  const rate = useCallback(
    async (id: string, rating: number | null) => {
      await mutate(id, { rating });
    },
    [mutate]
  );

  const claim = useCallback(
    async (code: string) => {
      try {
        const payload = await api.claim(code);
        setUser(payload.user);
        await refresh();
        notify(
          lang === 'fr'
            ? `Parrainage enregistré avec ${payload.referredBy || code} !`
            : `Referral saved with ${payload.referredBy || code}!`,
          'success'
        );
        return true;
      } catch (error) {
        notify((error as Error).message, 'error');
        return false;
      }
    },
    [lang, notify, refresh]
  );

  const reset = useCallback(() => {
    setToken('');
    setUser(null);
    setLibrary([]);
    setReferrals([]);
    window.location.href = '/';
  }, []);

  const value = useMemo<AppState>(
    () => ({
      ready, user, library, referrals, meta, lang, theme, tvMode, toasts,
      t, notify, dismiss, setLang, setTheme, setTvMode, rename, toggle, setStatus, setProgress, rate,
      claim, refresh, reset, entryOf, isSaved,
    }),
    [ready, user, library, referrals, meta, lang, theme, tvMode, toasts, t, notify, dismiss, setLang, setTheme, setTvMode, rename, toggle, setStatus, setProgress, rate, claim, refresh, reset, entryOf, isSaved]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp doit être utilisé dans AppProvider');
  return context;
}
