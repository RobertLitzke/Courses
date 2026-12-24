// Lesson 2's showpiece: two shadows on the cave wall, and what throws them.
// The light is worked out in cave-fire.ts and drawn for every pixel in
// cave-fire-shader.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { shade } from '../../../../models/diagram-art/src/gl';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { FIRE, outside, type State } from './cave-fire';
import { CAVE } from './cave-fire-shader';
import { glare, H, onto, viewAt, W } from './cave-fire-view';
import { rockTile } from './cave-rock';
import { figure, slider } from './kit';
import { NAMES, paintChains, paintFlat } from './two-shadows-art';

/** Places along the way round: facing the fire, and standing behind the carriers with the wall ahead. */
const FACING = 0.44;
const ROUND = 1;

const cm = (m: number) => `${Math.round(Math.abs(m) * 100)} cm`;

// What the reader should be able to work out: a shadow gives only the outline
// of a thing from the fire's side, so two shadows can match while the things
// have nothing in common, and no amount of looking at the wall in that moment
// tells which is which. So: two matching shadows, carriers who can be told to
// walk or to turn what they hold, and a chain that keeps the eyes on the wall
// until it is broken. The lesson's other figure takes the prisoner on, up to
// the daylight; this one stays with the wall and the fire.
export const twoShadowsFigure = figure(['seen'], (ctx, t) => {
  const held: State = { walk: 0, turn: 0 };
  let free = false;
  let seen = false;
  let way = 0;
  let to = 0;
  /** How hard the head is turned against the chain, and how fast it swings back, degrees. */
  let tug = 0;
  let swing = 0;
  let pull = 0;
  /** What the eyes are used to: 0 the dim wall, 1 the fire. */
  let used = 0;
  let fallen = 0;
  let clock = 3.3;
  /** Seconds the fire goes on flickering after the last touch. */
  let left = 0;
  let grip: number | null = null;
  let quick = false;

  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glass = shade(CAVE);
  /** Whether the shader has its rock yet. */
  let ready = !glass;
  /** How finely the cave is worked out while it moves: coarser on a phone that falls behind. Standing still it is always finer. */
  let fine = 0.54;
  let slowly = 0;
  let on = false;

  const art: Stage = stage(W, H, (c) => {
    const v = viewAt(way, tug);
    if (glass && !ready) {
      c.fillStyle = '#1c0e0a';
      c.fillRect(0, 0, W, H);
    } else if (glass) {
      const k = Math.min(2, c.getTransform().a) * (on ? fine : 0.85);
      const live = Math.min(1, left / 1.5);
      const waver = (a: number, b: number) => (Math.sin(clock * a) * 0.6 + Math.sin(clock * b + 1) * 0.4) * live;
      const g = glare(v, FIRE);
      c.imageSmoothingQuality = 'high';
      c.drawImage(glass.draw(Math.round(W * k), Math.round(H * k), {
        eye: v.eye, look: [...v.right, ...v.up, ...v.ahead], lens: v.lens, walk: held.walk, turn: held.turn, clock,
        flame: [FIRE[0] + 0.012 * waver(7.3, 11.9), FIRE[1] + 0.012 * waver(9.1, 14.7), 1 + 0.09 * waver(10.3, 17.1)],
        open: 1 - used, dazzle: 1.5 * Math.max(0, g - used) ** 1.4,
      }), 0, 0, W, H);
    } else paintFlat(c, v, held);
    paintChains(c, pull, fallen);
  }, 0.4);
  const sheet = art.svg;
  sheet.setAttribute('aria-label', 'The inside of Plato’s cave. Two shadows of horses stand on a rock wall lit by a fire. Behind the prisoners, carriers hold up a clay horse, and a jar, a club, a horn, a staff and a branch.');
  const box = frame({ drawing: art.node, lines: 5 });
  const names = svg('g');
  sheet.append(names);

  if (glass) {
    t.waitFor(rockTile(() => new Promise((next) => requestAnimationFrame(() => next()))).then((tile) => {
      if (ctx.closed.aborted) return;
      glass.picture('rock', tile, { repeat: true });
      ready = true;
      art.paint();
    }));
  }

  // ---- What it says ----
  const moved = () => {
    const did = [
      held.walk ? `walked ${cm(held.walk)} to the ${held.walk > 0 ? 'right' : 'left'}` : '',
      held.turn ? `turned what they hold ${Math.round((held.turn * 180) / Math.PI)}°` : '',
    ].filter(Boolean).join(' and ');
    return `The carriers have ${did}.`;
  };
  const say = (): string => {
    const deg = (held.turn * 180) / Math.PI;
    const apart = Math.abs(held.walk) > 0.07 || (deg > 18);
    const still = !held.walk && !held.turn;
    if (way < 0.2 && to < 0.2) {
      if (still) {
        if (seen) return 'From the seat the two shadows match again. A prisoner who calls each one a horse is right once and wrong once, on the same evidence. Plato would call that opinion, even where it is right.';
        if (free) return 'The chain is off. Drag across the cave to turn around, toward the light.';
        return 'Your neck is chained, so the wall is all you can see, and two horses stand on it. Have the carriers behind you walk or turn what they hold, and watch the shadows.';
      }
      const left_ = deg < 40 ? 'The left shadow is still a horse' : deg < 65 ? 'The left shadow is a horse drawn short' : deg < 115 ? 'The left shadow has shrunk to a horse seen end on' : 'The left shadow is a horse facing the other way';
      return `${moved()} ${left_}${apart ? `. The right one has come apart, and ${free ? 'the wall does not say why' : 'from the seat you cannot see why'}.` : ', and so, nearly, is the right one.'}`;
    }
    if (way < 0.3) return 'You turn away from the wall. The light is coming over a low wall behind you.';
    if (way < 0.55) return 'The fire dazzles you until your eyes settle. In front of it stand the things that throw the shadows, held above the low wall by carriers you could never see.';
    if (still) return 'One shadow comes from a clay horse. The other comes from a jar, a club, a drinking horn, a staff and a branch, up to 1.9 m apart. From the fire, and only from there, their outlines join into a horse.';
    if (held.turn && apart) return `${moved()} Each thing now shows the fire another side. The horse is still one thing, but the outlines of the rest no longer join.`;
    return `${moved()} The nearer a thing is to the fire, the farther its shadow has moved, so the jar’s and the club’s have parted${apart ? '' : ' a little'}. The clay horse’s shadow has moved whole.`;
  };
  const write = () => {
    const v = viewAt(way, tug);
    const parts: (SVGElement | null)[] = [];
    if (way > 0.6) {
      const taken: [number, number, number][] = [];
      for (const n of NAMES) {
        const [x, y, z] = onto(v, outside(n.at, n.side, n.held, held));
        const half = n.text.length * 3.4;
        if (z < 0.4 || x < half * 0.4 || x > W - half * 0.4 || y < 26 || y > H - 20) continue;
        const xx = Math.max(half + 6, Math.min(W - half - 6, x + (n.dx ?? 0)));
        let yy = y + n.dy;
        for (const [a, b, h] of taken) if (Math.abs(a - xx) < h + half + 3 && Math.abs(b - yy) < 14) yy = b - 14;
        taken.push([xx, yy, half]);
        parts.push(words(xx, yy, n.text, { anchor: 'middle' }));
      }
    } else if (free && way < 0.02 && to < 0.02) parts.push(words(W / 2, 24, 'Drag to turn around', { as: 'note', anchor: 'middle' }));
    redraw(names, ...parts.filter((p): p is SVGElement => !!p));
    box.readout.textContent = say();
    const next = !free ? 'Break the chain' : to < 0.3 ? 'Turn around' : to < 0.8 ? 'Walk around behind' : 'Back to the seat';
    if (go.textContent !== next) go.textContent = next;
    if (way > 0.8 && !seen) {
      seen = true;
      if (t.goal === 'seen') t.done();
    }
  };

  // ---- Motion: the head, the eyes, the chain and the fire, resting when all are done ----
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const settled = () => Math.abs(to - way) < 0.0008 && Math.abs(tug) + Math.abs(swing) < 0.05 && Math.abs(glare(viewAt(way), FIRE) - used) < 0.01 && !(free && fallen < 1) && left <= 0;
  const move = (dt: number) => {
    left -= dt;
    clock += dt * Math.min(1, 0.25 + Math.max(0, left));
    const gap = to - way;
    // A drag is followed closely; the button turns the head at a walking pace.
    way += quick ? gap * (1 - Math.exp(-dt / 0.07)) : Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.min(0.34, 0.03 + Math.abs(gap) * 3.2));
    if (grip === null) {
      swing += (-tug * 190 - swing * 15) * dt;
      tug += swing * dt;
      pull = tug / 9;
    }
    if (free) fallen = Math.min(1, fallen + dt / 0.6);
    const g = glare(viewAt(way), FIRE);
    used += (g - used) * (1 - Math.exp(-dt / (g > used ? 0.75 : 1.1)));
  };
  const wake = (seconds = 2.5) => {
    left = Math.max(left, seconds);
    if (calm) {
      way = to;
      if (grip === null) tug = swing = pull = 0;
      if (free) fallen = 1;
      used = glare(viewAt(way), FIRE);
      left = 0;
      art.paint();
      write();
      return;
    }
    if (on || ctx.closed.aborted) return;
    on = true;
    let last = performance.now();
    let told = 0;
    const step = (now: number) => {
      if (!on || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      slowly = slowly * 0.9 + (now - last > 25 ? 0.1 : 0);
      if (slowly > 0.6 && fine > 0.34) { fine -= 0.09; slowly = 0; }
      last = now;
      if (!visible()) { on = false; return; }
      for (let k = 0; k < 4; k++) move(dt / 4);
      if (settled()) on = false;
      art.paint();
      if (!on || way > 0.55 || now - told > 150) { told = now; write(); }
      if (on) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const go = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  go.addEventListener('click', () => {
    quick = false;
    if (!free) { free = true; swing = 26; } else to = to < 0.3 ? FACING : to < 0.8 ? ROUND : 0;
    turnable();
    wake();
    write();
  });

  // ---- Turning round by hand, sideways; up and down still scrolls the page ----
  const node = art.node;
  node.tabIndex = 0;
  node.setAttribute('role', 'slider');
  node.setAttribute('aria-label', 'Turn around');
  node.setAttribute('aria-valuemin', '0');
  node.setAttribute('aria-valuemax', '100');
  const turnable = () => {
    node.setAttribute('aria-valuenow', String(Math.round(to * 100)));
    node.setAttribute('aria-valuetext', !free ? 'chained, facing the wall' : to < 0.2 ? 'facing the wall' : to < 0.6 ? 'facing the fire' : 'behind the carriers');
  };
  node.style.touchAction = 'pan-y';
  node.style.cursor = 'grab';
  let start = 0;
  const tugBy = (d: number) => { tug = 9 * Math.tanh(d / 11); pull = tug / 9; swing = 0; };
  node.addEventListener('pointerdown', (e) => { grip = e.clientX; start = to; node.setPointerCapture?.(e.pointerId); });
  node.addEventListener('pointermove', (e) => {
    if (grip === null) return;
    const across = (grip - e.clientX) / Math.max(1, node.clientWidth);
    if (!free) tugBy(across * 40);
    else {
      quick = true;
      const want = start + across * 0.46;
      to = Math.max(0, Math.min(1, want));
      if (want !== to) tugBy((want - to) * 90);
      turnable();
    }
    wake();
  });
  for (const end of ['pointerup', 'pointercancel']) node.addEventListener(end, () => { grip = null; wake(); });
  node.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 0.06, ArrowUp: 0.06, ArrowLeft: -0.06, ArrowDown: -0.06 }[e.key];
    if (!d) return;
    e.preventDefault();
    quick = false;
    if (free) to = Math.max(0, Math.min(1, to + d));
    else swing = Math.sign(d) * 120;
    turnable();
    wake();
  });

  const near = (v: number, by: number) => (Math.abs(v) < by ? 0 : v);
  const walk = slider('Carriers walk', { min: -0.3, max: 0.3, step: 0.01, value: 0, show: (v) => (near(v, 0.015) ? `${cm(v)} ${v > 0 ? 'right' : 'left'}` : 'not yet'), onInput: (v) => { held.walk = near(v, 0.015); wake(); write(); }, color: 'other' });
  const turn = slider('They turn what they hold', { min: 0, max: 180, step: 1, value: 0, show: (v) => `${v}°`, onInput: (v) => { held.turn = (v * Math.PI) / 180; wake(); write(); }, color: 'light' });
  box.controls.append(el('div.fig-row', {}, go), walk.node, turn.node);
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) wake(3); });
    io.observe(node);
    ctx.closed.addEventListener('abort', () => io.disconnect(), { once: true });
  }
  ctx.closed.addEventListener('abort', () => { on = false; glass?.close(); }, { once: true });
  turnable();
  write();
  return box.node;
});
