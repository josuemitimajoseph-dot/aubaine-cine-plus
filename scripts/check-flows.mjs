// Vérifications fonctionnelles : fiche hors ligne, favoris de chaînes, parrainage, export.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.argv[2] || 'http://localhost:8787';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = join(process.cwd(), 'shots');
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--no-first-run'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

const clickText = async (label) => {
  const clicked = await page.evaluate((text) => {
    const target = [...document.querySelectorAll('button')].find((button) => button.textContent?.trim().includes(text));
    if (!target) return false;
    target.click();
    return true;
  }, label);
  if (!clicked) throw new Error(`bouton introuvable : ${label}`);
  await new Promise((resolve) => setTimeout(resolve, 600));
};

// 1. Hors ligne depuis une fiche
await page.goto(`${BASE}/titre/dune-2`, { waitUntil: 'networkidle2' });
await page.waitForSelector('.detail__actions');
const label = await page.evaluate(() => document.querySelector('.detail__actions')?.textContent || '');
console.log('boutons fiche :', label.replace(/\s+/g, ' ').trim());
await clickText('Hors ligne');
const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ac_offline') || '[]'));
console.log('fiches hors ligne :', stored.map((entry) => entry.title).join(', ') || '(aucune)');

// 2. La sélection apparaît sur /telechargements
await page.goto(`${BASE}/telechargements`, { waitUntil: 'networkidle2' });
await page.waitForSelector('.download-card');
const offlineCount = await page.evaluate(() => document.querySelectorAll('.offline-list li').length);
console.log('éléments hors ligne affichés :', offlineCount);
await page.screenshot({ path: join(OUT, 'downloads-offline-mobile.png') });

// 3. Favoris de chaînes
await page.goto(`${BASE}/direct`, { waitUntil: 'networkidle2' });
await page.waitForSelector('.channel-card__fav');
await page.click('.channel-card__fav');
await new Promise((resolve) => setTimeout(resolve, 400));
const favs = await page.evaluate(() => JSON.parse(localStorage.getItem('ac_channels_fav') || '[]'));
console.log('chaînes favorites :', favs.join(', ') || '(aucune)');
const favOn = await page.evaluate(() => document.querySelectorAll('.channel-card__fav.is-on').length);
console.log('étoiles actives :', favOn);

// 4. Page d'invitation (code du compte invité de cette session)
const session = await (await fetch(`${BASE}/api/session`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({}),
})).json();
await page.goto(`${BASE}/i/${session.user.code}`, { waitUntil: 'networkidle2' });
await page.waitForSelector('.invite-hero');
const inviteText = await page.evaluate(() => document.querySelector('.invite-hero')?.textContent?.replace(/\s+/g, ' ').trim());
console.log('invitation :', inviteText?.slice(0, 110));
await page.screenshot({ path: join(OUT, 'invite-mobile.png') });

// 5. Export CSV
const csv = await fetch(`${BASE}/api/me/export?format=csv`, {
  headers: { authorization: `Bearer ${session.token}` },
});
const csvText = await csv.text();
console.log('export CSV :', csv.status, csv.headers.get('content-type'), JSON.stringify(csvText.split('\r\n')[0]));

await browser.close();
console.log(errors.length ? `\nErreurs : ${[...new Set(errors)].join(' | ')}` : '\nAucune erreur console.');
