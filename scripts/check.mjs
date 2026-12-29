// Checks the built site in dist/ in a real browser. Needs Google Chrome. Run: npm run build && npm run check
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { preview } from 'astro';
import { chromium } from 'playwright-core';

const PAGES = ['/', '/related-work/', '/essays/', '/imprint/'];
const LOST = '/404.html'; // the page of wrong addresses: looked at with the others where it fits
const LOOKED = [...PAGES, LOST];
const fileOf = (path) => `dist${path.endsWith('/') ? `${path}index.html` : path}`;
const fails = [];
const check = (name, bad) => {
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}`);
  for (const line of bad.slice(0, 20)) console.log(`       ${line}`);
  if (bad.length) fails.push(name);
};

const server = await preview({ root: '.', server: { port: 4399 }, logLevel: 'error' });
const origin = `http://localhost:${server.port}`;
const browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] }); // the window's scrollbar takes room

const html = Object.fromEntries(LOOKED.map((p) => [p, readFileSync(fileOf(p), 'utf8')]));
const outputs = readdirSync('dist', { recursive: true }).filter((f) => /\.(html|css|js)$/.test(f));
check('no review marks or working labels in the output', outputs.flatMap((f) =>
  (readFileSync(`dist/${f}`, 'utf8').match(/[✓☑◇○]|\[proposal\]|research-base|page-copy|build-handoff/gi) ?? []).map((m) => `${f}: ${m}`)));

// colours: only the two of the site and the tones between
const old = readdirSync('dist', { recursive: true }).filter((f) => /\.(html|css|js|svg)$/.test(f)).flatMap((f) =>
  [...new Set(readFileSync(`dist/${f}`, 'utf8').match(/(?:#|%23)(?:fff|111|ffffff|111111|0f1f1a|dfeedd)(?![0-9a-f])/gi) ?? [])].map((c) => `${f}: ${c}`));
const pixels = await browser.newPage();
await pixels.goto(origin);
for (const file of ['share-1200x630.png', 'favicon-32.png', 'apple-touch-icon.png']) {
  const { size, colours } = await pixels.evaluate(async (src) => {
    const image = new Image(); image.src = src; await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext('2d');
    pen.drawImage(image, 0, 0);
    return { size: `${image.width}x${image.height}`, colours: [...new Set(new Uint32Array(pen.getImageData(0, 0, image.width, image.height).data.buffer))].map((c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255].join()).sort() };
  }, `/${file}`);
  // the share picture has soft letter edges and the grey-green dots of the pattern on purpose: its size, no #111, no #fff
  if (file.startsWith('share')) {
    const bad = colours.filter((c) => c === '17,17,17' || c === '255,255,255');
    if (size !== '1200x630' || bad.length) old.push(`${file}: ${size} ${bad}`);
  } else if (`${colours}` !== '18,32,27,240,245,239') old.push(`${file}: ${colours.slice(0, 5)}`);
}
await pixels.close();
check('none of the old colours in pages, styles and pictures', old);

/** Runs in the page: texts with less contrast than 4.5 to 1, quiet ones than 8 to 1 */
const faint = () => {
  const rgb = (c) => c.match(/[\d.]+/g).map(Number);
  const lum = (c) => rgb(c).slice(0, 3).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = 'var(--ni-quiet)';
  const quiet = getComputedStyle(probe).color;
  probe.remove();
  const bad = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (!walk.currentNode.data.trim() || el.closest('script,style')) continue;
    let back = el;
    while (back && rgb(getComputedStyle(back).backgroundColor)[3] === 0) back = back.parentElement;
    const [a, b] = [lum(getComputedStyle(el).color), lum(getComputedStyle(back ?? document.body).backgroundColor)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    if (ratio < (getComputedStyle(el).color === quiet ? 8 : 4.5)) bad.add(`${ratio.toFixed(2)} "${walk.currentNode.data.trim().slice(0, 40)}"`);
  }
  return [...bad];
};
// what you read stands in ink, what stands beside it is quiet: at least one example for each row of the rule
const TONES = {
  '/': { ink: ['.part .body', '.idea > :last-child', '.series .small', '.px:not(.foot .px)', '.tag', '.legend .tag', '.dp .l'],
    quiet: ['.claim header p', '.legend > span:not(.px)', '.steps .quiet', '.builds', '.idea > :first-child span', '.series .note', '.by', '.opening .quiet'] },
  '/related-work/': { ink: ['.page > header .body', '.entry > :nth-child(3)', '.back', '.tag'], quiet: ['.tags > span', '.who', '.groups h2 span', '.jump span:first-child'] },
  '/essays/': { ink: ['.page > header .body', '.group > div > .small', '.essay .small', '.px:not(.foot .px)'], quiet: ['.group .note', '.essay .note', '.essay > :first-child'] },
  '/imprint/': { ink: ['.page > header .body', '.back'], quiet: ['.by'] },
  [LOST]: { ink: ['.page > header .body'], quiet: ['.by'] },
};
/** Runs in the page */
const offTone = (tones) => Object.entries(tones).flatMap(([tone, selectors]) => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(--ni-${tone})`;
  const want = getComputedStyle(probe).color;
  probe.remove();
  return selectors.flatMap((q) => {
    const all = [...document.querySelectorAll(q)];
    return !all.length ? [`${q}: not found`] : all.some((e) => getComputedStyle(e).color !== want) ? [`${q}: not ${tone}`] : [];
  });
});

const tones = [], requests = [], structure = [], links = [], reflow = [], contrast = [], targets = [], focus = [], alts = [], tabs = [];
const ids = {};

await Promise.all(LOOKED.map(async (path) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('request', (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) requests.push(`${path}: ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400) requests.push(`${path}: ${r.status()} ${r.url()}`); });
  page.on('pageerror', (e) => requests.push(`${path}: ${e.message}`));
  await page.goto(origin + path, { waitUntil: 'networkidle' });

  const facts = await page.evaluate(() => ({
    ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
    levels: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => +h.tagName[1]),
    noId: [...document.querySelectorAll('section, article, .essay')].filter((e) => !e.id).length,
    hrefs: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')),
    tabs: [...document.querySelectorAll('a')].filter((a) => {
      const out = /^https?:$/.test(a.protocol) && a.origin !== location.origin;
      const says = a.textContent.endsWith(' (opens in a new tab)');
      return out ? !(a.target === '_blank' && a.rel === 'noopener noreferrer' && says) : a.hasAttribute('target') || a.hasAttribute('rel') || says;
    }).map((a) => a.getAttribute('href')),
    noAlt: [...document.images].filter((i) => !i.hasAttribute('alt') || !i.complete || !i.naturalWidth).map((i) => i.src),
    noName: [...document.querySelectorAll('svg')].filter((s) => s.getAttribute('aria-hidden') !== 'true' && !(s.getAttribute('role') === 'img' && s.getAttribute('aria-label'))).length,
    title: document.title, description: document.querySelector('meta[name=description]')?.getAttribute('content'),
  }));
  ids[path] = facts.ids;
  links.push(...facts.hrefs.map((href) => [path, href]));
  tabs.push(...facts.tabs.map((href) => `${path}: ${href}`));
  alts.push(...facts.noAlt.map((src) => `${path}: ${src}`));
  if (facts.noName) alts.push(`${path}: ${facts.noName} drawings in the page without a text alternative or a mark`);
  if (facts.levels.filter((l) => l === 1).length !== 1 || facts.levels[0] !== 1) structure.push(`${path}: not exactly one h1, first`);
  facts.levels.forEach((l, i) => { if (i && l > facts.levels[i - 1] + 1) structure.push(`${path}: h${facts.levels[i - 1]} is followed by h${l}`); });
  if (new Set(facts.ids).size !== facts.ids.length) structure.push(`${path}: an id is used twice`);
  if (facts.noId) structure.push(`${path}: ${facts.noId} parts or entries without an id`);
  if (!facts.title || !facts.description) structure.push(`${path}: title or description missing`);

  // the version by device setting, then by the switch against the device setting
  for (const [colorScheme, theme] of [['light'], ['dark'], ['light', 'dark'], ['dark', 'light']]) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate((t) => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }, theme);
    await page.waitForTimeout(200); // the buttons fade for 150ms
    contrast.push(...(await page.evaluate(faint)).map((t) => `${path} device ${colorScheme}, switch ${theme}: ${t}`));
    tones.push(...(await page.evaluate(offTone, TONES[path])).map((t) => `${path} device ${colorScheme}, switch ${theme}: ${t}`));
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await page.evaluate(() => { delete document.documentElement.dataset.theme; });

  // keyboard: every link and the switch can be reached and shows a 2px ring
  await page.evaluate(() => { document.querySelector('.view').scrollTop = 0; });
  for (let i = 0; i < facts.hrefs.length + 1; i++) {
    await page.keyboard.press('Tab');
    const seen = await page.evaluate(() => {
      const a = document.activeElement, s = getComputedStyle(a, a.matches('.entry h3 a, .series h3 a, .essay h3 a, .first h3 a, .start h2 a') ? '::after' : null), r = a.getBoundingClientRect();
      const view = document.querySelector('.view').getBoundingClientRect();
      return { index: [...document.querySelectorAll('a, button')].indexOf(a), ring: `${s.outlineStyle} ${s.outlineWidth}`, hidden: !a.closest('.top') && (r.bottom <= view.top || r.top >= view.bottom), text: a.textContent.trim() };
    });
    if (seen.index !== i || seen.ring !== 'solid 2px' || seen.hidden) focus.push(`${path}: ${JSON.stringify(seen)}, expected number ${i}`);
  }

  for (const width of [1920, 1280, 1040, 768, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const seen = await page.evaluate(() => {
      const view = document.querySelector('.view'), edge = view.getBoundingClientRect().left + view.clientLeft + view.clientWidth;
      return {
      wide: document.documentElement.scrollWidth, inside: view.scrollWidth - view.clientWidth,
      out: [...document.querySelectorAll('.view *, .top *')].filter((e) => !e.closest('svg, .name, .sr') && e.getBoundingClientRect().right > (e.closest('.top') ? document.querySelector('.top').getBoundingClientRect().right - 3 : edge) + 0.5).map((e) => `${e.tagName}.${e.className}`),
      small: [...document.querySelectorAll('a, button')].filter((a) => !a.closest('.facts') && a.getClientRects().length).map((a) => [a.textContent.trim(), a.getBoundingClientRect()]).filter(([, r]) => r.width < 24 || r.height < 24).map(([t, r]) => `${t} ${r.width.toFixed()}x${r.height.toFixed(1)}`),
      };
    });
    if (seen.wide > width || seen.inside > 0 || seen.out.length) reflow.push(`${path} at ${width}: page is ${seen.wide} wide, content ${seen.inside} too wide ${seen.out.slice(0, 5)}`);
    targets.push(...seen.small.map((t) => `${path} at ${width}: ${t}`));
  }
  await page.close();
}));

