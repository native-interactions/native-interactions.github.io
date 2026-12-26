// Checks the animations of the front page: each plays, each ends as it began, each can be switched off alone.
// Builds the site once per switch into a temporary folder; src/config/motion.ts itself is not touched.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview } from 'astro';
import { chromium } from 'playwright-core';

const fails = [];
const check = (name, bad) => {
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}`);
  for (const line of bad.slice(0, 20)) console.log(`       ${line}`);
  if (bad.length) fails.push(name);
};
const file = readFileSync('src/config/motion.ts', 'utf8');
const switches = [...file.matchAll(/^ {2}(\w+): (true|false),/gm)].map(([, name]) => name);
const temp = mkdtempSync(join(tmpdir(), 'motion-'));
const browser = await chromium.launch({ channel: 'chrome' });

/** What moves, and where: every picture on its own */
const PICTURES = { door: 1, claim1: 2, claim2: 3, claim3: 2, claim4: 1, claim5: 3 };
const all = [...Object.entries(PICTURES).flatMap(([name, n]) => Array.from({ length: n }, (_, i) => `${name} ${i + 1}`)), 'click on the door', 'crosshair', 'menu', 'theme'];
const belongs = (what, name) => what.startsWith(`${name} `)
  || (name === 'doorOpens' && ['door 1', 'click on the door'].includes(what))
  || { doorCrosshair: 'crosshair', menuBlink: 'menu', themeDissolve: 'theme' }[name] === what;

const watch = () => document.addEventListener('readystatechange', () => {
  if (document.readyState !== 'interactive') return; // before the scripts of the page run
  const list = (q) => [...document.querySelectorAll(q)];
  const pictures = {
    door: list('.opening .frame svg'), claim1: list('#for-someone .frame'), claim2: list('#three-places .frame'),
    claim3: list('#translation-load .frame'), claim4: list('.guess'), claim5: list('.panels .frame'),
  };
  window.moved = new Set(); window.last = performance.now(); window.pictures = pictures;
  const quiet = new Set(['data-plays', 'data-aim', 'aria-current']);
  for (const [name, boxes] of Object.entries(pictures)) boxes.forEach((box, i) => new MutationObserver((changes) => {
    const real = changes.filter((c) => !quiet.has(c.attributeName));
    if (!real.length) return;
    last = performance.now();
    if (name === 'door' && real.every((c) => c.target.closest('g') || c.type === 'childList')) return moved.add('crosshair');
    moved.add(`${name} ${i + 1}`);
    if (name === 'claim5' && i === 0 && real.some((c) => c.target.closest?.('svg'))) moved.add('the door above the text parser');
  }).observe(box, { subtree: true, childList: true, attributes: true, characterData: true }));
  for (const link of list('.top nav a')) new MutationObserver(() => { if (link.classList.contains('blink')) moved.add('menu'); }).observe(link, { attributeFilter: ['class'] });
  const start = document.startViewTransition;
  document.startViewTransition = function (...args) { moved.add('theme'); return start.apply(this, args); };
});
const content = (page) => page.evaluate(() => ({ html: document.querySelector('main').innerHTML.replace(/ data-(plays|aim)=""/g, ''), text: document.querySelector('main').innerText }));

/** Goes down the whole page, uses everything, and tells what moved and whether all is as before */
const visit = async (origin, { width = 1280, height = 900, reducedMotion = 'no-preference' } = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
  await context.addInitScript(watch);
  const page = await context.newPage(), bad = [];
  page.on('pageerror', (e) => bad.push(e.message));
  await page.goto(origin);
  const scroller = width >= 720 && height >= 500 ? '.view' : 'html';
  const rest = async (quiet) => page.waitForFunction((ms) => performance.now() - last > ms, quiet, { timeout: 30000 });
  await page.evaluate((q) => { document.querySelector(q).scrollTop = 0; }, scroller);
  await page.waitForTimeout(900); // the door
  // the big door by mouse: the crosshair, then a click
  const room = page.locator('.opening .frame svg');
  await room.scrollIntoViewIfNeeded();
  await rest(600);
  const shut = () => page.evaluate(() => { const [first, second] = document.querySelector('.leaf').getAttribute('points').split(' ').map((p) => +p.split(',')[0]); return second > first; });
  await room.hover({ position: { x: 30, y: 30 } });
  const cursor = await room.evaluate((e) => getComputedStyle(e).cursor);
  await room.click({ position: { x: 30, y: 30 } });
  await page.waitForTimeout(600);
  if (await shut()) {
    await page.evaluate(() => moved.add('click on the door'));
    await room.hover({ position: { x: (await room.boundingBox()).width / 2, y: 80 } }); // pointing at it opens it
    await page.waitForTimeout(600);
    if (await shut()) bad.push('pointing at the closed door does not open it');
  }
  await page.mouse.move(2, 2);
  // down the page in steps of a third of the window
  for (let end = false; !end;) {
    await page.waitForTimeout(120);
    end = await page.evaluate((q) => { const e = document.querySelector(q), was = e.scrollTop; e.scrollTop += e.clientHeight / 3; return e.scrollTop === was || !!(document.querySelector('#related-work').getBoundingClientRect().top < 100); }, scroller);
  }
  await rest(1600); // the longest pause inside an animation is 1.2 seconds
  const seen = await content(page);
  const cursors = await page.evaluate(() => Object.fromEntries(Object.entries(pictures).map(([name, boxes]) => [name, boxes.map((b) => getComputedStyle(b).cursor)])));
  // the menu, then light and dark
  await page.locator('.nv[data-label=Lab]').click();
  await page.waitForTimeout(500);
  if (!page.url().endsWith('/#lab') || (await page.locator('#lab').boundingBox()).y > height) bad.push('the menu does not lead to the Lab');
  const before = await page.evaluate(() => getComputedStyle(document.body).color);
  await page.locator('.theme').click();
  await page.waitForTimeout(800);
  if (before === await page.evaluate(() => getComputedStyle(document.body).color)) bad.push('light and dark do not change');
  const moved = await page.evaluate(() => [...window.moved]);
  await context.close();
  return { moved, bad, cursor, cursors, ...seen };
};

try {
  // one build per case, one after the other
  const cases = [null, ...switches], origins = {}, servers = [];
  for (const off of cases) {
    const outDir = join(temp, off ?? 'on');
    await build({
      root: '.', outDir, logLevel: 'error',
      vite: { plugins: [{ name: 'switch', enforce: 'pre', transform: (code, id) => (id.endsWith('src/config/motion.ts') ? switches.reduce((c, name) => c.replace(new RegExp(`\\b${name}: (true|false)`), `${name}: ${name !== off}`), code) : undefined) }] },
    });
    const server = await preview({ root: '.', outDir, server: { port: 4410 + servers.length }, logLevel: 'error' });
    servers.push(server);
    origins[off ?? 'on'] = `http://localhost:${server.port}`;
  }

  const phone = { width: 390, height: 844 };
  const [still, stillPhone] = await Promise.all([visit(origins.on, { reducedMotion: 'reduce' }), visit(origins.on, { ...phone, reducedMotion: 'reduce' })]);
  check('reduced motion: nothing moves, the pointer stays normal, everything works', [
    ...[still, stillPhone].flatMap((s) => [...s.moved, ...s.bad, ...[s.cursor, ...Object.values(s.cursors).flat()].filter((c) => c !== 'auto').map((c) => `pointer ${c}`)])]);

  const judge = (off, got, rest = still) => {
    const want = off === 'all' ? [] : all.filter((what) => !off || !belongs(what, off));
    const why = [...got.bad];
    for (const what of want) if (!got.moved.includes(what)) why.push(`${what} does not move`);
    for (const what of got.moved) if (!want.includes(what)) why.push(`${what} moves`);
    if (got.html !== rest.html) why.push('the pictures at the end are not those with reduced motion');
    if (got.text !== rest.text) why.push('the text at the end is not the one with reduced motion');
    for (const [name, list] of Object.entries(got.cursors)) {
      const aim = name === 'door' && !['doorCrosshair', 'all'].includes(off), plays = !['all', name === 'door' ? 'doorOpens' : name].includes(off);
      const wanted = aim ? 'none' : plays ? 'pointer' : 'auto';
      if (list.some((c) => c !== wanted)) why.push(`pointer over ${name}: ${list}, not ${wanted}`);
    }
    return why;
  };
  const [large, small, ...others] = await Promise.all([visit(origins.on), visit(origins.on, phone), ...switches.map((off) => visit(origins[off]))]);
  check('at 1280 every picture moves when it comes into view, a click shuts the door, and all ends as it began', judge(null, large));
  check('at 390 too', judge(null, small, stillPhone));
  switches.forEach((off, i) => check(off === 'all' ? 'all: false, nothing moves and the page is complete' : `${off}: false, only that one stands still`, judge(off, others[i])));

  const away = [];
  for (const off of ['secondWindow', 'all']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(origins[off]);
    const links = page.locator('a[href^="/related-work/"], a[href^="/essays/"]'), n = await links.count();
    for (let i = 0; i < n; i++) {
      const href = await links.nth(i).getAttribute('href');
      await links.nth(i).click();
      await page.waitForURL(origins[off] + href, { timeout: 3000 }).catch(() => away.push(`${off}: false, ${href}: ${page.url()}`));
      await page.goto(origins[off]);
    }
    if (!n) away.push(`${off}: no links found`);
    await page.close();
  }
  check('secondWindow: false and all: false, every link to Related work and Essays opens the page', away);

  const pages = await browser.newContext({ javaScriptEnabled: false }), bare = await pages.newPage();
  const lost = [];
  for (const path of ['/', '/related-work/', '/essays/', '/imprint/']) {
    const read = async (origin) => { await bare.goto(origin + path); return bare.locator('main').innerHTML(); };
    if (await read(origins.on) !== await read(origins.all)) lost.push(path);
    if (path === '/' && await read(origins.on) !== still.html) lost.push(`${path}: with scripts off not the resting state`);
  }
  check('all: false and scripts off: every page holds the same text and pictures', lost);
  check('src/config/motion.ts has every switch on', [...file.matchAll(/^ {2}(\w+): false/gm)].map(([, name]) => name));
  await Promise.all(servers.map((server) => server.stop()));
} finally {
  await browser.close();
  rmSync(temp, { recursive: true });
}
console.log(fails.length ? `\n${fails.length} failed` : '\nAll checks passed');
process.exit(fails.length ? 1 : 0);
