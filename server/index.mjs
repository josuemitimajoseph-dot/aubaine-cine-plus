import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

import {
  createUser, getUser, getUserByCode, updateUser, referralCount, listReferrals, claimReferral,
  leaderboard, getLibrary, upsertLibrary, removeLibrary, trackEvent, eventStats, globalStats,
} from './db.mjs';
import { DEMO_TITLES, GENRES } from './catalog.mjs';
import { CHANNELS, CHANNEL_CATEGORIES } from './channels.mjs';
import { DOWNLOADS, DOWNLOAD_LICENSES } from './downloads.mjs';
import { SPORT_SOURCES } from './sports.mjs';
import { tmdbEnabled, tmdbCatalog, tmdbTitle, tmdbTrending } from './tmdb.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 8787);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-me';
const VERSION = '1.0.0';

const DEMO_BY_ID = new Map(DEMO_TITLES.map((item) => [item.id, item]));

/* ----------------------------- utilitaires ----------------------------- */

const normalizeText = (value) => String(value || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  });
  res.end(body);
}

async function readBody(req, limit = 64 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Corps de requête trop volumineux'), { status: 413 });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    throw Object.assign(new Error('JSON invalide'), { status: 400 });
  }
}

function authUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  return getUser(token);
}

// Limiteur simple : 120 requêtes/minute par IP sur les routes d'écriture.
const buckets = new Map();
function rateLimit(req) {
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || now - bucket.start > 60_000) {
    buckets.set(ip, { start: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= 120;
}

/* ------------------------------ catalogue ------------------------------ */

function demoCatalog({ q, type, genre, sort, page }) {
  const perPage = 24;
  let items = [...DEMO_TITLES];

  if (type === 'movie' || type === 'series') items = items.filter((item) => item.type === type);
  if (genre) items = items.filter((item) => item.genres.some((value) => normalizeText(value) === normalizeText(genre)));

  if (q) {
    const needle = normalizeText(q);
    items = items.filter((item) =>
      normalizeText(item.title).includes(needle) ||
      normalizeText(item.originalTitle).includes(needle) ||
      normalizeText(item.director).includes(needle) ||
      item.cast.some((person) => normalizeText(person).includes(needle)) ||
      item.genres.some((value) => normalizeText(value).includes(needle))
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

async function catalog(params) {
  if (tmdbEnabled) {
    try {
      return await tmdbCatalog(params);
    } catch (error) {
      console.warn('[tmdb] repli sur le catalogue local :', error.message);
    }
  }
  return demoCatalog(params);
}

async function titleById(id) {
  if (tmdbEnabled && /^(movie|tv):\d+$/.test(id)) {
    try {
      return await tmdbTitle(id);
    } catch (error) {
      console.warn('[tmdb] fiche indisponible :', error.message);
    }
  }
  return DEMO_BY_ID.get(id) || null;
}

function catalogMeta() {
  const stats = globalStats();
  return {
    version: VERSION,
    source: tmdbEnabled ? 'tmdb' : 'demo',
    tmdb: tmdbEnabled,
    genres: GENRES,
    channelCategories: CHANNEL_CATEGORIES,
    channelCount: CHANNELS.length,
    downloadCount: DOWNLOADS.length,
    downloadLicenses: DOWNLOAD_LICENSES,
    region: process.env.TMDB_REGION || 'FR',
    users: stats.users,
    saves: stats.saves,
  };
}

function publicUser(user) {
  if (!user) return null;
  const library = getLibrary(user.id);
  const counts = { watchlist: 0, watching: 0, done: 0, dropped: 0 };
  let minutes = 0;
  for (const item of library) {
    counts[item.status] = (counts[item.status] || 0) + 1;
    if (item.status === 'done') {
      const meta = DEMO_BY_ID.get(item.titleId);
      minutes += meta?.runtime || meta?.episodeRuntime || 100;
    }
  }
  return {
    id: user.id,
    code: user.code,
    name: user.name,
    lang: user.lang,
    theme: user.theme,
    createdAt: user.created_at,
    referrals: referralCount(user.id),
    stats: { ...counts, minutes, library: library.length },
    badges: computeBadges({ ...counts, referrals: referralCount(user.id), minutes }),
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

/* -------------------------------- routes -------------------------------- */

const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const regex = new RegExp(`^${pattern.replace(/:([a-zA-Z]+)/g, (_, key) => {
    keys.push(key);
    return '([^/]+)';
  })}$`);
  routes.push({ method, regex, keys, handler });
};

route('GET', '/api/health', async (_req, res) => {
  json(res, 200, { ok: true, version: VERSION, tmdb: tmdbEnabled, uptime: Math.round(process.uptime()) });
});

route('GET', '/api/meta', async (_req, res) => {
  json(res, 200, catalogMeta());
});

route('GET', '/api/catalog', async (req, res, _params, url) => {
  const data = await catalog({
    q: url.searchParams.get('q') || '',
    type: url.searchParams.get('type') || 'all',
    genre: url.searchParams.get('genre') || '',
    sort: url.searchParams.get('sort') || 'popular',
    page: url.searchParams.get('page') || 1,
  });
  json(res, 200, data);
});

route('GET', '/api/home', async (_req, res) => {
  const [trending, movies, series] = await Promise.all([
    tmdbEnabled ? tmdbTrending().catch(() => demoCatalog({ sort: 'popular' }).results.slice(0, 12)) : demoCatalog({ sort: 'popular' }).results.slice(0, 12),
    catalog({ type: 'movie', sort: 'rating', page: 1 }),
    catalog({ type: 'series', sort: 'rating', page: 1 }),
  ]);
  const picks = tmdbEnabled ? await catalog({ sort: 'recent', page: 1 }).catch(() => ({ results: [] })) : null;
  json(res, 200, {
    trending: trending.slice(0, 12),
    topMovies: movies.results.slice(0, 12),
    topSeries: series.results.slice(0, 12),
    fresh: (picks?.results || []).slice(0, 12),
    channels: CHANNELS.slice(0, 12),
    ...catalogMeta(),
  });
});

route('GET', '/api/channels', async (_req, res, _params, url) => {
  const category = url.searchParams.get('category') || '';
  const q = normalizeText(url.searchParams.get('q') || '');
  let list = [...CHANNELS];
  if (category) list = list.filter((channel) => normalizeText(channel.category) === normalizeText(category));
  if (q) {
    list = list.filter((channel) =>
      normalizeText(channel.name).includes(q) ||
      normalizeText(channel.network).includes(q) ||
      normalizeText(channel.category).includes(q) ||
      normalizeText(channel.description).includes(q)
    );
  }
  json(res, 200, { channels: list, total: list.length, categories: CHANNEL_CATEGORIES });
});

route('GET', '/api/sports', async (_req, res) => {
  json(res, 200, {
    sources: SPORT_SOURCES,
    notice: 'Les matchs disponibles dépendent des droits, de la région et du programme du diffuseur.',
  });
});

route('GET', '/api/downloads', async (_req, res, _params, url) => {
  const license = url.searchParams.get('license') || '';
  const q = normalizeText(url.searchParams.get('q') || '');
  let list = [...DOWNLOADS];
  if (license) {
    list = list.filter((item) =>
      license === 'Creative Commons'
        ? item.license.toLowerCase().startsWith('cc')
        : normalizeText(item.license) === normalizeText(license)
    );
  }
  if (q) {
    list = list.filter((item) =>
      normalizeText(item.title).includes(q) ||
      normalizeText(item.director).includes(q) ||
      normalizeText(item.description).includes(q)
    );
  }
  json(res, 200, { downloads: list, total: list.length, licenses: DOWNLOAD_LICENSES });
});

route('GET', '/api/title/:id', async (_req, res, params) => {
  const item = await titleById(decodeURIComponent(params.id));
  if (!item) return json(res, 404, { error: 'Titre introuvable' });
  json(res, 200, item);
});

route('GET', '/api/titles', async (_req, res, _params, url) => {
  const ids = (url.searchParams.get('ids') || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 60);
  if (!ids.length) return json(res, 200, { results: [] });
  const items = await Promise.all(ids.map((id) => titleById(decodeURIComponent(id)).catch(() => null)));
  json(res, 200, { results: items.filter(Boolean) });
});

route('GET', '/api/leaderboard', async (_req, res) => {
  json(res, 200, { leaders: leaderboard(10) });
});

route('GET', '/api/invite/:code', async (req, res, params) => {
  const inviter = getUserByCode(decodeURIComponent(params.code));
  if (!inviter) return json(res, 404, { valid: false, error: 'Code de parrainage inconnu' });
  trackEvent('invite_view', { code: inviter.code }, inviter.id);
  json(res, 200, {
    valid: true,
    code: inviter.code,
    inviterName: inviter.name,
    referrals: referralCount(inviter.id),
    memberSince: inviter.created_at,
  });
});

route('POST', '/api/session', async (req, res) => {
  if (!rateLimit(req)) return json(res, 429, { error: 'Trop de requêtes, réessaie dans une minute.' });
  const body = await readBody(req);
  const user = createUser({
    lang: body.lang === 'en' ? 'en' : 'fr',
    referredBy: body.ref ? String(body.ref).slice(0, 16) : null,
    name: body.name,
  });
  trackEvent('session_created', { ref: Boolean(body.ref) }, user.id);
  json(res, 201, { token: user.id, user: publicUser(user) });
});

route('GET', '/api/me', async (req, res) => {
  const user = authUser(req);
  if (!user) return json(res, 401, { error: 'Session requise' });
  json(res, 200, {
    user: publicUser(user),
    library: getLibrary(user.id),
    referrals: listReferrals(user.id),
  });
});

route('PATCH', '/api/me', async (req, res) => {
  const user = authUser(req);
  if (!user) return json(res, 401, { error: 'Session requise' });
  const body = await readBody(req);
  const updated = updateUser(user.id, body);
  json(res, 200, { user: publicUser(updated) });
});

route('POST', '/api/me/claim', async (req, res) => {
  const user = authUser(req);
  if (!user) return json(res, 401, { error: 'Session requise' });
  const body = await readBody(req);
  const result = claimReferral(user.id, String(body.code || '').slice(0, 16));
  if (!result.ok) return json(res, 400, { error: result.error });
  json(res, 200, { ok: true, referredBy: result.referredBy, user: publicUser(getUser(user.id)) });
});

route('PUT', '/api/me/library/:id', async (req, res, params) => {
  const user = authUser(req);
  if (!user) return json(res, 401, { error: 'Session requise' });
  if (!rateLimit(req)) return json(res, 429, { error: 'Trop de requêtes.' });
  const id = decodeURIComponent(params.id).slice(0, 64);
  const body = await readBody(req);
  const item = upsertLibrary(user.id, id, body);
  trackEvent('library_update', { id, status: item?.status }, user.id);
  json(res, 200, { item, user: publicUser(user) });
});

route('DELETE', '/api/me/library/:id', async (req, res, params) => {
  const user = authUser(req);
  if (!user) return json(res, 401, { error: 'Session requise' });
  removeLibrary(user.id, decodeURIComponent(params.id));
  json(res, 200, { ok: true, user: publicUser(user) });
});

route('GET', '/api/me/export', async (req, res, _params, url) => {
  const user = authUser(req);
  if (!user) return json(res, 401, { error: 'Session requise' });
  const library = getLibrary(user.id);

  if ((url.searchParams.get('format') || '').toLowerCase() === 'csv') {
    const rows = [
      ['titre_id', 'statut', 'progression', 'note', 'modifie_le'],
      ...library.map((item) => [
        item.titleId,
        item.status,
        String(item.progress),
        item.rating === null ? '' : String(item.rating),
        new Date(item.updatedAt).toISOString(),
      ]),
    ];
    const csv = '\uFEFF' + rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    res.writeHead(200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="aubaine-cine-${user.code}.csv"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    res.end(csv);
    return;
  }

  json(res, 200, {
    exportedAt: new Date().toISOString(),
    app: 'Aubaine Ciné+',
    user: publicUser(user),
    library,
    referrals: listReferrals(user.id),
  });
});

route('POST', '/api/events', async (req, res) => {
  if (!rateLimit(req)) return json(res, 429, { error: 'Trop de requêtes.' });
  const user = authUser(req);
  const body = await readBody(req, 8 * 1024);
  trackEvent(body.type || 'unknown', body.meta || {}, user?.id || null);
  json(res, 202, { ok: true });
});

route('GET', '/api/admin/stats', async (req, res) => {
  if (req.headers['x-admin-token'] !== ADMIN_TOKEN) return json(res, 401, { error: 'Jeton administrateur invalide' });
  json(res, 200, { ...eventStats(), meta: catalogMeta(), leaders: leaderboard(10) });
});

/* ------------------------------- statique ------------------------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

async function serveStatic(req, res, pathname) {
  if (!existsSync(DIST)) {
    res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Interface non compilée. Lance « npm run dev » ou « npm run build ».');
    return;
  }
  let safePath = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  if (safePath.includes('..')) safePath = '/';
  let filePath = join(DIST, safePath);
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = join(filePath, 'index.html');
  } catch {
    if (!extname(safePath)) filePath = join(DIST, 'index.html');
    else {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Introuvable');
      return;
    }
  }
  try {
    const data = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    });
    res.end(req.method === 'HEAD' ? null : data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Introuvable');
  }
}

/* -------------------------------- serveur ------------------------------- */

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': req.headers.origin || '*',
      'access-control-allow-headers': 'authorization, content-type, x-admin-token',
      'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'access-control-max-age': '86400',
    });
    res.end();
    return;
  }

  if (pathname.startsWith('/api/')) {
    const method = req.method === 'HEAD' ? 'GET' : req.method;
    for (const entry of routes) {
      if (entry.method !== method) continue;
      const match = entry.regex.exec(pathname);
      if (!match) continue;
      const params = Object.fromEntries(entry.keys.map((key, index) => [key, match[index + 1]]));
      try {
        await entry.handler(req, res, params, url);
      } catch (error) {
        const status = error.status || 500;
        if (status >= 500) console.error('[api]', error);
        if (!res.headersSent) json(res, status, { error: status >= 500 ? 'Erreur interne' : error.message });
      }
      return;
    }
    json(res, 404, { error: 'Route inconnue' });
    return;
  }

  await serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`Aubaine Ciné+ API prête sur http://localhost:${PORT} (source: ${tmdbEnabled ? 'TMDB' : 'démo'})`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500);
  });
}