check('no request to another server, no failed file, no script error', requests);
check('one h1 per page, heading levels, ids, titles', structure);
check('every picture loads and has a text alternative or is marked decorative', alts);
check('internal links and anchors resolve', links.filter(([, href]) => !/^(https?:|mailto:)/.test(href)).flatMap(([from, href]) => {
  const url = new URL(href, origin + from), anchor = decodeURIComponent(url.hash.slice(1));
  return !existsSync(fileOf(url.pathname)) || (anchor && !ids[url.pathname]?.includes(anchor)) ? [`${from}: ${href}`] : [];
}));
check('outside links, and only those, open in a new tab and say so', tabs);
// the site's own host: the one address allowed there is Probe 1, which is another site under it
const PROBE = 'https://native-interactions.github.io/probe1-steering/';
check('the only link to native-interactions.github.io is Probe 1', links.filter(([, href]) => /^(https?:)?\/\/native-interactions\.github\.io/i.test(href) && href !== PROBE).map(([from, href]) => `${from}: ${href}`));
check('two links to the portfolio per page, in the header and on the name in the last line', LOOKED.flatMap((p) => {
  const all = html[p].match(/portfolio\.kalkuhl\.net/g)?.length ?? 0;
  return all === 2 && /<a class="by" href="https:\/\/portfolio\.kalkuhl\.net"[^>]*>by Felix Kalkuhl</.test(html[p]) && /class="wrap end"[^>]*><span>© 2026 <a href="https:\/\/portfolio\.kalkuhl\.net"[^>]*>Felix Kalkuhl</.test(html[p]) ? [] : [`${p}: ${all}`];
}));
check('contrast is at least 4.5 to 1, quiet text 8 to 1, light and dark', contrast);
check('text to read is in ink, text beside it is quiet, light and dark', tones);
check('keyboard reaches every link and the switch in order, with a visible ring', focus);
check('no sideways scrolling at 1920, 1280, 1040, 768, 390, 360 and 320', reflow);
check('tap targets are at least 24 by 24', targets);

