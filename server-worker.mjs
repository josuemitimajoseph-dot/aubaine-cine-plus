// Cloudflare Worker pour Aubaine Ciné+ — API backend (D1)
// Déploiement : npx wrangler deploy
// Base : D1 "aubaine-cine" (users, library, events)

import { CHANNELS, CHANNEL_CATEGORIES } from './server/channels.mjs';
import { DEMO_TITLES, GENRES } from './server/catalog.mjs';
import { SPORT_SOURCES } from './server/sports.mjs';
import { DOWNLOADS, DOWNLOAD_LICENSES } from './server/downloads.mjs';

const VERSION = '1.0.0';
const ADMIN_TOKEN = 'change-me';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'authorization, content-type, x-admin-token',
      'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    },
  });
}

const DEMO_BY_ID = new Map(DEMO_TITLES.map((item) => [item.id, item]));
const STATUSES = ['watchlist', 'watching', 'done', 'dropped'];

function catalogMeta(stats = { users: 0, saves: 0 }) {
  return {
    version: VERSION,
    source: 'demo',
    tmdb: false,
    genres: GENRES,
    channelCategories: CHANNEL_CATEGORIES,
    channelCount: CHANNELS.length,
    downloadCount: DOWNLOADS.length,
    downloadLicenses: DOWNLOAD_LICENSES,
    region: 'FR',
    users: stats.users,
    saves: stats.saves,
  };
}

/* --------------------------- utilitaires --------------------------- */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `AC-${out}`;
}
function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const ADJECTIVES = ['Cinéphile', 'Nocturne', 'Solaire', 'Discret', 'Étoilé', 'Curieux'];
const NOUNS = ['Renard', 'Hibou', 'Pantera', 'Comète', 'Oiseau', 'Lynx'];
function guestName() {
  const a = ADJECTIVES[crypto.getRandomValues(new Uint8Array(1))[0] % ADJECTIVES.length];
  const n = NOUNS[crypto.getRandomValues(new Uint8Array(1))[0] % NOUNS.length];
  return `${a} ${n}`;
}

async function getUser(env, id) {
  if (!id) return null;
  return await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(String(id)).first();
}
async function getUserByCode(env, code) {
  if (!code) return null;
  return await env.DB.prepare('SELECT * FROM users WHERE code = ?').bind(String(code).toUpperCase()).first();
}
async function referralCount(env, userId) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE referred_by = ?').bind(userId).first();
  return Number(row?.n ?? 0);
}
async function getLibrary(env, userId) {
  const { results } = await env.DB
    .prepare('SELECT title_id, status, progress, rating, updated_at FROM library WHERE user_id = ? ORDER BY updated_at DESC')
    .bind(userId).all();
  return results.map((row) => ({
    titleId: row.title_id,
    status: row.status,
    progress: Number(row.progress),
    rating: row.rating === null ? null : Number(row.rating),
    updatedAt: Number(row.updated_at),
  }));
}
async function trackEvent(env, type, meta = {}, userId = null) {
  await env.DB
    .prepare('INSERT INTO events (user_id, type, meta, created_at) VALUES (?, ?, ?, ?)')
    .bind(userId, String(type || 'unknown').slice(0, 48), JSON.stringify(meta ?? {}).slice(0, 2000), Date.now())
    .run();
}
async function globalStats(env) {
  const users = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
  const saves = await env.DB.prepare('SELECT COUNT(*) AS n FROM library').first();
  return { users: Number(users?.n ?? 0), saves: Number(saves?.n ?? 0) };
}
async function listReferrals(env, userId, limit = 25) {
  const { results } = await env.DB
    .prepare('SELECT name, code, created_at FROM users WHERE referred_by = ? ORDER BY created_at DESC LIMIT ?')
    .bind(userId, limit).all();
  return results;
}
async function leaderboard(env, limit = 10) {
  const { results } = await env.DB.prepare(`
    SELECT u.name, u.code, COUNT(r.id) AS referrals
    FROM users u JOIN users r ON r.referred_by = u.id
    GROUP BY u.id ORDER BY referrals DESC, u.created_at ASC LIMIT ?
  `).bind(limit).all();
  return results;
}

async function publicUser(env, user) {
  if (!user) return null;
  const library = await getLibrary(env, user.id);
  const counts = { watchlist: 0, watching: 0, done: 0, dropped: 0 };
  let minutes = 0;
  for (const item of library) {
    counts[item.status] = (counts[item.status] || 0) + 1;
    if (item.status === 'done') {
      const meta = DEMO_BY_ID.get(item.titleId);
      minutes += meta?.runtime || meta?.episodeRuntime || 100;
    }
  }
  const referrals = await referralCount(env, user.id);
  return {
    id: user.id,
    code: user.code,
    name: user.name,
    lang: user.lang,
    theme: user.theme,
    createdAt: user.created_at,
    referrals,
    stats: { ...counts, minutes, library: library.length },
    badges: computeBadges({ ...counts, referrals, minutes }),
  };
}

