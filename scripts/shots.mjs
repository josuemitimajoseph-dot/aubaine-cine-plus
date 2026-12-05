// Capture d'écrans de contrôle (mobile / tablette / desktop).
// Usage : node scripts/shots.mjs [baseUrl]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.argv[2] || 'http://localhost:8787';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = join(process.cwd(), 'shots');
mkdirSync(OUT, { recursive: true });

const DEVICES = {
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  tablet: { width: 820, height: 1180, deviceScaleFactor: 1.5, isMobile: false, hasTouch: true },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
};

const PAGES = [
  ['home', '/'],
  ['explore', '/explorer?q=dune'],
  ['channels', '/direct'],
  ['downloads', '/telechargements'],
  ['detail', '/titre/dune-2'],
  ['library', '/bibliotheque'],
  ['profile', '/profil'],
  ['admin', '/admin'],
];

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--hide-scrollbars', '--no-first-run'],
});

const consoleErrors = [];

for (const [device, viewport] of Object.entries(DEVICES)) {
  const page = await browser.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`[${device}] ${message.text()}`);
  });
  page.on('pageerror', (error) => consoleErrors.push(`[${device}] ${error.message}`));
  await page.setViewport(viewport);

  for (const [name, path] of PAGES) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.waitForSelector('.page, .detail, .invite-hero, .empty', { timeout: 15000 }).catch(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 700));
    await page.screenshot({ path: join(OUT, `${name}-${device}.png`), fullPage: false });
    const metrics = await page.evaluate(() => ({
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
    }));
    console.log(`${device.padEnd(8)} ${name.padEnd(8)} ${metrics.width}px scroll=${metrics.scrollWidth}${metrics.overflow ? '  !!! DÉBORDEMENT' : ''}`);
  }
  await page.close();
}

// Mode TV : 1920x1080, préférence activée avant le chargement.
{
  const page = await browser.newPage();
  page.on('pageerror', (error) => consoleErrors.push(`[tv] ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`[tv] ${message.text()}`);
  });
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
  await page.evaluate(() => localStorage.setItem('ac_tv_mode', '1'));
  for (const [name, path] of [['home', '/'], ['channels', '/direct'], ['detail', '/titre/dune-2']]) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2' });
    await new Promise((resolve) => setTimeout(resolve, 700));
    await page.screenshot({ path: join(OUT, `tv-${name}.png`) });
    const isTv = await page.evaluate(() => document.documentElement.classList.contains('tv-mode'));
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    console.log(`tv       ${name.padEnd(8)} tv-mode=${isTv} scrollWidth=${width}`);
  }
  await page.close();
}

await browser.close();
if (consoleErrors.length) {
  console.log('\nErreurs console :');
  for (const error of [...new Set(consoleErrors)]) console.log('  ' + error);
} else {
  console.log('\nAucune erreur console.');
}