// header: after a click, a tap or Enter exactly one label is marked, and stays marked when the scroll ends
const marks = [];
await Promise.all([['mouse', 1280, 900], ['mouse', 1280, 1700], ['keys', 1280, 900], ['touch', 390, 844], ['touch', 390, 1400]].map(async ([how, width, height]) => {
  const touch = how === 'touch';
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  await page.goto(origin, { waitUntil: 'networkidle' });
  const look = () => page.evaluate(() => [...document.querySelectorAll('.top a:not(.by), .top button')].filter((e) => !e.hidden).map((e) => {
    const s = getComputedStyle(e), body = getComputedStyle(document.body);
    return { name: e.dataset.label, now: e.hasAttribute('aria-current'), field: s.backgroundColor === body.color && s.color === body.backgroundColor, line: s.textDecorationLine !== 'none', ring: s.outlineStyle !== 'none' };
  }));
  const see = async (when, want, { blinks = false, under } = {}) => {
    for (const e of await look()) {
      const on = e.name === want;
      if (e.now !== on || (!(blinks && on) && e.field !== on) || e.line !== (!!under && e.name === under) || e.ring) marks.push(`${how} ${width}x${height}, ${when}: ${JSON.stringify(e)}`);
    }
  };
  for (const name of ['Lab', 'Theory', 'Essays', 'Related work', 'Essays', 'Lab', 'Essays']) {
    const link = page.locator(`.nv[data-label="${name}"]`);
    if (how === 'mouse') await link.click();
    else if (touch) await link.tap();
    else {
      await page.keyboard.press('Shift'); // the last input is a key, so focus shows its ring
      await link.focus();
      if (!(await look()).find((e) => e.name === name).ring) marks.push(`keys: no ring on ${name}`);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.activeElement === document.body); // after the blink the jump moves the focus on to the part, so the ring goes
    }
    await see(`${name}, at once`, name, { blinks: true });
    await page.waitForTimeout(500);
    await see(`${name}, later`, name);
  }
  // pointer over a label that is not the current one: ink colour, a 3px line
  if (how === 'mouse') {
    await page.locator('.nv[data-label=Theory]').hover();
    await see('pointer over Theory', 'Essays', { under: 'Theory' });
    const [text, ink, line] = await page.evaluate(() => [...['.nv[data-label=Theory]', 'body'].map((q) => getComputedStyle(document.querySelector(q)).color), getComputedStyle(document.querySelector('.nv[data-label=Theory]')).textDecorationThickness]);
    if (text !== ink || line !== '3px') marks.push(`pointer over Theory: ${text}, not ink, or line ${line}`);
    // scrolling on hands the mark back to the place on the page
    await page.mouse.wheel(0, -20000);
    await page.waitForTimeout(300);
    await see('scrolled to the top', height > 1000 ? 'Theory' : null, { under: height > 1000 ? null : 'Theory' }); // a tall window already shows Theory
  }
  await context.close();
}));
check('the header marks one label at a time, by mouse, keys and touch', marks);
const loose = await (async () => {
  const page = await browser.newPage();
  await page.goto(origin);
  const found = await page.evaluate(() => {
    const walk = (rules, media) => [...rules].flatMap((r) => [
      ...(r.selectorText?.includes(':hover') && !/hover: ?hover.*pointer: ?fine/.test(media) ? [r.selectorText] : []),
      ...(r.cssRules ? walk(r.cssRules, `${media} ${r.conditionText ?? ''}`) : []),
    ]);
    return [...document.styleSheets].flatMap((s) => walk(s.cssRules, ''));
  });
  await page.close();
  return found;
})();
check('pointer rules apply only to a real pointer', loose);

