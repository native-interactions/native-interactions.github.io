// The pictures of the front page that move. Which of them do is set in src/config/motion.ts.
// Each plays once when it comes into view and again on a click. The HTML holds the resting state:
// a picture starts from it and ends in it, with nothing left over.
import { moves, wait } from '../lib/moves';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = <E extends Element = HTMLElement>(selector: string, within: ParentNode = document) => within.querySelector<E>(selector)!;
const $$ = <E extends Element = HTMLElement>(selector: string, within: ParentNode = document) => [...within.querySelectorAll<E>(selector)];
// see-through, not gone: everything keeps its place, and screen readers keep the whole text
const hide = (...parts: Element[]) => parts.forEach((part) => part.setAttribute('data-off', ''));
const show = (...parts: Element[]) => parts.forEach((part) => part.removeAttribute('data-off'));

/* When a picture plays */

type Play = () => Promise<void>;
const starts = new Map<Element, () => void>();
const watch = new IntersectionObserver((entries) => {
  for (const { target, intersectionRatio, intersectionRect } of entries) {
    // in view: most of it shows, or it is so large that it fills half the screen
    if (intersectionRatio < 0.8 && intersectionRect.height < innerHeight / 2) continue;
    watch.unobserve(target);
    starts.get(target)!();
  }
}, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });

const picture = (box: Element, play: Play, inTurn: (go: Play) => void = (go) => void go()) => {
  let busy = false, played = false;
  const go = async () => {
    if (busy || calm.matches) return;
    busy = played = true;
    await play();
    busy = false;
  };
  box.setAttribute('data-plays', '');
  box.addEventListener('click', go);
  starts.set(box, () => inTurn(async () => { if (!played) await go(); }));
  watch.observe(box);
};
/** Side by side, pictures play one after the other. Stacked, each plays on its own. */
const oneByOne = (stacked: string) => {
  const small = matchMedia(stacked);
  let last = Promise.resolve();
  return (go: Play) => { if (small.matches) void go(); else last = last.then(go); };
};

/* The doors: five frames from shut to open */

const OPEN = 4;
const doorIn = (svg: SVGSVGElement) => {
  const light = $('.light', svg), shade = $('.shade', svg), leaf = $('.leaf', svg), knob = $('.knob', svg);
  const rest = { light: light.getAttribute('points')!, leaf: leaf.getAttribute('points')!, knob: knob.getAttribute('x')! };
  const numbers = (points: string) => points.split(/[ ,]/).map(Number) as [number, number, number, number, number, number, number, number];
  const [left, floor, right, , farRight, end, farLeft] = numbers(rest.light);
  const [, top, , edgeTop, , edgeFloor] = numbers(rest.leaf);
  const width = right - left;
  const reach = [1, 0.7, 0.23, -0.27]; // where the leaf's edge is, as a share of the doorway
  const tilt = [0, 0.5, 0.83, 1]; // how far it leans towards you
  let frame = OPEN, busy = false;
  const draw = (to: number) => {
    frame = to;
    if (to === OPEN) {
      light.setAttribute('points', rest.light);
      leaf.setAttribute('points', rest.leaf);
      knob.setAttribute('x', rest.knob);
      return show(shade);
    }
    const x = Math.round(left + width * reach[to]!);
    const gap = (right - Math.max(x, left)) / width;
    leaf.setAttribute('points', `${left},${top} ${x},${top + Math.round((edgeTop - top) * tilt[to]!)} ${x},${floor + Math.round((edgeFloor - floor) * tilt[to]!)} ${left},${floor}`);
    light.setAttribute('points', `${Math.round(right - width * gap)},${floor} ${right},${floor} ${farRight},${end} ${Math.round(farRight - (farRight - farLeft) * gap)},${end}`);
    knob.setAttribute('x', `${Math.round((x + (x > left ? -18 : 10)) / 3) * 3}`);
    if (gap === 1) show(shade); else hide(shade);
  };
  return {
    draw,
    isOpen: () => frame === OPEN,
    covers: (x: number, y: number) => frame === 0 && x > left - 9 && x < right + 9 && y > top - 9 && y < floor,
    async swing(to: number) {
      if (busy) return;
      busy = true;
      while (frame !== to) { draw(frame + Math.sign(to - frame)); await wait(95); }
      busy = false;
    },
  };
};

