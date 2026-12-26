// The content scrolls inside the window, so the window has to do what browsers do only for a whole page:
// keep the place, and answer the keys and the wheel wherever the pointer or the focus is.
import { moves, wait } from '../lib/moves';
import { inWindow, view } from '../lib/view';

// Reload and the back button return to the same place: each entry of the history knows how far down it was.
// Page.astro sets the place before the first paint; here once more, in case an anchor moved it.
let timer = 0;
const place = (state: unknown) => {
  clearTimeout(timer);
  const y = (state as { y?: unknown } | null)?.y;
  if (typeof y === 'number') view.scrollTop = y;
};
const keep = () => {
  clearTimeout(timer);
  if (inWindow()) history.replaceState({ y: view.scrollTop }, '');
};
view.addEventListener('scroll', () => { clearTimeout(timer); timer = window.setTimeout(keep, 350); }, { passive: true }); // Safari allows 100 in 30 seconds
document.addEventListener('click', keep, true); // before a link leads away
addEventListener('pagehide', keep);
addEventListener('popstate', (event) => place(event.state));
const start: unknown = history.state;
let moved = false;
for (const input of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(input, () => { moved = true; }, { passive: true, once: true });
addEventListener('load', () => requestAnimationFrame(() => { if (!moved) place(start); })); // Safari goes to the anchor again when the page has loaded

// The keys scroll right after loading and while the header has the focus. Inside the content the browser does it.
addEventListener('keydown', (event) => {
  const { key, shiftKey, metaKey } = event;
  const at = event.target as Element;
  if (!inWindow() || at.closest('.view, .second') || event.ctrlKey || event.altKey || (key === ' ' ? at.closest('button') : shiftKey)) return;
  const page = view.clientHeight * 0.875, all = view.scrollHeight;
  const ways: Record<string, number> = metaKey
    ? { ArrowUp: -all, ArrowDown: all }
    : { ArrowUp: -40, ArrowDown: 40, PageUp: -page, PageDown: page, ' ': shiftKey ? -page : page, Home: -all, End: all };
  if (!(key in ways)) return;
  event.preventDefault();
  view.scrollTop += ways[key]!;
});

// The wheel over the header, the frame and the pattern
addEventListener('wheel', (event) => {
  if (inWindow() && !event.ctrlKey && !(event.target as Element).closest('.view, .second')) view.scrollTop += event.deltaY;
}, { passive: true });

// A chosen part in the header blinks twice, then the window jumps there
if (moves('menuBlink')) {
  let last: Element;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.top nav a')) link.addEventListener('click', async (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    last = link;
    for (let i = 0; i < 4; i++) { link.classList.toggle('blink'); await wait(55); }
    if (last === link) location.href = link.href;
  });
}