// the switch: a first visit follows the device; a choice holds after a reload, on every page and from the first frame
const theme = [];
await Promise.all(['light', 'dark'].flatMap((device) => LOOKED.map(async (path) => {
  const chosen = device === 'dark' ? 'light' : 'dark';
  const paper = { light: 'rgb(240, 245, 239)', dark: 'rgb(18, 32, 27)' };
  const context = await browser.newContext({ colorScheme: device });
  await context.addInitScript(() => {
    window.seen = [];
    const look = () => { if (document.body) seen.push(getComputedStyle(document.body).backgroundColor); if (seen.length < 10) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  const page = await context.newPage();
  const see = async (when, version, keys = 'ni-theme') => {
    await page.waitForFunction(() => seen.length >= 10);
    const got = await page.evaluate(() => {
      const button = document.querySelector('.theme');
      const shown = [...button.querySelectorAll('svg')].filter((svg) => svg.getClientRects().length).map((svg) => svg.dataset.icon).join();
      return { now: getComputedStyle(document.body).backgroundColor, frames: [...new Set(seen)].join(), drawing: shown, words: button.textContent.trim(), tip: button.title, name: button.ariaLabel, hidden: button.hidden, cookies: document.cookie, keys: Object.keys(localStorage).join() };
    });
    const other = version === 'dark' ? 'light' : 'dark';
    const want = { now: paper[version], frames: when.startsWith('switched') ? got.frames : paper[version], drawing: other === 'dark' ? 'moon' : 'sun', words: '', tip: other === 'dark' ? 'Dark' : 'Light', name: `Switch to the ${other} version`, hidden: false, cookies: '', keys };
    if (JSON.stringify(got) !== JSON.stringify(want)) theme.push(`device ${device}, ${path} ${when}: ${JSON.stringify(got)}`);
  };
  await page.goto(origin + path);
  await see('first visit', device, '');
  const press = async (version) => { await page.locator('.theme').click(); await page.waitForFunction((v) => document.documentElement.dataset.theme === v, version); await page.waitForTimeout(600); }; // the raster takes half a second
  await press(chosen);
  await see('switched', chosen);
  await page.reload();
  await see('reloaded', chosen);
  for (const next of LOOKED) { await page.goto(origin + next); await see(`then ${next}`, chosen); }
  await press(device);
  await see('switched back', device);
  await context.close();
})));
check('switch between light and dark: all pages, reload, page change, no flash', theme);

// counts, read without scripts so this also proves the pages stand without them
const context = await browser.newContext({ javaScriptEnabled: false });
const plain = async (path, selector) => { const p = await context.newPage(); await p.goto(origin + path); const t = await p.locator(selector).allTextContents(); await p.close(); return t; };
const related = JSON.parse(readFileSync('src/data/related-work.json', 'utf8')), essays = JSON.parse(readFileSync('src/data/essays.json', 'utf8'));
const want = [(await plain('/', '.claim')).length, related.flatMap((g) => g.entries).length, essays.series.flatMap((s) => s.essays).length + 1, (await plain('/', '.probe')).length];
const strip = (await plain('/', '.dp b')).map(Number);
const shown = [strip[0], (await plain('/related-work/', '.entry')).length, (await plain('/essays/', '.essay, .start')).length, strip[3]];
console.log(`     strip ${strip}, data ${want}, on the pages ${shown}`);
check('counts on the strip match the data and the pages', `${strip}` === `${want}` && `${shown}` === `${want}` ? [] : ['see the line above']);
check('text is all there with scripts off', (await Promise.all(PAGES.map(async (p) => {
  const [text] = await plain(p, 'main'); return html[p].includes('<main') && text.length > 500 ? [] : [p];
}))).flat());

check('no switch with scripts off', (await Promise.all(LOOKED.map(async (p) => {
  const page = await context.newPage(); await page.goto(origin + p); const shown = await page.locator('button').isVisible(); await page.close(); return shown ? [p] : [];
}))).flat());

const front = await context.newPage();
await front.goto(origin);
check('Probe 1: window and button lead to it, no frame, claim links lead to claims 2 and 4', await front.evaluate((probe) => {
  const got = [
    ...[...document.querySelectorAll('.probe .win, .probe .btn')].map((a) => a.href),
    ...[...document.querySelectorAll('.tries a')].map((a) => document.querySelector(a.hash)?.querySelector('.num').textContent),
    document.querySelectorAll('iframe').length,
  ];
  return `${got}` === `${[probe, probe, 2, 4, 0]}` ? [] : [`${got}`];
}, PROBE));
const sizes = [], edges = [];
for (const width of [1512, 1280, 1100, 960, 820, 390]) {
  await front.setViewportSize({ width, height: 900 });
  const [frame, win, series, text, img] = await front.evaluate(() => ['.first .frame', '.win', '.library > :last-child', '.probe .about', '.win img']
    .map((q) => document.querySelector(q).getBoundingClientRect().toJSON()));
  console.log(`     ${width} wide: Essays picture ${frame.width} at ${frame.left}, window ${win.width} at ${win.left}, series list at ${series.left}, Lab text at ${text.left}, thumbnail ${img.width}x${img.height}`);
  if (win.width !== frame.width || win.left !== frame.left) sizes.push(`${width}: window ${win.width} at ${win.left}, picture ${frame.width} at ${frame.left}`);
  // 6px are the window's two lines
  if (img.width !== win.width - 6 || Math.abs(img.height - img.width * 9 / 16) > 0.5) sizes.push(`${width}: thumbnail ${img.width}x${img.height}`);
  if (series.left !== text.left) edges.push(`${width}: ${series.left} and ${text.left}`);
}
check('the Lab window is as wide as the Essays picture and starts with it; thumbnail fills it at 16 to 9', sizes);
check('the Lab text starts where the series list in Essays starts', edges);
check('the three rows under Related work lead where the same name under "Builds on" leads', await front.evaluate(() => {
  const own = [...document.querySelectorAll('.idea')].map((a) => [a.querySelector('strong').textContent, a.getAttribute('href')]);
  const same = ([name, href]) => { const twins = [...document.querySelectorAll('.builds a')].filter((a) => a.textContent === name); return twins.length > 0 && twins.every((a) => a.getAttribute('href') === href); };
  return own.length === 3 ? own.filter((o) => !same(o)).map(String) : [`${own.length} rows`];
}));
// arriving from the front page: the entry is clear of the header and carries the line, alone
const arrive = [];
await Promise.all([1280, 390, 320].flatMap((width) => [0, 1, 2].map(async (i) => {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(origin);
  await page.goto(new URL(await page.locator('.idea').nth(i).getAttribute('href'), origin).href); // a click opens the second window at 1280
  await page.waitForURL('**/related-work/#*');
  await page.waitForLoadState('networkidle');
  const got = await page.evaluate(() => {
    const entry = document.querySelector('.entry:target'), r = entry.getBoundingClientRect();
    const lines = [...document.querySelectorAll('.entry')].filter((e) => getComputedStyle(e, '::before').borderLeftWidth === '3px' && getComputedStyle(e, '::before').content !== 'none');
    return { hash: location.hash === `#${entry.id}`, air: r.top - document.querySelector('.top').getBoundingClientRect().bottom, below: r.bottom <= Math.min(innerHeight, document.querySelector('.view').getBoundingClientRect().bottom), line: lines.length === 1 && lines[0] === entry };
  });
  if (!got.hash || got.air < 8 || got.air > 60 || !got.below || !got.line) arrive.push(`${width}, row ${i + 1}: ${JSON.stringify(got)}`);
  await page.close();
})));
check('arriving at an entry: clear of the header and marked with the line', arrive);
const titles = await context.newPage();
await titles.goto(`${origin}/related-work/`);
const linked = await titles.evaluate(() => [...document.querySelectorAll('.entry')].map((e) => ({ id: e.id, title: e.querySelector('h3 a')?.getAttribute('href'), author: e.querySelector('.who a')?.getAttribute('href') })));
const sources = Object.fromEntries(related.flatMap((g) => g.entries).map((e) => [e.id, e.sources.map((s) => s.url)]));
console.log(`     ${linked.filter((e) => e.title).length} linked titles, plain: ${linked.filter((e) => !e.title).map((e) => e.id)}`);
check('titles on Related work lead where the first author link leads; no source, no link', linked.filter((e) => e.title !== e.author || (sources[e.id].length ? !sources[e.id].includes(e.title) : e.title)).map((e) => JSON.stringify(e)));

// rows on Related work: real clicks all over each row, with the new tab held back and its address noted
const rows = [];
await Promise.all([1280, 390].map(async (width) => {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${origin}/related-work/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => addEventListener('click', (e) => { e.preventDefault(); window.went = e.target.closest('a')?.href ?? null; }));
  for (const { id, title } of linked) {
    const spots = await page.evaluate((id) => {
      const row = document.getElementById(id), box = (e) => e.getBoundingClientRect();
      row.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = box(row), mid = (e) => [box(e).left + 5, box(e).top + box(e).height / 2];
      return [
        ...[['tag', row.querySelector('.tag')], ['title', row.querySelector('h3')], ['sentence', row.querySelector('.small')]].map(([name, e]) => [name, ...mid(e)]),
        ['right edge', r.right - 3, r.top + r.height / 2], ['bottom edge', r.left + 3, r.bottom - 3],
        ...[...row.querySelectorAll('.who a')].map((a) => [`author ${a.textContent}`, ...mid(a), a.href]),
      ];
    }, id);
    for (const [spot, x, y, own] of spots) {
      await page.mouse.click(x, y);
      const got = await page.evaluate(() => {
        const lines = (q) => [...document.querySelectorAll(q)].filter((a) => a.matches(':hover'));
        const t = lines('.entry h3 a')[0], w = lines('.who a')[0];
        return { went: window.went, underlined: !!t && getComputedStyle(t).textDecorationLine === 'underline', author: w ? getComputedStyle(w).textDecorationThickness : null };
      });
      const want = { went: own ?? (title ? new URL(title).href : null), underlined: !own && !!title, author: own ? '3px' : null };
      if (JSON.stringify(got) !== JSON.stringify(want)) rows.push(`${width}, ${id}, ${spot}: ${JSON.stringify(got)}`);
    }
  }
  await page.close();
}));
check('a click anywhere in a row opens its source, an author link its own', rows);
check('no link inside a link', PAGES.filter((p) => /<a\b(?:(?!<\/a>)[\s\S])*<a\b/.test(html[p])));
check('in a row the title comes before the names', await titles.evaluate(() => [...document.querySelectorAll('.entry')].filter((e) => e.querySelector('h3 a') && e.querySelector('a') !== e.querySelector('h3 a')).map((e) => e.id)));

// Wrong addresses, one and three levels deep, as GitHub Pages serves them: status 404, styles, fonts, links
const lost = [];
check('no page links to the page of wrong addresses', links.filter(([, href]) => href.includes('404')).map(String));
// (astro preview answers a path without slash or ending with its own notice; GitHub Pages does not)
await Promise.all(['/no-such-page/', '/no/such/page.html'].map(async (path) => {
  const page = await browser.newPage();
  page.on('response', (r) => { if (r.status() >= 400 && r.url() !== origin + path) lost.push(`${path}: ${r.status()} ${r.url()}`); });
  const answer = await page.goto(origin + path, { waitUntil: 'networkidle' });
  const got = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      h1: document.querySelector('h1')?.textContent,
      button: document.querySelector('main .more')?.getAttribute('href'),
      robots: document.querySelector('meta[name=robots]')?.content,
      canonical: document.querySelectorAll('link[rel=canonical], meta[property="og:url"]').length,
      pictures: document.querySelectorAll('main img, main svg').length,
      styled: getComputedStyle(document.body).backgroundColor,
      fonts: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')))].sort().join(),
    };
  });
  const want = { h1: 'Page not found', button: '/', robots: 'noindex', canonical: 0, pictures: 0, styled: 'rgb(240, 245, 239)', fonts: 'DM Sans,Pixelify Sans' };
  if (answer.status() !== 404 || JSON.stringify(got) !== JSON.stringify(want)) lost.push(`${path}: ${answer.status()} ${JSON.stringify(got)}`);
  await page.locator('main .more').click();
  await page.waitForURL(`${origin}/`, { timeout: 3000 }).catch(() => lost.push(`${path}: the button leads to ${page.url()}`));
  await page.close();
}));
check('a wrong address, one and three levels deep, shows the 404 page with styles and fonts', lost);

