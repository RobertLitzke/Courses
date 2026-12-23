// Lesson 14, A river that cuts through a mountain: a fall in base level working
// its way upstream as a knickpoint, and the river and ridge on a sand table.
// The race between the two is in race.ts.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { Replay, Table } from 'sandtable/table';
import { sandLapse, type SandLapse } from 'sandtable/lapse';
import { axes } from '../../../../models/diagram-art/src/axes';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow, FILL, said } from './pieces';

const W = 400;

// ---- Base level and a knickpoint --------------------------------------------------------

const L = 60; // km of river, mouth to source
const HEAD = 600; // m, height of the source above the old base level
/** The river's old graded profile: concave, steep near the source. */
const graded = (x: number) => HEAD * (x / L) ** 1.8;
/** How fast the knickpoint climbs, km per thousand years, at distance x from the mouth: slower as the river shrinks upstream. */
const climbRate = (x: number) => 0.9 * Math.max(0.03, 1 - x / L) ** 0.85;

/** Where the knickpoint is after `kyr` thousand years, km from the mouth. */
export function knickAt(kyr: number): number {
  let x = 0;
  const dt = 0.1;
  for (let s = 0; s < kyr; s += dt) x = Math.min(L, x + climbRate(x) * dt);
  return x;
}

// What it is for: seeing that a lower sea is felt first at the mouth, and that
// the news travels upstream as a step in the river's bed.
export const knickFigure = figure(['knick'], (ctx, t) => {
  const f = LOOK.frame(W, 300, 4);
  f.svg.setAttribute('aria-label', 'The long profile of a river from its source on the left down to the sea on the right. When the sea falls, a step forms at the mouth and climbs upstream; below it the river has cut down, above it nothing has changed. A dashed line keeps the river as it was.');
  const g = svg('g');
  let drop = 0;
  let kyr = 0;
  const FOOT = 250;
  const a = axes(LOOK, {
    x: 44, y: 34, w: 318, h: FOOT - 34,
    across: { from: L, to: 0, marks: [60, 40, 20, [0, 'mouth']], name: 'km from the mouth' },
    up: { from: -200, to: 640, marks: [0, 200, 400, 600], name: 'height of the river’s bed, m' },
  });
  const [BLUE, RED] = [LOOK.deep(COL.water), LOOK.deep(COL.heat)];
  f.svg.append(...a.ground, g);
  const paint = () => {
    const xk = drop > 0 ? knickAt(kyr) : 0;
    const old: P[] = [];
    const now: P[] = [];
    for (let x = L; x >= 0; x -= 0.5) {
      old.push([a.X(x), a.Y(graded(x))]);
      now.push([a.X(x), a.Y(graded(x) - (x < xk ? drop : 0))]);
    }
    const [mx, sea] = [a.X(0), a.Y(-drop)];
    const step = drop > 0 && xk > 0.5 && xk < L;
    const kx = a.X(xk);
    const top = a.Y(graded(xk));
    const low = xk > 38;
    redraw(g,
      bed(now, [[a.X(L), FOOT], [mx, FOOT]], '#c0a47c', 4),
      svg('rect', { x: mx, y: sea, width: W - mx, height: FOOT - sea, fill: FILL.water }), line(mx, sea, W, sea, BLUE, 1.6),
      drop > 0 ? line(mx, a.Y(0), W, a.Y(0), BLUE, 1.2, { 'stroke-dasharray': '4 4' }) : null,
      drop > 0 ? svg('polyline', { points: said(old), fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }) : null,
      svg('polyline', { points: said(now), fill: 'none', stroke: BLUE, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
      LOOK.ink(396, a.Y(0) - 7, drop ? 'sea before' : 'sea: base level', { anchor: 'end', color: BLUE }),
      drop > 0 ? LOOK.ink(396, sea + 16, `▼ ${drop} m`, { anchor: 'end', color: BLUE }) : null,
      ...(step ? [
        line(kx, top, kx, a.Y(graded(xk) - drop), RED, 4),
        arrow(kx - 8, (top + a.Y(graded(xk) - drop)) / 2 + 9, kx - 38, (top + a.Y(graded(xk) - drop)) / 2 + (low ? -6 : 1), RED, 2.6),
        LOOK.ink(kx + 4, top - 28, 'knickpoint', { as: 'title', color: RED }),
        LOOK.soft(kx + 4, top - 13, 'a waterfall or rapids', { color: INK }),
        // How far the news has come.
        line(kx, FOOT - 14, mx, FOOT - 14, INK, 1.4), line(kx, FOOT - 18, kx, FOOT - 10, INK, 1.4), line(mx, FOOT - 18, mx, FOOT - 10, INK, 1.4),
        xk < 34 ? LOOK.ink(kx - 8, FOOT - 10, `${xk.toFixed(0)} km in ${kyr},000 years`, { anchor: 'end' }) : LOOK.ink(kx + 6, FOOT - 19, `${xk.toFixed(0)} km in ${kyr},000 years`),
      ] : []),
      LOOK.ink(a.X(L) + 8, a.Y(HEAD) + 78, 'source'),
    );
    f.readout.textContent = drop === 0
      ? 'A river graded to its base level: the level of the lake or sea it flows into, below which it cannot cut. Lower the base level.'
      : kyr === 0
        ? `Base level has dropped ${drop} m. Only the very mouth feels it yet. Move time forward.`
        : xk >= L
          ? `After ${kyr} thousand years the step has climbed all the way to the source: the whole river now runs ${drop} m lower.`
          : `After ${kyr} thousand years the step has climbed ${xk.toFixed(1)} km upstream. Below it the river has cut down ${drop} m; above it, the river does not yet know base level fell. It climbs more slowly as the river gets smaller.`;
    if (drop > 0 && xk >= L * 0.4 && t.goal === 'knick') t.done();
  };
  const ds = slider('Fall in base level', 0, 120, 5, 0, (v) => `${v} m`, (v) => { drop = v; paint(); }, 'water');
  const ts = slider('Time since', 0, 150, 1, 0, (v) => `${v} thousand years`, (v) => { kyr = v; paint(); }, 'old');
  f.controls.append(ds.node, player(ts, ctx).node, ts.node);
  paint();
  return f.node;
});

// ---- Powell's saw on the sand table --------------------------------------------------------

/** A plain sloping down the page with a river in a shallow valley, the land lower to the east, and a ridge rising across it (a model, sped up). */
export const SAW = { nx: 96, ny: 64, row: 32, end: 76, stop: 150, slow: 0.004, fast: 0.012 } as const;
const sawBase = (j: number) => 1.6 - j * 0.025;
export function sawBed(i: number, j: number): number {
  return sawBase(j) + 0.008 * (48 - i) + 0.01 * Math.max(0, 48 - i) - 0.25 * Math.exp(-(((i - 48) / 3) ** 2)) + 0.008 * Math.sin(i * 0.7 + j * 0.3);
}
/** How much of the uplift each cell takes: a ridge across the page that ends at column `SAW.end`. */
export const sawRise = (i: number, j: number) =>
  Math.exp(-(((j - SAW.row) / 4) ** 2)) * (i < SAW.end ? 1 : Math.max(0, 1 - (i - SAW.end) / 4)) * (i < 8 ? i / 8 : 1);

export function sawTable(uplift: number): Table {
  const t = new Table({
    nx: SAW.nx, ny: SAW.ny, bed: sawBed, rises: sawRise,
    edges: { bottom: 'open' },
    params: { uplift, drag: 0.15, carry: 0.8, pickUp: 0.6, settle: 1, start: 0.1 },
  });
  t.sources.push({ k: t.k(48, 0), flow: 0.8 });
  return t;
}

/** Water crossing a line below the ridge: through the ridge, or around its eastern end. */
export function sawFlow(t: Table): { through: number; around: number } {
  let through = 0;
  let around = 0;
  const j = SAW.row + 6;
  for (let i = 0; i < t.nx; i++) {
    const k = t.k(i, j);
    const q = t.fb[k] - t.ft[k + t.nx];
    if (i < SAW.end) through += q;
    else around += q;
  }
  return { through, around };
}

export function sawRun(uplift: number, to: number = SAW.stop): { through: number; around: number; lake: number; cut: number } {
  const t = new Replay(() => sawTable(uplift), { every: 1000 }).to(to);
  let lake = 0;
  for (let k = 0; k < t.n; k++) if (Math.floor(k / t.nx) < SAW.row && t.h[k] > 0.15) lake++;
  const g = t.k(48, SAW.row);
  return { ...sawFlow(t), lake, cut: t.z0[g] - t.z[g] };
}

// What it is for: watching the same race run by itself: the water finds its own
// way through the ridge, or round it.
export const sawFigure = figure(['through', 'around'], (ctx, t) => {
  let uplift: number = t.goal === 'around' ? SAW.fast : SAW.slow;
  const marks = svg('g');
  let lapse: SandLapse;
  const paint = (tb: Table) => {
    const v = lapse.view;
    const now = lapse.now();
    const rose = uplift * tb.t * sawRise(30, SAW.row);
    const gap = tb.k(48, SAW.row);
    const cut = tb.z0[gap] - tb.z[gap];
    const { through, around } = sawFlow(tb);
    const [rx, ry] = v.xy(14, SAW.row);
    redraw(marks,
      words(v.w / 2 + 12, 18, 'the river'),
      rose > 0.2 ? words(rx, ry + 4, 'the ridge') : null,
      words(v.w - 8, v.h - 10, 'lower ground', { anchor: 'end', as: 'note' }),
    );
    lapse.readout.textContent = now < 2
      ? 'A river runs down a plain in a shallow valley. A ridge is about to rise across its path. Press Play.'
      : rose < 0.15
        ? 'The ridge begins to rise across the river.'
        : through > 0.3 && cut > 0.5 * rose
          ? `The river saws down as fast as the ridge rises: it keeps its course and cuts a gorge through the ridge.`
          : around > 0.02
            ? 'The ridge rose faster than the river could cut. A lake fills behind it, spills over the low ground to the east, and the river goes around the ridge\'s end.'
            : 'The ridge is rising faster than the river can cut. The water ponds behind it in a lake that keeps rising.';
    if (now >= SAW.stop - 0.5) {
      if (t.goal === 'through' && uplift === SAW.slow) t.done();
      if (t.goal === 'around' && uplift === SAW.fast) t.done();
    }
  };
  lapse = sandLapse(ctx, {
    slider: (label, min, max, step, value, show, onInput) => slider(label, min, max, step, value, show, onInput, 'water'),
    colors: { low: '#d9c49a', high: '#5f4a3a', sand: COL.sand, water: COL.water, salt: COL.pressure, works: COL.rose },
    make: () => sawTable(uplift),
    end: SAW.stop,
    lines: 3,
    show: (x) => `${Math.round(x)}`,
    paint: (tb) => paint(tb),
    heights: [-0.5, 3],
  });
  lapse.view.overlay.append(marks);
  const rate = slider('Uplift', {
    steps: [SAW.slow, SAW.fast],
    value: uplift,
    show: (u) => (u === SAW.slow ? 'slow' : 'three times faster'),
    onInput: (u) => {
      uplift = u;
      lapse.restart();
    },
    color: 'mud',
  });
  lapse.controls.append(rate.node);
  lapse.draw();
  return lapse.node;
});
