import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomInt } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DB_PATH = process.env.DB_PATH || join(ROOT, 'data', 'aubaine.db');

mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    code        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    lang        TEXT NOT NULL DEFAULT 'fr',
    theme       TEXT NOT NULL DEFAULT 'dark',
    avatar      TEXT NOT NULL DEFAULT '',
    referred_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS library (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title_id   TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'watchlist',
    progress   REAL NOT NULL DEFAULT 0,
    rating     INTEGER,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, title_id)
  );

  CREATE TABLE IF NOT EXISTS events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT,
    type       TEXT NOT NULL,
    meta       TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_events_type ON events(type, created_at);
  CREATE INDEX IF NOT EXISTS idx_users_ref ON users(referred_by);
`);

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newCode() {
  let out = '';
  for (let i = 0; i < 5; i += 1) out += ALPHABET[randomInt(ALPHABET.length)];
  return `AC-${out}`;
}

export function uniqueCode() {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const code = newCode();
    const row = db.prepare('SELECT 1 AS ok FROM users WHERE code = ?').get(code);
    if (!row) return code;
  }
  return `AC-${randomBytes(5).toString('hex').toUpperCase()}`;
}

const ADJECTIVES = ['Cinéphile', 'Nocturne', 'Solaire', 'Discret', 'Étoilé', 'Curieux'];
const NOUNS = ['Renard', 'Hibou', 'Pantera', 'Comète', 'Oiseau', 'Lynx'];

export function guestName() {
  return `${ADJECTIVES[randomInt(ADJECTIVES.length)]} ${NOUNS[randomInt(NOUNS.length)]}`;
}

export function createUser({ lang = 'fr', referredBy = null, name } = {}) {
  const id = randomBytes(24).toString('hex');
  const code = uniqueCode();
  const finalName = (name && String(name).trim().slice(0, 32)) || guestName();
  let inviter = null;

  if (referredBy) {
    const row = db.prepare('SELECT id FROM users WHERE code = ?').get(String(referredBy).toUpperCase()) ||
      db.prepare('SELECT id FROM users WHERE id = ?').get(String(referredBy));
    if (row) inviter = row.id;
  }

  db.prepare(
    'INSERT INTO users (id, code, name, lang, theme, referred_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, code, finalName, lang === 'en' ? 'en' : 'fr', 'dark', inviter, Date.now());

  return getUser(id);
}

export function getUser(id) {
  if (!id) return null;
  return db.prepare('SELECT * FROM users WHERE id = ?').get(String(id)) || null;
}

export function getUserByCode(code) {
  if (!code) return null;
  return db.prepare('SELECT * FROM users WHERE code = ?').get(String(code).toUpperCase()) || null;
}

export function updateUser(id, patch = {}) {
  const user = getUser(id);
  if (!user) return null;
  const name = patch.name === undefined ? user.name : String(patch.name).trim().slice(0, 32) || user.name;
  const lang = patch.lang === undefined ? user.lang : patch.lang === 'en' ? 'en' : 'fr';
  const theme = patch.theme === undefined ? user.theme : patch.theme === 'light' ? 'light' : 'dark';
  db.prepare('UPDATE users SET name = ?, lang = ?, theme = ? WHERE id = ?').run(name, lang, theme, user.id);
  return getUser(user.id);
}

export function referralCount(userId) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM users WHERE referred_by = ?').get(userId);
  return row ? Number(row.n) : 0;
}

export function claimReferral(userId, code) {
  const user = getUser(userId);
  if (!user) return { ok: false, error: 'Session inconnue' };
  if (user.referred_by) return { ok: false, error: 'Ce compte a déjà un parrain' };
  const inviter = getUserByCode(code) || getUser(code);
  if (!inviter) return { ok: false, error: 'Code de parrainage invalide' };
  if (inviter.id === user.id) return { ok: false, error: 'Tu ne peux pas te parrainer toi-même' };
  db.prepare('UPDATE users SET referred_by = ? WHERE id = ?').run(inviter.id, user.id);
  trackEvent('referral_claimed', { code: inviter.code }, user.id);
  return { ok: true, referredBy: inviter.name };
}

export function listReferrals(userId, limit = 25) {
  return db.prepare(
    'SELECT name, code, created_at FROM users WHERE referred_by = ? ORDER BY created_at DESC LIMIT ?'
  ).all(userId, limit);
}

export function leaderboard(limit = 10) {
  return db.prepare(`
    SELECT u.name, u.code, COUNT(r.id) AS referrals
    FROM users u JOIN users r ON r.referred_by = u.id
    GROUP BY u.id ORDER BY referrals DESC, u.created_at ASC LIMIT ?
  `).all(limit);
}

export function getLibrary(userId) {
  return db.prepare('SELECT title_id, status, progress, rating, updated_at FROM library WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId)
    .map((row) => ({
      titleId: row.title_id,
      status: row.status,
      progress: Number(row.progress),
      rating: row.rating === null ? null : Number(row.rating),
      updatedAt: Number(row.updated_at),
    }));
}

export function upsertLibrary(userId, titleId, patch = {}) {
  const existing = db.prepare('SELECT * FROM library WHERE user_id = ? AND title_id = ?').get(userId, titleId);
  const status = ['watchlist', 'watching', 'done', 'dropped'].includes(patch.status)
    ? patch.status
    : existing?.status || 'watchlist';
  const progress = patch.progress === undefined
    ? Number(existing?.progress ?? 0)
    : Math.min(100, Math.max(0, Number(patch.progress) || 0));
  const rating = patch.rating === undefined
    ? existing?.rating ?? null
    : patch.rating === null ? null : Math.min(10, Math.max(1, Number(patch.rating) || 0));

  db.prepare(`
    INSERT INTO library (user_id, title_id, status, progress, rating, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, title_id) DO UPDATE SET
      status = excluded.status, progress = excluded.progress,
      rating = excluded.rating, updated_at = excluded.updated_at
  `).run(userId, titleId, status, progress, rating, Date.now());

  return getLibrary(userId).find((item) => item.titleId === titleId) || null;
}

export function removeLibrary(userId, titleId) {
  const info = db.prepare('DELETE FROM library WHERE user_id = ? AND title_id = ?').run(userId, titleId);
  return Number(info.changes) > 0;
}

export function trackEvent(type, meta = {}, userId = null) {
  const clean = String(type || 'unknown').slice(0, 48);
  db.prepare('INSERT INTO events (user_id, type, meta, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, clean, JSON.stringify(meta ?? {}).slice(0, 2000), Date.now());
}

export function eventStats() {
  const totals = db.prepare('SELECT type, COUNT(*) AS n FROM events GROUP BY type ORDER BY n DESC').all();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const today = db.prepare('SELECT COUNT(*) AS n FROM events WHERE created_at >= ?').get(todayStart.getTime());
  const users = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  const referrals = db.prepare('SELECT COUNT(*) AS n FROM users WHERE referred_by IS NOT NULL').get();
  return {
    users: Number(users?.n ?? 0),
    referrals: Number(referrals?.n ?? 0),
    eventsToday: Number(today?.n ?? 0),
    totals: totals.map((row) => ({ type: row.type, count: Number(row.n) })),
    recent: db.prepare('SELECT type, meta, created_at FROM events ORDER BY id DESC LIMIT 20')
      .all()
      .map((row) => ({ type: row.type, meta: JSON.parse(row.meta), createdAt: Number(row.created_at) })),
  };
}

export function globalStats() {
  const users = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  const saves = db.prepare('SELECT COUNT(*) AS n FROM library').get();
  return { users: Number(users?.n ?? 0), saves: Number(saves?.n ?? 0) };
}