// on a tall screen the short page still ends with the footer
const strip404 = [];
for (const [width, height] of [[1440, 1100], [1920, 1200]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(origin + LOST, { waitUntil: 'networkidle' });
  const below = await page.evaluate(() => { const view = document.querySelector('.view'); return view.getBoundingClientRect().bottom - parseFloat(getComputedStyle(view).borderBottomWidth) - document.querySelector('.foot').getBoundingClientRect().bottom; });
  if (Math.abs(below) > 0.5) strip404.push(`${width}x${height}: ${below}px below the footer`);
  await page.close();
}
check('on the 404 page on a tall screen nothing but the window line stands below the footer', strip404);

// The window
const frames = [], place = [], keys = [];
await Promise.all(PAGES.map(async (path) => {
  const page = await browser.newPage();
  for (const [width, height] of [[1920, 1080], [1400, 900], [1280, 800], [720, 500], [719, 900], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin + path);
    const inside = width >= 720 && height >= 500;
    const got = await page.evaluate(() => {
      const box = document.querySelector('.window').getBoundingClientRect(), view = document.querySelector('.view'), head = document.querySelector('.top');
      view.scrollTop = 300; scrollTo(0, 300);
      return { left: box.left, right: innerWidth - box.right, width: box.width, view: view.scrollTop, page: scrollY, head: head.getBoundingClientRect().top, y: box.top, pattern: getComputedStyle(document.body, '::before').position };
    });
    const at = `${path} at ${width}x${height}: ${JSON.stringify(got)}`;
    if (got.width > 1280 || (width === 1920 && (got.width !== 1280 || got.left !== got.right))) frames.push(at);
    if (inside ? got.view !== 300 || got.page !== 0 || got.head !== 28 : got.view !== 0 || got.page !== 300 || got.head !== 0) frames.push(at);
    if (got.pattern !== 'fixed') frames.push(at);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ media: 'print' });
  const print = await page.evaluate(() => { const view = document.querySelector('.view'); return { cut: view.scrollHeight - view.clientHeight, all: document.documentElement.scrollHeight >= view.scrollHeight, head: getComputedStyle(document.querySelector('.top')).display, line: getComputedStyle(view).borderTopWidth + getComputedStyle(view).borderLeftWidth }; });
  if (print.cut > 1 || !print.all || print.head !== 'none' || print.line !== '0px0px') frames.push(`${path} printed: ${JSON.stringify(print)}`);
  await page.close();
}));
check('the window: at most 1280 wide, centred at 1920, scrolls inside; at 844 by 390 and on a phone the page scrolls; printed whole', frames);

await Promise.all([true, false].flatMap((javaScriptEnabled) => [[1280, 800], [390, 844], [844, 390]].map(async ([width, height]) => {
  const own = await browser.newContext({ javaScriptEnabled, viewport: { width, height }, reducedMotion: 'reduce' });
  const page = await own.newPage();
  for (const target of ['/#theory', '/#games', '/#essays', '/related-work/#direct-manipulation', '/related-work/#measures', '/essays/#ludic-logics', '/imprint/#your-data']) {
    await page.goto(origin + target);
    await page.waitForTimeout(150);
    const id = target.split('#')[1], [view, head, box] = await Promise.all(['.view', '.top', `[id="${id}"]`].map((q) => page.locator(q).boundingBox()));
    const end = await page.locator('.foot').boundingBox(); // at the very end of a page a part cannot reach the top
    const air = box.y - (head.y + head.height), last = end.y + end.height <= Math.max(height, view.y + view.height) + 20;
    if (air < -4 || (air > 60 && !last) || box.y > height - 60) place.push(`${target} at ${width}x${height}, scripts ${javaScriptEnabled}: ${air.toFixed()} below the header`);
  }
  await page.goto(`${origin}/#lab`);
  await page.locator('.end > a').click();
  await page.waitForTimeout(150);
  const first = (await page.locator('.opening').boundingBox()).y - (await page.locator('.top').boundingBox()).height;
  if (first < 0 || first > 40) place.push(`Back to the top at ${width}x${height}, scripts ${javaScriptEnabled}: ${first}`);
  await own.close();
})));
check('anchors and "Back to the top" land inside the window, with and without scripts', place);