function computeBadges({ watchlist, watching, done, referrals, minutes }) {
  const badges = [];
  if (done >= 1) badges.push({ id: 'first-done', label: 'Premier visionnage' });
  if (done >= 10) badges.push({ id: 'cinephile', label: 'Cinéphile (10 terminés)' });
  if (watchlist >= 5) badges.push({ id: 'curator', label: 'Curateur (5 en watchlist)' });
  if (referrals >= 1) badges.push({ id: 'recruiter', label: 'Parrain' });
  if (referrals >= 5) badges.push({ id: 'ambassador', label: 'Ambassadeur (5 filleuls)' });
  if (minutes >= 600) badges.push({ id: 'marathon', label: 'Marathon (10 h)' });
  if (watching >= 3) badges.push({ id: 'multitask', label: 'Multi-séries' });
  return badges;
}

function authUser(request, env) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  return token ? getUser(env, token) : Promise.resolve(null);
}

function demoCatalog({ q, type, genre, sort, page }) {
  const perPage = 24;
  let items = [...DEMO_TITLES];
  if (type === 'movie' || type === 'series') items = items.filter((item) => item.type === type);
  if (genre) items = items.filter((item) => item.genres.includes(genre));
  if (q) {
    const needle = q.toLowerCase();
    items = items.filter((item) =>
      item.title.toLowerCase().includes(needle) ||
      item.originalTitle.toLowerCase().includes(needle) ||
      item.director.toLowerCase().includes(needle) ||
      item.cast.some((p) => p.toLowerCase().includes(needle)) ||
      item.genres.some((g) => g.toLowerCase().includes(needle))
    );
  }
  const sorters = {
    popular: (a, b) => b.votes - a.votes,
    rating: (a, b) => b.rating - a.rating,
    recent: (a, b) => b.year - a.year,
    oldest: (a, b) => a.year - b.year,
    az: (a, b) => a.title.localeCompare(b.title, 'fr'),
  };
  items.sort(sorters[sort] || sorters.popular);
  const current = Math.max(1, Number(page) || 1);
  return {
    results: items.slice((current - 1) * perPage, current * perPage),
    page: current,
    totalPages: Math.max(1, Math.ceil(items.length / perPage)),
    total: items.length,
    source: 'demo',
  };
}