/* The big door */

const room = $<SVGSVGElement>('.opening .frame svg');
/** Where the pointer is in the picture, in steps of 6 */
const spot = (event: PointerEvent) => {
  const box = room.getBoundingClientRect(), step = (share: number, size: number) => Math.round((share * size) / 6) * 6;
  return [step((event.clientX - box.left) / box.width, 400), step((event.clientY - box.top) / box.height, 300)] as const;
};

if (moves('doorOpens') && !calm.matches) {
  const door = doorIn(room);
  let first = true;
  picture(room, async () => {
    if (!first) return door.swing(door.isOpen() ? 0 : OPEN);
    first = false;
    door.draw(0);
    await wait(350);
    await door.swing(OPEN);
  });
  room.addEventListener('pointermove', (event) => { if (event.pointerType !== 'touch' && !calm.matches && door.covers(...spot(event))) void door.swing(OPEN); });
}

if (moves('doorCrosshair') && !calm.matches) {
  const cross = $('.cross', room);
  const halo = cross.cloneNode(true) as Element; // a light edge, so it shows on the dark wall too
  halo.removeAttribute('class');
  for (const [name, value] of [['fill', 'none'], ['stroke', '#F0F5EF'], ['stroke-width', '6']] as const) halo.setAttribute(name, value);
  room.setAttribute('data-aim', '');
  room.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const [x, y] = spot(event);
    if (!halo.isConnected) cross.before(halo);
    for (const part of [cross, halo]) part.setAttribute('transform', `translate(${x - 204} ${y - 132})`); // from its place in the drawing
  });
  room.addEventListener('pointerleave', () => { cross.removeAttribute('transform'); halo.remove(); });
}

/* Claims 1 and 3: each of your steps takes a beat, the system does its own at once */

const walk = (svg: SVGSVGElement): Play => async () => {
  const person = $('.person', svg), yours = $$('.yours', svg), system = $$('.system', svg);
  hide(...yours, ...system);
  await wait(250);
  for (const step of yours) {
    person.setAttribute('transform', 'translate(0 -9)');
    await wait(110);
    show(step);
    person.removeAttribute('transform');
    await wait(190);
  }
  for (const step of system) { show(step); await wait(35); }
};
for (const [name, claim] of [['claim1', '#for-someone'], ['claim3', '#translation-load']] as const) {
  if (moves(name) && !calm.matches) for (const svg of $$<SVGSVGElement>(`${claim} .frame svg`)) picture(svg, walk(svg));
}

/* Claim 2: the bubble speaks, the arrow is drawn, the pencil straightens a crooked line. A sign is drawn on a 12 by 12 grid */

const dot = (sign: Element, x: number, y: number) => {
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  for (const [name, value] of Object.entries({ x, y, width: 1, height: 1 })) rect.setAttribute(name, `${value}`);
  sign.append(rect);
  return rect;
};
const express = async (sign: Element) => {
  const dots = [3, 5, 7].map((x) => dot(sign, x, 3));
  hide(...dots);
  for (let twice = 0; twice < 2; twice++) {
    for (const each of dots) { show(each); await wait(170); }
    await wait(280);
    hide(...dots);
    await wait(170);
  }
  dots.forEach((each) => each.remove());
};
const steer = async (sign: Element) => {
  // the way of the arrow: five rows up the stem, then column by column to the right
  const parts = $$('rect', sign).map((rect) => {
    const x = Number(rect.getAttribute('x')), y = Number(rect.getAttribute('y'));
    return { rect, at: y > 4 && x < 2 ? 9 - y : 5 + x };
  });
  hide(...parts.map(({ rect }) => rect));
  await wait(200);
  for (let i = 0; i <= 14; i++) {
    show(...parts.filter(({ at }) => at === i).map(({ rect }) => rect));
    await wait(i < 5 ? 70 : i === 5 ? 200 : 55); // a stop at the corner
  }
};
const correct = async (sign: Element) => {
  const place = sign.getAttribute('transform')!;
  const move = (x: number) => sign.setAttribute('transform', `${place} translate(${x} 1)`);
  const line = sign.cloneNode(false) as Element;
  sign.before(line);
  const crooked = [12, 11, 13, 11, 12, 13, 11, 12].map((y, x) => dot(line, x, y));
  move(-1);
  await wait(500);
  for (const [x, each] of crooked.entries()) { move(x - 1); each.setAttribute('y', '11'); await wait(110); }
  await wait(700);
  sign.setAttribute('transform', place);
  line.remove();
};
if (moves('claim2') && !calm.matches) {
  const inTurn = oneByOne('(max-width: 719px)');
  $$('#three-places .frame').forEach((frame, i) => picture(frame, async () => {
    const drawing = $$('svg', frame).find((svg) => svg.getClientRects().length)!; // the wide one or the one for the phone
    await [express, steer, correct][i]!($('.sign', drawing));
  }, inTurn));
}