await Promise.all(PAGES.map(async (path) => {
  const own = await browser.newContext({ viewport: { width: 1280, height: 520 } });
  const page = await own.newPage();
  const y = () => page.evaluate(() => Math.round(document.querySelector('.view').scrollTop));
  await page.goto(origin + path);
  const end = await page.evaluate(() => { const view = document.querySelector('.view'); return view.scrollHeight - view.clientHeight; });
  let was = 0;
  for (const [key, good] of [['ArrowDown', (now) => now > was], ['ArrowUp', (now) => now < was], ['Space', (now) => now > was + 50], ['Shift+Space', (now) => now < was], ['PageDown', (now) => now > was + 50], ['PageUp', (now) => now < was], ['End', (now) => Math.abs(now - end) < 2], ['Home', (now) => now === 0]]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(80);
    const now = await y();
    if (!good(now)) keys.push(`${path} ${key}: from ${was} to ${now}, the end is ${end}`);
    was = now;
  }
  await page.mouse.move(8, 300);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(150);
  if (await y() !== 120) keys.push(`${path} wheel over the pattern: ${await y()}`);
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForTimeout(200);
  if (await y() !== 120) keys.push(`${path} reloaded: ${await y()}, not 120`);
  await page.locator('.foot a[href="/imprint/"]').click();
  await page.waitForURL('**/imprint/');
  if (path !== '/imprint/') {
    await page.goBack();
    await page.waitForTimeout(300);
    if (await y() < 120) keys.push(`${path} back: ${await y()}, not the place before the click`);
  }
  await own.close();
}));
// an anchor in the address must not win over the place someone was at
await (async () => {
  const own = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }), page = await own.newPage();
  const y = () => page.evaluate(() => Math.round(document.querySelector('.view').scrollTop));
  const go = async (act) => { await act(); await page.waitForTimeout(600); return y(); };
  await page.goto(origin);
  const start = await go(() => page.evaluate(() => { document.querySelector('.view').scrollTop = 700; }));
  await go(() => page.locator('.nv[data-label=Lab]').click());
  const near = await go(() => page.evaluate(() => { document.querySelector('.view').scrollTop -= 900; }));
  for (const [what, act, want] of [['reload at #lab', () => page.reload(), near], ['back', () => page.goBack(), start], ['forward', () => page.goForward(), near]]) {
    const now = await go(act);
    if (now !== want) keys.push(`${what}: ${now}, not ${want}`);
  }
  await own.close();
})();
check('keys and wheel scroll right after loading; reload, back and forward keep the place', keys);

// The second window: Related work and Essays beside the front page
const opens = [], leads = [], stays = [], moving = [], closing = [], inside = [];
const FRONT = 'a[href^="/related-work/"], a[href^="/essays/"]';
/** A front page to try it on. `state` tells what can be seen of both windows */
const withFront = async (act, options) => {
  const own = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...options });
  const page = await own.newPage();
  page.on('pageerror', (e) => opens.push(`script error: ${e.message}`));
  await page.goto(origin, { waitUntil: 'networkidle' });
  const state = () => page.evaluate(() => {
    const box = document.querySelector('.second'), content = box?.querySelector('.page'), active = document.activeElement;
    const front = { path: location.pathname + location.hash, main: document.querySelector('.view').scrollTop, stripes: getComputedStyle(document.querySelector('.top')).backgroundImage !== 'none', open: !!box && !box.hidden };
    if (!front.open) return front;
    const r = box.getBoundingClientRect(), ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const lines = [...content.querySelectorAll('[data-id]')].filter((e) => { const s = getComputedStyle(e, '::before'); return s.content !== 'none' && s.borderLeftWidth === '3px'; });
    return {
      ...front, x: r.left, y: r.top, width: r.width, height: r.height, text: content.textContent, wide: content.scrollWidth - content.clientWidth, scroll: content.scrollTop,
      name: document.getElementById(box.getAttribute('aria-labelledby')).textContent, role: box.getAttribute('role'), modal: box.hasAttribute('aria-modal'),
      lines: lines.map((e) => `${e.dataset.id} ${Math.round(e.getBoundingClientRect().top - content.getBoundingClientRect().top)}`).join(),
      focus: active === content ? 'content' : box.contains(active) ? active.dataset.id ?? active.className : 'outside', twice: ids.filter((id, i) => ids.indexOf(id) !== i),
    };
  });
  await act(page, state, own);
  await own.close();
};
// the essays of each claim, read from the data: claim 5 has the adventure games series
const data = JSON.parse(readFileSync('src/data/essays.json', 'utf8'));
const essaysOfClaim = (n) => data.series.flatMap((s) => s.essays.filter((e) => (n === 5 ? s.id === 'adventure-games' : e.claims?.includes(n)))).map((e) => e.url.split('/').pop());
const wanted = {};
for (const [path, name] of [['/related-work/', 'Related work'], ['/essays/', 'Essays']]) {
  const page = await browser.newPage();
  await page.goto(origin + path);
  wanted[path] = { name, text: await page.evaluate(() => { document.querySelector('.back').remove(); return document.querySelector('main').textContent; }) };
  await page.close();
}