/* ------------------------------ routes ------------------------------ */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;

    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': request.headers.get('origin') || '*',
          'access-control-allow-headers': 'authorization, content-type, x-admin-token',
          'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'access-control-max-age': '86400',
        },
      });
    }

    if (!pathname.startsWith('/api/')) {
      return json({ error: 'Route inconnue' }, 404);
    }

    try {
      /* ---- lecture ---- */

      if (pathname === '/api/health' && method === 'GET') {
        return json({ ok: true, version: VERSION, tmdb: false, uptime: 0 });
      }

      if (pathname === '/api/meta' && method === 'GET') {
        return json(catalogMeta(await globalStats(env)));
      }

      if (pathname === '/api/channels' && method === 'GET') {
        const category = url.searchParams.get('category') || '';
        const q = (url.searchParams.get('q') || '').toLowerCase();
        let list = [...CHANNELS];
        if (category) list = list.filter((c) => c.category.toLowerCase() === category.toLowerCase());
        if (q) {
          list = list.filter((c) =>
            c.name.toLowerCase().includes(q) ||
            c.network.toLowerCase().includes(q) ||
            c.category.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)
          );
        }
        return json({ channels: list, total: list.length, categories: CHANNEL_CATEGORIES });
      }

      if (pathname === '/api/home' && method === 'GET') {
        const trending = DEMO_TITLES.slice().sort((a, b) => b.votes - a.votes).slice(0, 12);
        const movies = DEMO_TITLES.filter((t) => t.type === 'movie').sort((a, b) => b.rating - a.rating).slice(0, 12);
        const series = DEMO_TITLES.filter((t) => t.type === 'series').sort((a, b) => b.rating - a.rating).slice(0, 12);
        const fresh = DEMO_TITLES.slice().sort((a, b) => b.year - a.year).slice(0, 12);
        return json({
          trending,
          topMovies: movies,
          topSeries: series,
          fresh,
          channels: CHANNELS.slice(0, 12),
          ...catalogMeta(await globalStats(env)),
        });
      }

      if (pathname === '/api/catalog' && method === 'GET') {
        return json(demoCatalog({
          q: url.searchParams.get('q') || '',
          type: url.searchParams.get('type') || 'all',
          genre: url.searchParams.get('genre') || '',
          sort: url.searchParams.get('sort') || 'popular',
          page: url.searchParams.get('page') || 1,
        }));
      }

      if (pathname.startsWith('/api/title/') && method === 'GET') {
        const id = decodeURIComponent(pathname.slice('/api/title/'.length));
        const item = DEMO_BY_ID.get(id);
        if (!item) return json({ error: 'Titre introuvable' }, 404);
        return json(item);
      }

      if (pathname === '/api/titles' && method === 'GET') {
        const ids = (url.searchParams.get('ids') || '').split(',').map((v) => v.trim()).filter(Boolean).slice(0, 60);
        const results = ids.map((id) => DEMO_BY_ID.get(id)).filter(Boolean);
        return json({ results });
      }

      if (pathname === '/api/sports' && method === 'GET') {
        return json({
          sources: SPORT_SOURCES,
          notice: 'Les matchs disponibles dépendent des droits, de la région et du programme du diffuseur.',
        });
      }

      if (pathname === '/api/downloads' && method === 'GET') {
        const license = url.searchParams.get('license') || '';
        const q = (url.searchParams.get('q') || '').toLowerCase();
        let list = [...DOWNLOADS];
        if (license) list = list.filter((item) => item.license === license);
        if (q) {
          list = list.filter((item) =>
            item.title.toLowerCase().includes(q) ||
            item.director.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q)
          );
        }
        return json({ downloads: list, total: list.length, licenses: DOWNLOAD_LICENSES });
      }

      if (pathname === '/api/leaderboard' && method === 'GET') {
        return json({ leaders: await leaderboard(env, 10) });
      }

      if (pathname.startsWith('/api/invite/') && method === 'GET') {
        const code = decodeURIComponent(pathname.slice('/api/invite/'.length));
        const inviter = await getUserByCode(env, code);
        if (!inviter) return json({ valid: false, error: 'Code de parrainage inconnu' }, 404);
        await trackEvent(env, 'invite_view', { code: inviter.code }, inviter.id);
        return json({
          valid: true,
          code: inviter.code,
          inviterName: inviter.name,
          referrals: await referralCount(env, inviter.id),
          memberSince: inviter.created_at,
        });
      }

      /* ---- session ---- */

      if (pathname === '/api/session' && method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const lang = body.lang === 'en' ? 'en' : 'fr';
        const name = (body.name && String(body.name).trim().slice(0, 32)) || guestName();
        const id = randomId();

        let inviter = null;
        if (body.ref) {
          const ref = String(body.ref).slice(0, 16);
          const found = await getUserByCode(env, ref) || await getUser(env, ref);
          if (found) inviter = found.id;
        }

        // Générer un code unique
        let code = randomCode();
        for (let i = 0; i < 10; i++) {
          const clash = await getUserByCode(env, code);
          if (!clash) break;
          code = randomCode();
        }

        await env.DB
          .prepare('INSERT INTO users (id, code, name, lang, theme, referred_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .bind(id, code, name, lang, 'dark', inviter, Date.now())
          .run();
        await trackEvent(env, 'session_created', { ref: Boolean(body.ref) }, id);

        const user = await getUser(env, id);
        return json({ token: user.id, user: await publicUser(env, user) }, 201);
      }

      /* ---- compte ---- */

      if (pathname === '/api/me' && method === 'GET') {
        const user = await authUser(request, env);
        if (!user) return json({ error: 'Session requise' }, 401);
        return json({
          user: await publicUser(env, user),
          library: await getLibrary(env, user.id),
          referrals: await listReferrals(env, user.id),
        });
      }

      if (pathname === '/api/me' && method === 'PATCH') {
        const user = await authUser(request, env);
        if (!user) return json({ error: 'Session requise' }, 401);
        const body = await request.json().catch(() => ({}));
        const name = body.name === undefined ? user.name : String(body.name).trim().slice(0, 32) || user.name;
        const lang = body.lang === undefined ? user.lang : body.lang === 'en' ? 'en' : 'fr';
        const theme = body.theme === undefined ? user.theme : body.theme === 'light' ? 'light' : 'dark';
        await env.DB.prepare('UPDATE users SET name = ?, lang = ?, theme = ? WHERE id = ?')
          .bind(name, lang, theme, user.id).run();
        return json({ user: await publicUser(env, await getUser(env, user.id)) });
      }

      if (pathname === '/api/me/claim' && method === 'POST') {
        const user = await authUser(request, env);
        if (!user) return json({ error: 'Session requise' }, 401);
        const body = await request.json().catch(() => ({}));
        if (user.referred_by) return json({ error: 'Ce compte a déjà un parrain' }, 400);
        const code = String(body.code || '').slice(0, 16);
        const inviter = await getUserByCode(env, code) || await getUser(env, code);
        if (!inviter) return json({ error: 'Code de parrainage invalide' }, 400);
        if (inviter.id === user.id) return json({ error: 'Tu ne peux pas te parrainer toi-même' }, 400);
        await env.DB.prepare('UPDATE users SET referred_by = ? WHERE id = ?').bind(inviter.id, user.id).run();
        await trackEvent(env, 'referral_claimed', { code: inviter.code }, user.id);
        return json({ ok: true, referredBy: inviter.name, user: await publicUser(env, await getUser(env, user.id)) });
      }

      /* ---- bibliothèque ---- */

      if (pathname.startsWith('/api/me/library/') && (method === 'PUT' || method === 'DELETE')) {
        const user = await authUser(request, env);
        if (!user) return json({ error: 'Session requise' }, 401);
        const titleId = decodeURIComponent(pathname.slice('/api/me/library/'.length)).slice(0, 64);

        if (method === 'DELETE') {
          await env.DB.prepare('DELETE FROM library WHERE user_id = ? AND title_id = ?').bind(user.id, titleId).run();
          return json({ ok: true, user: await publicUser(env, user) });
        }

        const body = await request.json().catch(() => ({}));
        const existing = await env.DB
          .prepare('SELECT * FROM library WHERE user_id = ? AND title_id = ?')
          .bind(user.id, titleId).first();
        const status = STATUSES.includes(body.status) ? body.status : existing?.status || 'watchlist';
        const progress = body.progress === undefined
          ? Number(existing?.progress ?? 0)
          : Math.min(100, Math.max(0, Number(body.progress) || 0));
        const rating = body.rating === undefined
          ? existing?.rating ?? null
          : body.rating === null ? null : Math.min(10, Math.max(1, Number(body.rating) || 0));

        await env.DB.prepare(`
          INSERT INTO library (user_id, title_id, status, progress, rating, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, title_id) DO UPDATE SET
            status = excluded.status, progress = excluded.progress,
            rating = excluded.rating, updated_at = excluded.updated_at
        `).bind(user.id, titleId, status, progress, rating, Date.now()).run();
        await trackEvent(env, 'library_update', { id: titleId, status }, user.id);

        const item = (await getLibrary(env, user.id)).find((i) => i.titleId === titleId) || null;
        return json({ item, user: await publicUser(env, user) });
      }

      if (pathname === '/api/me/export' && method === 'GET') {
        const user = await authUser(request, env);
        if (!user) return json({ error: 'Session requise' }, 401);
        const library = await getLibrary(env, user.id);

        if ((url.searchParams.get('format') || '').toLowerCase() === 'csv') {
          const rows = [
            ['titre_id', 'statut', 'progression', 'note', 'modifie_le'],
            ...library.map((item) => [
              item.titleId, item.status, String(item.progress),
              item.rating === null ? '' : String(item.rating),
              new Date(item.updatedAt).toISOString(),
            ]),
          ];
          const csv = '\uFEFF' + rows
            .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
            .join('\r\n');
          return new Response(csv, {
            status: 200,
            headers: {
              'content-type': 'text/csv; charset=utf-8',
              'content-disposition': `attachment; filename="aubaine-cine-${user.code}.csv"`,
              'cache-control': 'no-store',
              'access-control-allow-origin': '*',
            },
          });
        }

        return json({
          exportedAt: new Date().toISOString(),
          app: 'Aubaine Ciné+',
          user: await publicUser(env, user),
          library,
          referrals: await listReferrals(env, user.id),
        });
      }

      /* ---- événements / admin ---- */

      if (pathname === '/api/events' && method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const user = await authUser(request, env).catch(() => null);
        await trackEvent(env, body.type || 'unknown', body.meta || {}, user?.id || null);
        return json({ ok: true }, 202);
      }

      if (pathname === '/api/admin/stats' && method === 'GET') {
        if (request.headers.get('x-admin-token') !== ADMIN_TOKEN) {
          return json({ error: 'Jeton administrateur invalide' }, 401);
        }
        const totals = (await env.DB.prepare('SELECT type, COUNT(*) AS n FROM events GROUP BY type ORDER BY n DESC').all()).results;
        const users = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
        const referrals = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE referred_by IS NOT NULL').first();
        const recent = (await env.DB.prepare('SELECT type, meta, created_at FROM events ORDER BY id DESC LIMIT 20').all()).results
          .map((row) => ({ type: row.type, meta: JSON.parse(row.meta || '{}'), createdAt: Number(row.created_at) }));
        return json({
          users: Number(users?.n ?? 0),
          referrals: Number(referrals?.n ?? 0),
          eventsToday: 0,
          totals: totals.map((row) => ({ type: row.type, count: Number(row.n) })),
          recent,
          meta: catalogMeta(await globalStats(env)),
          leaders: await leaderboard(env, 10),
        });
      }

      return json({ error: 'Route inconnue' }, 404);
    } catch (error) {
      console.error('[api]', error);
      return json({ error: 'Erreur interne' }, 500);
    }
  },
};