/* Claims 4 and 5: text that is typed */

/** Hides the text of an element, then types it. It is all there from the start; at the end the element is as before. */
const typing = (box: Element) => {
  const text = [...box.childNodes].find((node): node is Text => node instanceof Text && node.data.trim() !== '')!;
  const [line, typed, rest] = [0, 1, 2].map(() => document.createElement('span')) as [HTMLElement, HTMLElement, HTMLElement];
  rest.textContent = text.data;
  hide(rest);
  line.append(typed, rest);
  text.replaceWith(line);
  return async () => {
    for (let i = 1; i <= text.data.length; i++) {
      typed.textContent = text.data.slice(0, i);
      rest.textContent = text.data.slice(i);
      await wait(55);
    }
    line.replaceWith(text);
  };
};

if (moves('claim4') && !calm.matches) {
  const [say, , fix] = $$('.guess .says') as [HTMLElement, HTMLElement, HTMLElement];
  const guess = $('.guess .first-guess'), next = $('.guess .next-guess');
  picture($('.guess'), async () => {
    const typeSay = typing(say), typeFix = typing(fix);
    hide(guess);
    await wait(300);
    await typeSay();
    await wait(450);
    show(guess);
    await wait(1000);
    await typeFix();
    await wait(450);
    hide(guess);
    next.hidden = false;
    await wait(1200);
    next.hidden = true;
    show(guess);
  });
}

if (moves('claim5') && !calm.matches) {
  const frames = $$('.panels .frame') as [HTMLElement, HTMLElement, HTMLElement];
  const [parser, verbs, cursor] = frames;

  const parse = async () => {
    const [command, answer, prompt] = $$('.blk > span', parser) as [HTMLElement, HTMLElement, HTMLElement];
    const type = typing(command);
    hide(answer, prompt);
    await wait(300);
    await type();
    await wait(350);
    show(answer);
    await wait(300);
    show(prompt); await wait(260);
    hide(prompt); await wait(260);
    show(prompt);
  };

  const verbDoor = doorIn($<SVGSVGElement>('svg', verbs));
  const pick = async () => {
    const verb = $('.verb', verbs), noun = $('mark', verbs), button = $('.wrap span', verbs);
    verbDoor.draw(0);
    hide(verb, noun);
    await wait(500);
    button.setAttribute('data-picked', '');
    show(verb);
    await wait(550);
    show(noun);
    await wait(400);
    button.removeAttribute('data-picked');
    await verbDoor.swing(OPEN);
  };

  const cursorDoor = doorIn($<SVGSVGElement>('svg', cursor));
  const point = async () => {
    const cross = $('.cross', cursor);
    cursorDoor.draw(0);
    for (let i = 8; i > 0; i--) {
      cross.setAttribute('transform', `translate(${i * 15} ${i * 18})`);
      await wait(i === 8 ? 450 : 55);
    }
    cross.removeAttribute('transform');
    await wait(255);
    await cursorDoor.swing(OPEN);
  };

  const inTurn = oneByOne('(max-width: 1040px)');
  [parse, pick, point].forEach((play, i) => picture(frames[i]!, play, inTurn));
}