// every link opens the right content at the right entry; the main window keeps its place; Escape and the button give the focus back
await withFront(async (page, state) => {
  const links = page.locator(FRONT), n = await links.count();
  const kinds = await links.evaluateAll((all) => ['.builds a', '.explored a', '.idea', '.series h3 a', '.more'].map((q) => all.filter((a) => a.matches(q)).length));
  if (kinds.some((k) => !k) || kinds.reduce((a, b) => a + b) !== n) opens.push(`kinds of links: ${kinds} of ${n}`);
  for (let i = 0; i < n; i++) {
    const link = links.nth(i), href = await link.getAttribute('href'), [address, hash] = href.split('#'), path = address.split('?')[0];
    const claim = await link.evaluate((a) => (a.closest('.explored') ? [...document.querySelectorAll('.claim')].indexOf(a.closest('.claim')) + 1 : 0));
    const marked = claim ? essaysOfClaim(claim) : hash ? [hash] : [], id = marked[0];
    await link.scrollIntoViewIfNeeded();
    const before = await state();
    await link.click();
    await page.locator('.second').waitFor();
    const got = await state(), { name, text } = wanted[path];
    if (got.name !== name || got.text !== text || got.role !== 'dialog' || got.modal) opens.push(`${href}: ${got.name}, ${got.role}, same text ${got.text === text}`);
    const lines = got.lines ? got.lines.split(',').map((l) => l.split(' ')) : [];
    if (`${lines.map((l) => l[0])}` !== `${marked}` || (id && lines[0]?.[1] !== '24') || got.focus !== (id ?? 'content') || (!id && got.scroll)) opens.push(`${href}: line at "${got.lines}", focus on ${got.focus}, scrolled ${got.scroll}`);
    if (got.twice.length) inside.push(`${href}: ids used twice: ${got.twice}`);
    if (got.wide > 0) inside.push(`${href}: ${got.wide} too wide`);
    if (got.path !== '/' || got.main !== before.main || got.stripes || !before.stripes) stays.push(`${href}: ${got.path}, from ${before.main} to ${got.main}, stripes ${before.stripes} then ${got.stripes}`);
    if (i % 2) await page.keyboard.press('Escape');
    else await page.locator('.shut').click();
    const after = await state();
    if (after.open || !after.stripes || !(await link.evaluate((a) => a === document.activeElement))) closing.push(`${href}: open ${after.open}, stripes ${after.stripes}, or the focus is not on the link`);
    if (after.main !== before.main) stays.push(`${href}: closed at ${after.main}, not ${before.main}`);
  }
  // the link is out of view by then: focus without a jump
  await links.first().click();
  await page.locator('.second').waitFor();
  await page.mouse.move(8, 300);
  await page.mouse.wheel(0, 2500);
  await page.waitForTimeout(200);
  const far = (await state()).main;
  await page.keyboard.press('Escape');
  if (far < 2000 || (await state()).main !== far) closing.push(`link out of view: from ${far} to ${(await state()).main}`);
});

// one window: a second link changes its content and leaves it in its place; jumps, keys and wheel stay in it
await withFront(async (page, state) => {
  await page.locator('.builds a').first().click();
  await page.locator('.second').waitFor();
  await page.mouse.move(900, 110);
  await page.mouse.down();
  await page.mouse.move(1147, 163, { steps: 7 });
  await page.mouse.up();
  const first = await state();
  if (first.x === 318 || first.x % 6 || first.y % 6) moving.push(`dragged to ${first.x}, ${first.y}`);
  await page.locator('.series h3 a').first().evaluate((a) => a.click()); // wherever it is
  await page.waitForFunction(() => document.querySelector('#second-title').textContent === 'Essays');
  const next = await state();
  if (next.x !== first.x || next.y !== first.y || await page.locator('.second').count() !== 1) opens.push(`a second link moves the window: ${first.x},${first.y} to ${next.x},${next.y}`);
  await page.locator('.more[href="/related-work/"]').evaluate((a) => a.click());
  await page.waitForFunction(() => document.querySelector('#second-title').textContent === 'Related work');
  const was = await state();
  for (const [key, good] of [['PageDown', (a, b) => b > a], ['Home', (a, b) => b === 0], ['End', (a, b) => b > a + 500]]) {
    const a = (await state()).scroll;
    await page.keyboard.press(key);
    await page.waitForTimeout(500);
    const now = await state();
    if (!good(a, now.scroll) || now.main !== was.main) inside.push(`${key}: from ${a} to ${now.scroll}, main window ${was.main} to ${now.main}`);
  }
  await page.mouse.move(next.x + 100, next.y + 200);
  await page.mouse.wheel(0, 3000); // at its end already
  await page.waitForTimeout(200);
  if ((await state()).main !== was.main) inside.push('the wheel in it scrolls the main window');
  await page.locator('.second .jump a').nth(3).click();
  const jump = await state();
  if (jump.focus !== 'activity-and-tools' || !jump.open || jump.path !== '/' || jump.main !== was.main) inside.push(`a jump in it: ${JSON.stringify({ ...jump, text: '' })}`);
  await page.keyboard.press('Tab');
  if (!(await page.evaluate(() => document.activeElement.closest('[data-id="activity-and-tools"]') && document.activeElement.matches('a')))) inside.push('Tab does not go on from the entry');
  // Tab reaches everything in it, with a ring
  await page.locator('.second .page').focus();
  await page.keyboard.press('Shift+Tab');
  if ((await state()).focus !== 'shut') inside.push('Shift and Tab do not lead to the close button');
  const count = await page.locator('.second a').count();
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('Tab');
    const seen = await page.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a, a.matches('.entry h3 a, .series h3 a, .essay h3 a, .first h3 a, .start h2 a') ? '::after' : null); return [[...document.querySelectorAll('.second a')].indexOf(a), s.outlineStyle, s.outlineWidth].join(' '); });
    if (seen !== `${i} solid 2px`) inside.push(`Tab ${i}: ${seen}`);
  }
  await page.locator('.second .jump a').first().click({ modifiers: ['ControlOrMeta'] });
  await page.waitForTimeout(500);
  const tab = page.context().pages()[1];
  if (!tab?.url().includes('/related-work/#')) inside.push(`a jump in a new tab leads to ${tab?.url()}`);
  // printed, it is not there
  await page.emulateMedia({ media: 'print' });
  if (await page.locator('.second').isVisible()) inside.push('it is printed');
});

// contrast, in both versions and with both contents
for (const colorScheme of ['light', 'dark']) await withFront(async (page) => {
  for (const link of ['.idea', '.series h3 a']) {
    await page.locator(link).first().click();
    await page.locator('.second').waitFor();
    await page.locator('.shut').hover();
    inside.push(...(await page.evaluate(faint)).map((t) => `${colorScheme}, ${link}: contrast ${t}`));
    const cross = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.shut')), body = getComputedStyle(document.body); return s.backgroundColor === body.color && s.color === body.backgroundColor; });
    if (!cross) inside.push(`${colorScheme}: the close button does not swap its colours under the pointer`);
    await page.keyboard.press('Escape');
  }
}, { colorScheme });

