// What scrolls: the content inside the window, or on small screens the page itself. The limits are those in site.css.
export const view = document.querySelector<HTMLElement>('.view')!;
const large = matchMedia('screen and (min-width: 720px) and (min-height: 500px)');
export const inWindow = () => large.matches;
/** the element that scrolls now */
export const scroller = () => (inWindow() ? view : document.documentElement);
/** where the visible part begins on the screen, and how high it is */
export const visible = () => (inWindow() ? { top: view.getBoundingClientRect().top, height: view.clientHeight } : { top: 0, height: innerHeight });
