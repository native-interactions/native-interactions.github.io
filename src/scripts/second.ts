// The second window: Related work and Essays open beside the text of the front page, not over it.
// It is made here, so without scripts there is nothing of it and every link leads to its page.
import { mark } from '../lib/mark';
import { moves } from '../lib/moves';

const PAGES = ['/related-work/', '/essays/'];
const room = matchMedia('(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (pointer: fine)');

/** The content of a page, fetched once. Its ids become data-id: the front page may use the same ones. */
const pages = new Map<string, Promise<HTMLElement>>();
const fetchMain = async (path: string) => {
  const answer = await fetch(path, { signal: AbortSignal.timeout(5000) });
  const main = new DOMParser().parseFromString(await answer.text(), 'text/html').querySelector('main');
  if (!answer.ok || !main) throw new Error(`${path} could not be loaded`);
  main.querySelector('.back')?.remove();
  for (const link of main.querySelectorAll('a[href^="#"]')) link.setAttribute('href', path + link.getAttribute('href'));
  for (const each of main.querySelectorAll<HTMLElement>('[id]')) {
    each.dataset.id = each.id;
    each.removeAttribute('id');
  }
  return main;
};
const load = (path: string) => {
  if (!pages.has(path)) pages.set(path, fetchMain(path));
  return pages.get(path)!;
};

if (moves('secondWindow')) {
  const box = document.createElement('div');
  box.className = 'second';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-labelledby', 'second-title');
  box.innerHTML = `<div class="grip"><button class="shut" type="button" aria-label="Close window"><svg width="18" height="18" viewBox="0 0 6 6" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h1v1H0zM5 0h1v1H5zM1 1h1v1H1zM4 1h1v1H4zM2 2h2v2H2zM1 4h1v1H1zM4 4h1v1H4zM0 5h1v1H0zM5 5h1v1H5z"/></svg></button><b id="second-title"></b></div><div class="page" tabindex="-1"></div>`;
  document.body.append(box);
  const grip = box.querySelector<HTMLElement>('.grip')!, title = box.querySelector('b')!, content = box.querySelector<HTMLElement>('.page')!;

  // Its place, in steps of 6px. Enough of the bar stays on the screen to take hold of it.
  let x = 0, y = 0, placed = false;
  const step = (value: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, value)) / 6) * 6;
  const place = (left: number, top: number) => {
    x = step(left, 140 - box.offsetWidth, innerWidth - 140);
    y = step(top, 0, innerHeight - 50);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    placed = true;
  };

  let from: HTMLElement | undefined;
  let latest = 0; // while one page loads, another link may be used: the last one counts
  const open = async (link: HTMLAnchorElement) => {
    const turn = ++latest;
    const main = await load(link.pathname).catch(() => null);
    if (turn !== latest) return;
    if (!main) { location.href = link.href; return; }
    if (!box.contains(link)) from = link;
    content.replaceChildren(...main.cloneNode(true).childNodes);
    title.textContent = content.querySelector('h1')!.textContent;
    box.hidden = false;
    if (placed) place(x, y);
    else place(innerWidth - box.offsetWidth - 96, 84);
    const id = decodeURIComponent(link.hash.slice(1));
    // a link under a claim marks all its essays and starts at the first
    const { claim } = link.dataset;
    const entry = claim ? mark(content, claim)[0]
      : id ? content.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`) : null;
    content.scrollTop = 0;
    if (entry) {
      content.scrollTop = entry.getBoundingClientRect().top - content.getBoundingClientRect().top - 24;
      entry.dataset.hit = '';
      entry.tabIndex = -1; // takes the focus, so Tab goes on from here
    }
    (entry ?? content).focus({ preventScroll: true });
  };
  const close = () => {
    latest++;
    if (box.hidden) return;
    box.hidden = true;
    from?.focus({ preventScroll: true });
  };

  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || !room.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // a claim link in it: close, and let the front page go to the claim, which the window would cover
    if (box.contains(link) && link.origin === location.origin && link.pathname === location.pathname && link.hash) {
      latest++;
      box.hidden = true;
      return;
    }
    if (link.origin !== location.origin || !PAGES.includes(link.pathname)) return;
    event.preventDefault();
    void open(link);
  });
  box.querySelector('.shut')!.addEventListener('click', close);
  addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
  addEventListener('resize', () => { if (!box.hidden) place(x, y); });
  room.addEventListener('change', () => { if (!room.matches) close(); });

  let hold = [0, 0];
  grip.addEventListener('pointerdown', (event) => {
    if (event.button || (event.target as Element).closest('button')) return;
    hold = [event.clientX - x, event.clientY - y];
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', (event) => {
    if (grip.hasPointerCapture(event.pointerId)) place(event.clientX - hold[0]!, event.clientY - hold[1]!);
  });
  // A press on the bar must not drop the focus to the page behind: the keys go on scrolling this window
  grip.addEventListener('mousedown', (event) => {
    event.preventDefault();
    if (!box.contains(document.activeElement)) content.focus({ preventScroll: true });
  });
}