// moving: every step is one of 6px, and the bar stays in reach, also when the browser window shrinks
await withFront(async (page, state) => {
  await page.locator('.idea').first().click();
  await page.locator('.second').waitFor();
  const reach = async (when) => {
    const { x, y, width } = await state(), size = page.viewportSize();
    const wide = Math.min(size.width, x + width) - Math.max(0, x);
    if (x % 6 || y % 6 || y < 0 || y > size.height - 44 || wide < 130) moving.push(`${when}: ${x}, ${y}, ${wide} of the bar in reach`);
    return { x, y, width, hold: Math.max(80, x + 80) };
  };
  const size = await reach('at first');
  if (size.width !== 866) moving.push(`${size.width} wide, not 866`);
  for (const [toX, toY] of [[3, 3], [1277, 797], [3, 797], [1277, 3], [700, 301]]) {
    const { y, hold } = await reach('before');
    await page.mouse.move(hold, y + 20);
    await page.mouse.down();
    for (let i = 1; i <= 5; i++) {
      await page.mouse.move(hold + (toX - hold) * i / 5, y + 20 + (toY - y - 20) * i / 5);
      await reach(`on the way to ${toX}, ${toY}`);
    }
    await page.mouse.up();
  }
  const { x, y, hold } = await reach('let go');
  await page.mouse.move(hold + 60, y + 90);
  if ((await state()).x !== x) moving.push('it follows the pointer after letting go');
  await page.mouse.move(hold, y + 20);
  await page.mouse.down();
  await page.mouse.move(1277, 797, { steps: 4 });
  await page.mouse.up();
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.waitForTimeout(100);
  await reach('browser window at 1024 by 600');
  if (!(await state()).open) moving.push('closed at 1024 by 600');
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.waitForTimeout(100);
  if ((await state()).open) closing.push('still open at 1000 wide, where the links open pages');
});

// where the same links lead to the page
const leadsTo = async (what, options, prepare = () => {}) => {
  await Promise.all(['.builds a', '.idea', '.series h3 a', '.more[href="/related-work/"]', '.more[href="/essays/"]'].map((link) => withFront(async (page) => {
    await prepare(page);
    const one = page.locator(link).first(), href = await one.getAttribute('href');
    await (options?.hasTouch ? one.tap() : one.click());
    await page.waitForURL(origin + href, { timeout: 3000 }).catch(() => leads.push(`${what}, ${href}: ${page.url()}`));
  }, options)));
};
await leadsTo('1000 wide', { viewport: { width: 1000, height: 800 } });
await leadsTo('590 high', { viewport: { width: 1280, height: 590 } });
await leadsTo('touch', { hasTouch: true, isMobile: true });
await leadsTo('scripts off', { javaScriptEnabled: false });
await leadsTo('loading fails', {}, (page) => page.route('**/*', (route) => (route.request().resourceType() === 'fetch' ? route.abort() : route.continue())));
await leadsTo('the server says no', {}, (page) => page.route('**/*', (route) => (route.request().resourceType() === 'fetch' ? route.fulfill({ status: 500, body: '<main><h1>Error</h1></main>' }) : route.continue())));
await Promise.all([{ modifiers: ['ControlOrMeta'] }, { modifiers: ['Shift'] }, { button: 'middle' }].flatMap((how) => ['.builds a', '.series h3 a', '.more'].map((link) => withFront(async (page, state, own) => {
  const one = page.locator(link).first(), href = await one.getAttribute('href');
  const [other] = await Promise.all([own.waitForEvent('page', { timeout: 3000 }).catch(() => null), one.click(how)]);
  await other?.waitForURL(origin + href, { timeout: 3000 }).catch(() => {});
  if (other?.url() !== origin + href || (await state()).open) leads.push(`${JSON.stringify(how)} ${href}: ${other?.url()}`);
}))));
await withFront(async (page) => {
  await page.locator('.idea').first().click();
  await page.locator('.second').waitFor();
  await page.locator('.foot a[href="/imprint/"]').click();
  await page.waitForURL('**/imprint/', { timeout: 3000 }).catch(() => leads.push('the imprint does not open as a page'));
});
// the last of two links counts, even if the first one loads longer
await withFront(async (page, state) => {
  await page.route('**/related-work/', async (route) => { await new Promise((done) => setTimeout(done, 600)); await route.continue(); });
  await page.evaluate(() => { document.querySelector('.idea').click(); document.querySelector('.series h3 a').click(); });
  await page.waitForTimeout(1200);
  if ((await state()).name !== 'Essays') opens.push(`two links, one after the other: ${(await state()).name}`);
});
check('second window: every link of the front page to Related work and Essays opens it, at the right entry', opens);
check('second window: the main window keeps its place and address, and loses its stripes meanwhile', stays);
check('second window: moves in steps of 6px and stays in reach, also in a smaller browser window', moving);
check('second window: Escape and the button close it, the focus is back on the link without a jump', closing);
check('second window: no id twice, contrast, no sideways scrolling, jumps, keys and Tab stay in it, not printed', inside);
check('second window: small, touch, scripts off, loading fails, new tab or window, imprint: the link leads to the page', leads);

// claim links: the Essays page marks the same essays; from the window a claim link closes it and goes to the claim
const claimed = [];
await withFront(async (page) => {
  const hrefs = await page.locator('.explored a').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  if (hrefs.length !== 5) claimed.push(`${hrefs.length} links under the claims`);
  for (const [i, href] of hrefs.entries()) {
    const own = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await own.goto(origin + href, { waitUntil: 'networkidle' });
    const got = await own.locator('.essay[data-hit]').evaluateAll((all) => all.map((e) => e.id));
    if (`${got}` !== `${essaysOfClaim(i + 1)}`) claimed.push(`${href}: marked ${got}`);
    await own.close();
  }
});
await withFront(async (page, state) => {
  await page.locator('.explored a').first().click();
  await page.locator('.second').waitFor();
  await page.locator('.second .essay .tx[href="/#translation-load"]').first().click();
  await page.waitForTimeout(300);
  const got = await state();
  const air = (await page.locator('#translation-load').boundingBox()).y - (await page.locator('.top').boundingBox()).y - (await page.locator('.top').boundingBox()).height;
  if (got.open || got.path !== '/#translation-load' || air < -4 || air > 60) claimed.push(`claim link in the window: open ${got.open}, ${got.path}, ${air} below the header`);
});
check('claim links: the Essays page marks their essays, and from the window they lead to the claim', claimed);

await browser.close();
await server.stop();
console.log(fails.length ? `\n${fails.length} failed` : '\nAll checks passed');
process.exit(fails.length ? 1 : 0);
