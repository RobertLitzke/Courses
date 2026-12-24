// The violent storm lesson's showpiece: a thunderstorm to walk round. How it
// lives is worked out in core/storm-tower.ts; storm-view.ts shows it.

import { el } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { landing, FOOT, PATCH, stormAt } from '../../core/storm-tower';
import { figure, height, slider } from './kit';
import { labels, paintInside, paintWinds, strike } from './storm-marks';
import { bodyOf, view } from './storm-view';

const [W, H] = [400, 352];
/** Minutes of storm to a second of play, and the last minute played. */
const PACE = 10;
const LAST = 180;
/** How finely the storm is painted, pixels to a drawing unit: moving, and at rest, where several passes are laid over each other. */
const REST = 1;
const PASSES = 10;

const long = (m: number) => {
  const [h, r] = [Math.floor(m / 60), Math.floor(m % 60)];
  return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`;
};

// What the reader should be able to work out: fuel sets how fast and how tall
// a tower goes up, and the wind's change with height sets how long it lives,
// because it decides whether the storm's rain comes down on its own updraft.
// So the most fuel in even wind makes the grandest tower and the shortest
// life. The storm sorter above gives the kinds at one moment; this is one
// storm through three hours, from every side. Where the turning comes from is
// left to the lesson, and where a tornado's spin comes from to the next one.
export const livingStormFigure = figure(['lives'], (ctx, t) => {
  let cape = 2500;
  let kmh = 10;
  let minutes = 30;
  let heading = 62;
  let inside = false;
  let open = 0;
  let on = false;
  let flash: [number, number, number, number] = [0, 0, 5, 0];
  let bolt: { at: readonly [number, number]; seed: number } | null = null;
  const rng = makeRng(11);
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eye = view(W, H);

  // ---- The picture: one pass while it moves, several laid over each other at rest ----
  const rest = document.createElement('canvas');
  const layers = rest.getContext?.('2d') ?? null;
  let laid = 0;
  let quick = 0.62;
  let gpu = true;
  const art: Stage = stage(W, H, (c) => {
    if (laid && gpu) c.drawImage(rest, 0, 0, W, H);
    else gpu = eye.paint(c, quick);
    if (open > 0.5) paintInside(c, eye, { cape, kmh, minutes }, (open - 0.5) * 2);
    if (bolt && flash[3] > 0.35) strike(c, eye, bolt.at, bolt.seed);
    paintWinds(c, W, kmh, heading);
  }, 0.35);
  let waiting = 0;
  const settle = () => {
    clearTimeout(waiting);
    waiting = window.setTimeout(() => requestAnimationFrame(layer), 140);
  };
  const layer = () => {
    if (on || ctx.closed.aborted || !gpu || !layers || !art.node.clientWidth) return;
    if (!laid) {
      const k = Math.min(2.4, (art.node.clientWidth * (window.devicePixelRatio || 1)) / W);
      rest.width = Math.round(W * k);
      rest.height = Math.round(H * k);
      layers.setTransform(k, 0, 0, k, 0, 0);
    }
    layers.globalAlpha = 1 / (laid + 1);
    gpu = eye.paint(layers, REST, laid);
    laid += 1;
    art.paint();
    if (laid < PASSES) requestAnimationFrame(layer);
  };

  const f = frame({ drawing: art.node, lines: 4 });
  const sheet = art.svg;
  sheet.setAttribute('aria-label', 'A thunderstorm over the plains at evening, seen from the ground, with the wind blowing past it. Drag sideways, or use the left and right arrow keys, to walk round it.');

  const say = (): string => {
    const { towers } = stormAt(cape, kmh, minutes);
    const first = towers[0];
    const speed = (v: number) => `${Math.round(v)} m/s (${Math.round(v * 3.6)} km/h)`;
    const off = landing(cape, kmh);
    const part = off < PATCH - FOOT + 400 ? 'all over' : off < FOOT + 1200 ? 'over most of' : 'over part of';
    if (first.died !== null && towers.length === 1) {
      const gone = bodyOf(first, minutes) <= 0;
      return `Its own rain cooled the air feeding it, and the updraft died after ${Math.round(first.died)} minutes. ${gone ? kmh ? 'Only the anvil is left, drifting away.' : 'Only the anvil is left, and it is thinning.' : 'The tower is coming apart, and the rain is easing.'}`;
    }
    if (towers.length > 1) {
      if (first.died === null && minutes > 75) return `The rain cools part of the first tower’s foot, and after ${long(minutes)} its updraft still blows, at ${speed(first.w)}. The cold air runs into the wind along the ground and lifts smaller towers beside it.`;
      const dead = towers.filter((x) => x.died !== null).length;
      return `${dead ? `The first tower lasted ${Math.round(first.died!)} minutes. Its` : 'Rain is choking the first tower. Its'} cold air runs into the wind along the ground and lifts new towers beside it: ${towers.length} so far, none of them long-lived.`;
    }
    if (first.rain < 0.08) return `The updraft blows at ${speed(first.w)}, and the tower has climbed to ${height(first.top, ctx.save.units)}. No rain has reached the ground yet.`;
    if (off > FOOT + PATCH * 0.55) return `The wind carries the rain ${(off / 1000).toFixed(0)} km from the updraft’s foot before it lands, so warm air still feeds the storm. After ${long(minutes)} its updraft blows at ${speed(first.w)}${first.turn > 0.45 ? ' and the whole tower turns' : ''}.`;
    return `The updraft blows at ${speed(first.w)} and the top is ${height(first.top, ctx.save.units)} up. Rain is falling ${part} its foot, and cold air has filled ${Math.round(first.cold * 100)}% of it.`;
  };
  const name = (): string => {
    const { towers } = stormAt(cape, kmh, minutes);
    const n = towers.filter((x) => x.died === null).length;
    return n === 0 ? 'the updraft has died' : towers.length > 1 ? `tower ${towers.length} of a cluster` : minutes < 60 ? 'since the first bubble rose' : 'the same tower, still alive';
  };
  let lastSaid = '';
  const write = () => {
    const marks = open > 0.95 ? labels(eye, { cape, kmh, minutes }, W) : [];
    redraw(sheet,
      words(14, 38, long(minutes), { as: 'figure' }),
      words(15, 56, name(), { as: 'note' }),
      ...['wind 6 km up', '3 km', 'ground'].map((s, i) => words(W - 76, 38 + i * 16, s, { as: 'note', anchor: 'end' })),
      ...marks,
    );
    const s = say();
    if (s !== lastSaid) f.readout.textContent = lastSaid = s;
    if (t.goal === 'lives' && minutes >= LAST && stormAt(cape, kmh, minutes).towers[0].died === null) t.done();
  };

  const paint = (words = true) => {
    const storm = stormAt(cape, kmh, minutes);
    const best = storm.towers.reduce((a, b) => (b.w > a.w ? b : a));
    if (!on) {
      // At rest a live storm keeps a steady light inside it.
      const lit = best.died === null && best.rain > 0.2;
      flash = [best.x / 1000 + 1.6, -0.6, 6.4, lit ? 0.42 : 0];
      bolt = null;
    }
    eye.set({ storm, cape, kmh, heading, open, swell: minutes * 0.055, round: minutes * 0.075, flash });
    laid = 0;
    art.paint();
    if (words) write();
    if (!on) settle();
  };

  // ---- Running ----
  const go = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  const look = el('button.btn.btn-ghost', { type: 'button', 'aria-pressed': 'false' }, 'See inside') as HTMLButtonElement;
  const over = () => minutes >= LAST || (stormAt(cape, kmh, minutes).towers.length === 1 && (stormAt(cape, kmh, minutes).towers[0].died ?? 1e9) + 55 < minutes);
  const show = () => { go.textContent = on ? 'Pause' : over() ? 'Start again' : 'Run the storm'; };
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const run = () => {
    on = true;
    show();
    let last = performance.now();
    let told = 0;
    let slow = 0;
    const step = (now: number) => {
      if (!on || ctx.closed.aborted) return;
      const gap = now - last;
      last = now;
      if (visible() && gap > 0) {
        // A phone that falls behind gets a coarser picture, not a jerky one.
        slow = gap > 40 ? slow + 1 : Math.max(0, slow - 0.2);
        if (slow > 8) { slow = 0; quick = Math.max(0.4, quick * 0.85); }
        const dt = Math.min(0.1, gap / 1000);
        minutes = Math.min(LAST, minutes + dt * PACE);
        flash[3] *= Math.exp(-dt / 0.13);
        const { towers } = stormAt(cape, kmh, minutes);
        const best = towers.reduce((a, b) => (b.w > a.w ? b : a));
        if (!calm && best.rain > 0.2 && best.w > 8 && flash[3] < 0.03 && rng() < dt * 1.3) {
          const at = [best.x / 1000 + rng() * 4 - 0.5, rng() * 3 - 2] as const;
          flash = [at[0], at[1], 3 + rng() * 6, 1.3];
          bolt = rng() < 0.5 ? { at, seed: Math.floor(rng() * 1e6) } : null;
        }
        const tell = now - told > 220;
        if (tell) told = now;
        paint(tell);
        if (over()) { on = false; show(); paint(); return; }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const stop = () => { on = false; show(); paint(); };
  go.addEventListener('click', () => {
    if (on) { stop(); return; }
    if (over()) minutes = 0;
    run();
  });
  look.addEventListener('click', () => {
    inside = !inside;
    look.setAttribute('aria-pressed', String(inside));
    look.textContent = inside ? 'See the whole' : 'See inside';
    if (calm) { open = inside ? 1 : 0; if (!on) paint(); return; }
    let last = performance.now();
    const slide = (now: number) => {
      if (ctx.closed.aborted) return;
      open = Math.max(0, Math.min(1, open + ((inside ? 1 : -1) * Math.min(60, Math.max(0, now - last))) / 450));
      last = now;
      if (!on) paint(open === 0 || open === 1);
      if (open !== (inside ? 1 : 0)) requestAnimationFrame(slide);
    };
    requestAnimationFrame(slide);
  });

  // ---- Walking round it, sideways; up and down still scrolls the page ----
  const turn = (by: number) => { heading = (heading + by + 360) % 360; if (!on) paint(open === 1); };
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  art.node.tabIndex = 0;
  art.node.setAttribute('role', 'group');
  art.node.setAttribute('aria-label', 'The storm. Left and right arrow keys walk round it.');
  let grip: number | null = null;
  let asked = 0;
  art.node.addEventListener('pointerdown', (e) => { grip = e.clientX; art.node.setPointerCapture?.(e.pointerId); });
  art.node.addEventListener('pointermove', (e) => {
    if (grip === null) return;
    asked += (e.clientX - grip) * 0.45;
    grip = e.clientX;
    requestAnimationFrame(() => { if (asked) { const by = asked; asked = 0; turn(by); } });
  });
  for (const end of ['pointerup', 'pointercancel']) art.node.addEventListener(end, () => { grip = null; });
  art.node.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    turn(e.key === 'ArrowLeft' ? -8 : 8);
  });

  const fuelS = slider('Fuel', 1000, 4000, 100, cape, (v) => `${v.toLocaleString('en-US')} J/kg`, (v) => { cape = v; show(); if (!on) paint(); }, 'parcel');
  const windS = slider('Wind change, ground to 6 km', 0, 100, 5, kmh, (v) => `${v} km/h`, (v) => { kmh = v; show(); if (!on) paint(); }, 'env');
  f.controls.append(el('div.fig-row', {}, go, look), fuelS.node, windS.node);
  show();
  paint();
  ctx.closed.addEventListener('abort', () => { on = false; clearTimeout(waiting); eye.close(); }, { once: true });
  return f.node;
});
