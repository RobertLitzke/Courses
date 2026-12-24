// Lesson 14, Where the beach comes from: the zigzag of swash and backwash
// that moves a pebble along the shore, and a drift cell from a feeder bluff to
// a spit, with a bulkhead the reader builds.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { smooth } from '../../../../models/diagram-art/src/lines';
import { Replay, Table } from 'sandtable/table';
import { laidDown, sandLapse, type SandLapse } from './sand';
import { COL, figure, guessFirst, pick, player, slider, toggles, type FigureFactory } from './kit';
import { hachures, INK, LOOK, type Pt } from './look';
import { box, contours, DASH, patch, rule } from './pieces';

const W = 400;

// ---- The zigzag (a still) ------------------------------------------------------------------------

/** What it is for: see how going up slantwise and coming straight down adds up to a walk along the shore. */
function swashStill(): { node: HTMLElement } {
  const H = 262;
  const s = LOOK.still(W, H);
  const { ink, soft, deep } = LOOK;
  const [orange, green, sea] = [deep(COL.flow), deep(COL.wind), deep(COL.salt)];
  const [shore, top] = [104, 176]; // the water's edge, and the top of the swash
  const parts: SVGElement[] = [
    box(0, 0, W, shore, COL.salt, { opacity: 0.12 }), box(0, 0, W, 72, COL.salt, { opacity: 0.1 }), box(0, 0, W, 36, COL.salt, { opacity: 0.1 }),
    box(0, shore, W, top + 8 - shore, COL.sediment, { opacity: 0.3 }), box(0, top + 8, W, H, COL.sediment, { opacity: 0.16 }),
    rule(0, shore, W, shore, sea, 1.6),
    ink(10, 22, 'sea', { color: sea }), ink(10, 201, 'dry beach'), soft(10, shore + 18, 'wet sand'),
    // Crests from the upper left; each travels square to its crest.
    ...Array.from({ length: 8 }, (_, k) => rule(-30 + k * 58, shore - 8, 22 + k * 58, shore - 66, green, 2, { opacity: 0.75, 'stroke-linecap': 'round' })),
    arrow(186, 34, 222, 66, green, 3), ink(392, 22, 'waves arrive at an angle', { anchor: 'end', color: green, edge: '#d3e0de' }),
  ];
  const pebble = (x: number) => svg('circle', { cx: x, cy: shore + 5, r: 5.4, fill: '#8b8f88', stroke: INK.ink, 'stroke-width': 1.3 });
  let x = 84;
  for (let k = 0; k < 4; k++) {
    const up = x + 46;
    parts.push(
      arrow(x + 3, shore + 10, up, top, orange, 2.6),
      rule(up, top, up, shore + 18, orange, 2.2, { 'stroke-dasharray': '5 4' }),
      svg('path', { d: `M${up - 5},${shore + 20}l5,-8l5,8z`, fill: orange }), pebble(x),
    );
    x = up;
  }
  parts.push(pebble(x),
    soft(276, shore + 26, 'one pebble,'), soft(276, shore + 41, 'four waves'),
    ink(84, 201, 'solid: swash, up the slope with the wave', { color: orange }),
    ink(84, 217, 'dashed: backwash, straight down', { color: orange }),
    arrow(84, 242, 268, 242, orange, 4), ink(278, 246, 'longshore drift', { as: 'title', color: orange }),
  );
  s.svg.append(...parts);
  return { node: s.node };
}

// ---- A drift cell ----------------------------------------------------------------------------------

/** Cells along the shore, from the up-drift end (0) to the spit (N - 1). */
export const N = 40;
/** The length of shore the model covers, metres. */
export const SHORE_M = 5000;
/** Where the feeder bluff runs, as fractions of the shore. */
export const BLUFF = [0.06, 0.55] as const;
/** Where the houses stand on a low bank down-drift. */
export const HOUSES = [0.6, 0.86] as const;
/** The bluff's height in metres, and the share of what falls that is sand and gravel. */
export const BLUFF_HEIGHT = 30;
export const SAND_SHARE = 0.5;
/** Drift the waves can carry at 45 degrees, cubic metres a year. */
export const CAPACITY = 8000;
/** Sand a cell holds when the waves carry it at full capacity, cubic metres. */
export const FULL = 8000;
/** Width of a full beach, metres. */
export const FULL_WIDTH = 40;
/** The bulkhead's length, as a fraction of the shore. */
export const WALL = 0.14;

/** What the waves can carry along the shore at `angle` degrees between crest and shore, cubic metres a year (CERC: sin 2θ). */
export function capacity(angle: number): number {
  return CAPACITY * Math.sin((2 * angle * Math.PI) / 180);
}

const centre = (i: number) => (i + 0.5) / N;
const inside = (x: number, r: readonly [number, number]) => x >= r[0] && x < r[1];

export interface Cell {
  angle: number;
  /** Bluff retreat, metres a year. */
  retreat: number;
  /** The bulkhead's middle, as a fraction of the shore, or null for none. */
  wall: number | null;
}

/** Whether cell i lies behind the bulkhead. */
export const walled = (c: Cell, i: number) => c.wall !== null && Math.abs(centre(i) - c.wall) < WALL / 2 && inside(centre(i), BLUFF);

/** Sand and gravel a cell's bluff gives the beach each year, cubic metres. */
export function supply(c: Cell, i: number): number {
  if (!inside(centre(i), BLUFF) || walled(c, i)) return 0;
  return BLUFF_HEIGHT * c.retreat * (SHORE_M / N) * SAND_SHARE;
}

/** The waves' carrying power at cell i: waves reflected off a wall scour harder. */
const power = (c: Cell, i: number) => capacity(c.angle) * (walled(c, i) ? 1.6 : 1);

/** Drift out of each cell, cubic metres a year, given the sand each holds. */
export function drift(c: Cell, v: readonly number[]): number[] {
  return v.map((vi, i) => power(c, i) * Math.min(1, vi / FULL));
}

/** The steady beach the cell settles to with no wall: each cell carries all the supply from up-drift. */
export function steady(c: Cell): number[] {
  const open = { ...c, wall: null };
  let q = 0;
  return Array.from({ length: N }, (_, i) => {
    q += supply(open, i);
    const p = power(open, i);
    return p > 0 && q < p ? (FULL * q) / p : FULL * 2;
  });
}

/** The beach `years` after the wall is built, from the steady beach without it. Also the spit's growth, metres. */
export function evolve(c: Cell, years: number, dt = 0.02): { v: number[]; spit: number; out: number } {
  let v = steady(c);
  let spit = 0;
  let out = 0;
  const steps = Math.round(years / dt);
  for (let s = 0; s < steps; s++) {
    const q = drift(c, v);
    v = v.map((vi, i) => Math.max(0, vi + dt * (supply(c, i) + (i > 0 ? q[i - 1] : 0) - q[i])));
    out = q[N - 1];
    spit += (dt * out) / SPIT_SECTION;
  }
  if (steps === 0) out = drift(c, v)[N - 1];
  return { v, spit, out };
}

/** Sand per metre of a spit's length, cubic metres: what it takes to build one more metre. */
export const SPIT_SECTION = 400;

/** Beach width in metres for the sand a cell holds. */
export const width = (v: number) => 6 + (FULL_WIDTH - 6) * Math.min(1.6, v / FULL);

/** The mean width of the beach in front of the houses. */
export function housesBeach(v: readonly number[]): number {
  const w = v.map(width).filter((_, i) => inside(centre(i), HOUSES));
  return w.reduce((a, b) => a + b, 0) / w.length;
}

// What it is for: work out that a wall on the bluff starves the beach further
// along: the waves carry as much away as before, and less arrives.
const cellFigure = figure(['starve'], (ctx, t) => {
  const H = 254;
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [orange, green, works, sand] = [COL.flow, COL.wind, COL.works, COL.sediment].map(deep);
  const [X0, X1] = [0, 336];
  const BACK = 188; // the back of the beach: the foot of the bluff
  const M = 1.5; // drawing units per meter of beach width
  const xs = (x: number) => X0 + x * (X1 - X0);
  let angle = 30;
  let retreat = 0.1;
  let wallOn = true;
  const wallAt = 0.32;
  let year = 0;
  const cell = (): Cell => ({ angle, retreat, wall: wallOn ? wallAt : null });
  const paint = () => {
    const c = cell();
    const before = steady({ ...c, wall: null });
    const now = evolve(c, year);
    const q = drift(c, now.v);
    // The water's edge, out from the back of the beach by the beach's width.
    const edge = (v: readonly number[]): Pt[] => {
      const pts = v.map((x, i) => [xs(centre(i)), BACK - width(x) * M] as Pt);
      return [[X0, pts[0][1]], ...pts, [X1, pts[N - 1][1]]];
    };
    const [shore, was] = [edge(now.v), edge(before)];
    const tip = shore[shore.length - 1][1];
    const long = 18 + Math.min(34, now.spit / 22);
    const spit: Pt[] = [[X1 - 2, tip], [X1 + long * 0.6, tip - long * 0.28], [X1 + long, tip - long * 0.1], [X1 + long + 5, tip + 7], [X1 + long - 5, tip + 6], [X1 + long * 0.6, tip + 1], [X1 + 10, tip + 20], [X1 - 2, tip + 26]];
    const out = (d: number) => [...shore.map(([x, y]) => [x, y - d] as Pt), [W, tip - d] as Pt, [W, 30] as Pt, [0, 30] as Pt];
    const a = (angle * Math.PI) / 180;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const crests: string[] = [];
    for (const cy of [50, 76]) for (let cx = 44 + (cy % 3) * 18; cx < W; cx += 76) crests.push(`M${(cx - 24 * ca).toFixed(1)},${(cy + 24 * sa).toFixed(1)}L${(cx + 24 * ca).toFixed(1)},${(cy - 24 * sa).toFixed(1)}`);
    const mid = Math.floor(0.73 * N);
    redraw(g,
      // The sea in flat steps, deeper offshore; the land behind.
      box(0, 30, W, BACK - 30, COL.salt, { opacity: 0.12 }), patch(out(20), COL.salt, 0.09), patch(out(46), COL.salt, 0.09),
      box(0, BACK, W, H - BACK, '#cfd8c6', { opacity: 0.75 }), patch([[X1, BACK], [W, BACK], [W, BACK - 6], [X1 + 14, tip + 24], [X1, tip + 24]], '#cfd8c6', 0.75),
      svg('path', { d: crests.join(''), stroke: green, 'stroke-width': 1.9, 'stroke-linecap': 'round', opacity: 0.8 }),
      arrow(16, 40, 16 + 30 * sa, 40 + 30 * ca, green, 2.6),
      // The beach and the spit.
      patch([...shore, [X1, BACK], [X0, BACK]], '#d9b985'), svg('path', { d: `${smooth(spit)}Z`, fill: '#d9b985', stroke: sand, 'stroke-width': 1.6 }),
      svg('path', { d: `M${shore.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`, fill: 'none', stroke: sand, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
      svg('path', { d: `M${was.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.4, ...DASH }),
      // The bluff: a firm edge with long hachures down to the beach, and a low bank with houses.
      rule(X0, BACK, W, BACK, INK.ink, 1.2),
      rule(xs(BLUFF[0]), BACK + 20, xs(BLUFF[1]), BACK + 20, INK.ink, 1.6), hachures(() => BACK, xs(BLUFF[0]), xs(BLUFF[1]), { every: 4.5, long: 26 }),
      ...Array.from({ length: 4 }, (_, k) => { const hx = xs(HOUSES[0] + 0.035 + k * 0.065); return svg('path', { d: `M${hx - 7},${BACK + 24}v-9l7,-7l7,7v9z`, fill: INK.soft }); }),
      ...(c.wall !== null ? [box(xs(c.wall - WALL / 2), BACK - 4, xs(WALL), 8, COL.works, { stroke: '#ffffff', 'stroke-width': 1 }), ink(xs(c.wall), BACK + 52, 'bulkhead', { anchor: 'middle', color: works })] : []),
      ink(xs(c.wall === null ? (BLUFF[0] + BLUFF[1]) / 2 : BLUFF[0]), BACK + 36, 'feeder bluff', { anchor: c.wall === null ? 'middle' : 'start' }),
      ink(xs((HOUSES[0] + HOUSES[1]) / 2), BACK + 40, 'houses', { anchor: 'middle' }), soft(xs((HOUSES[0] + HOUSES[1]) / 2), BACK + 55, 'on a low bank', { anchor: 'middle' }),
      ink(394, tip - long * 0.28 - 10, 'spit', { anchor: 'end', color: sand, edge: '#dbe7e4' }),
      // How wide the beach is in front of the houses.
      rule(xs(centre(mid)), BACK - width(now.v[mid]) * M + 2, xs(centre(mid)), BACK - 1, INK.ink, 1.4), ink(xs(centre(mid)) + 5, BACK - 7, `${Math.round(housesBeach(now.v))} m`),
      // Drift along the beach, as thick as what it carries.
      ...[0.12, 0.42, 0.88].flatMap((x) => { const qq = q[Math.min(N - 1, Math.floor(x * N))]; const y = shore[Math.floor(x * N) + 1][1] - 13; return qq > 50 ? [arrow(xs(x) - 24, y, xs(x) + 24, y, orange, 1.4 + Math.min(5, qq / 1100))] : []; }),
      ink(12, 21, year === 0 ? 'At the start' : `${year} year${year === 1 ? '' : 's'} later`, { as: 'title' }),
      ink(392, 21, `drift past the houses: ${(Math.round(q[Math.floor(0.75 * N)] / 100) * 100).toLocaleString('en-US')} m³ a year`, { anchor: 'end', color: orange }),
      soft(392, H - 6, 'dashed: before', { anchor: 'end' }),
    );
    if (!open()) return;
    const wasW = housesBeach(before);
    const nowW = housesBeach(now.v);
    const cap = capacity(angle);
    f.readout.textContent = angle < 2
      ? 'Waves arriving head-on move sand up and down the beach but not along it. No drift: the spit gets nothing.'
      : nowW < wasW * 0.92
        ? `The beach in front of the houses is ${nowW.toFixed(0)} m wide, down from ${wasW.toFixed(0)} m. The waves still carry sand away, but less arrives from the bluff.`
        : supply({ angle, retreat, wall: null }, Math.floor(0.3 * N)) * (BLUFF[1] - BLUFF[0]) * N > cap
          ? `The bluff gives more than the waves can carry (${(Math.round(cap / 100) * 100).toLocaleString('en-US')} m³ a year at this angle), so sand piles up along the beach.`
          : `The beach in front of the houses is ${nowW.toFixed(0)} m wide. Everything the bluff gives travels along it to the spit, which grows ${(now.out / SPIT_SECTION).toFixed(0)} m a year.`;
    if (c.wall !== null && nowW < wasW * 0.85) t.done();
  };
  const tg = toggles(['Bulkhead'], [wallOn], (on) => { wallOn = on[0]; paint(); });
  const ang = slider('Wave angle', 0, 80, 1, angle, (v) => `${v}°`, (v) => { angle = v; paint(); }, 'wind');
  const sup = slider('Bluff retreat', 0.02, 0.3, 0.01, retreat, (v) => `${Math.round(v * 100)} cm a year`, (v) => { retreat = v; paint(); }, 'sediment');
  const yr = slider('Years', 0, 30, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'sediment');
  const play = player(yr, ctx, { seconds: 8 });
  const row = document.createElement('div');
  row.className = 'fig-row';
  row.append(yr.node, play.node);
  f.controls.append(row, tg.node, ang.node, sup.node);
  const open = guessFirst(t, f, {
    ask: 'A bulkhead is built at the foot of the bluff. Over the years, what happens to the beach down-drift, in front of the houses?',
    options: ['It narrows', 'It widens', 'It stays the same'],
    answer: 0,
    sliders: [yr, ang, sup],
    buttons: tg.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A drift cell on the sand table --------------------------------------------------------------

/** A straight coast of feeder bluffs between two sheltered bays, waves coming in at an angle (a model). */
export const COAST = { nx: 96, ny: 64, west: 22, east: 74, shore: 24, end: 120 } as const;
export const coastShore = (i: number) => (i < COAST.west ? COAST.shore - (COAST.west - i) * 0.9 : i > COAST.east ? COAST.shore - (i - COAST.east) * 0.9 : COAST.shore);
export function coastBed(i: number, j: number): number {
  const s = coastShore(i);
  if (j < s) return Math.min(1.4, 0.2 + (s - j) * 0.35);
  const bay = i < COAST.west ? COAST.west - i : i > COAST.east ? i - COAST.east : 0;
  return -0.05 - Math.min(2, (j - s) * 0.08) - Math.min(1, bay * 0.05);
}

export type WavesFrom = 'west' | 'east';

export function coastTable(from: WavesFrom): Table {
  const { nx, ny } = COAST;
  const t = new Table({
    nx, ny, bed: coastBed,
    sea: (_i, j) => j === ny - 1,
    // The bluffs are loose glacial sand and gravel; the sea floor is harder.
    erodibility: (i, j) => (j >= coastShore(i) ? 0.15 : 1),
    params: { waves: 0.6, surf: 0.5, driftTo: [from === 'west' ? 1 : -1, 0], drift: 1.2, cliff: 0.15, carry: 0.6, pickUp: 0.5, settle: 1, start: 0.1, swash: 2 },
  });
  // The bays are sheltered: the waves reach only their mouths.
  t.waveOn = new Float32Array(nx * ny).map((_, k) => {
    const i = k % nx;
    const j = Math.floor(k / nx);
    return (i > COAST.east || i < COAST.west) && j < COAST.shore ? Math.max(0, 1 - (COAST.shore - j) / 4) : 1;
  });
  return t;
}

/** Sand laid down in each bay so far. */
export function bays(t: Table): { west: number; east: number } {
  return { west: laidDown(t, (i) => i < COAST.west), east: laidDown(t, (i) => i > COAST.east) };
}

export function coastRun(from: WavesFrom, to: number = COAST.end): { west: number; east: number } {
  return bays(new Replay(() => coastTable(from), { every: 1000 }).to(to));
}

/** The coast's contour lines, traced once. */
let COAST_LINES = '';

// What it is for: find that the sand the waves cut from the bluffs ends up at
// the down-drift end, whichever side the waves come from.
export const coastFigure = figure(['downdrift'], (ctx, t) => {
  let from: WavesFrom = 'west';
  let open = false;
  const marks = svg('g');
  let lapse: SandLapse;
  const paint = (tb: Table) => {
    const v = lapse.view;
    const { west, east } = bays(tb);
    const dir = from === 'west' ? 1 : -1;
    const sy = v.xy(0, COAST.shore + 7)[1];
    // Crests square to the waves' travel, which is up the page and slanting downdrift.
    const [tx, ty] = [dir * 0.45, -1];
    const crest = (cx: number, cy: number) => svg('line', { x1: cx - 24, y1: cy - 24 * tx, x2: cx + 24, y2: cy + 24 * tx, stroke: '#ffffff', 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.92 });
    const { ink, soft } = LOOK;
    const white = { color: '#ffffff', edge: COL.salt };
    const plate = 'rgba(246, 250, 245, 0.88)';
    // The bluffs' first edge, and bars that count the sand in each bay.
    const first = Array.from({ length: COAST.nx }, (_, i) => v.xy(i, coastShore(i)) as unknown as Pt);
    const bar = (x: number, sand: number, name: string) => [
      box(x - 27, 8, 54, 84, LOOK.paper[0], { rx: 4, opacity: 0.94 }), box(x - 14, 70 - Math.min(56, sand * 1.1), 28, Math.min(56, sand * 1.1), COL.sediment), rule(x - 19, 70, x + 19, 70), ink(x, 85, name, { anchor: 'middle' }),
    ];
    redraw(marks,
      svg('path', { d: COAST_LINES ||= contours(COAST.nx, COAST.ny, coastBed, [0.6, 1.0], v.xy), fill: 'none', stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.25 }),
      svg('path', { d: `M${first.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: 0.75 }),
      ...[0, 1, 2, 3].map((n) => crest((from === 'west' ? 96 : 304) + n * 20 * tx, v.h - 36 + n * 20 * ty)),
      ink(from === 'west' ? 10 : v.w - 10, v.h - 9, `waves from the ${from}`, { anchor: from === 'west' ? 'start' : 'end', ...white }),
      ...(open ? [arrow(v.w / 2 - dir * 62, sy, v.w / 2 + dir * 62, sy, '#ffffff', 6), arrow(v.w / 2 - dir * 60, sy, v.w / 2 + dir * 60, sy, COL.flow, 3.6), ink(v.w / 2, sy + 20, 'drift', { anchor: 'middle', ...white })] : []),
      ink(v.w / 2, 26, 'feeder bluffs', { as: 'title', anchor: 'middle', edge: plate }),
      soft(v.w / 2, v.xy(0, COAST.shore)[1] - 20, 'dashed: the first shoreline', { anchor: 'middle', edge: plate }),
      ...(open ? [...bar(34, west, 'west bay'), ...bar(v.w - 34, east, 'east bay')] : [ink(30, v.xy(0, 9)[1], 'bay', { anchor: 'middle', ...white }), ink(v.w - 30, v.xy(0, 9)[1], 'bay', { anchor: 'middle', ...white })]),
    );
    if (!open) return;
    const now = lapse.now();
    const ends = west + east;
    lapse.readout.textContent = now < 2
      ? `Waves from the ${from} wear at the bluffs and wash their sand along the shore. Press Play.`
      : ends < 3
        ? 'The waves cut into the foot of the bluffs, and a beach of their sand and gravel forms along the shore.'
        : `Sand laid down at the ${from === 'west' ? 'east' : 'west'} end so far: ${Math.round((Math.max(west, east) / ends) * 100)}% of what reached either bay. It builds out across the bay mouth as a bar, the start of a spit.`;
    if (now >= COAST.end - 0.5 && t.goal === 'downdrift') t.done();
  };
  lapse = sandLapse(ctx, {
    make: () => coastTable(from),
    end: COAST.end,
    lines: 3,
    show: (x) => `${Math.round(x)}`,
    paint: (tb) => paint(tb),
    heights: [0, 1.4],
  });
  lapse.view.overlay.append(marks);
  const which = pick(['Waves from the west', 'Waves from the east'], 0, (i) => {
    from = i === 0 ? 'west' : 'east';
    lapse.restart();
  });
  lapse.controls.append(which.node);
  guessFirst(t, { controls: lapse.controls, readout: lapse.readout }, {
    ask: 'Waves come in from the west, at an angle to the shore, day after day. Where does the sand from the bluffs end up?',
    options: ['Spread evenly along the beach', 'Piled up at the east end', 'Carried out to deep water'],
    answer: 1,
    sliders: [lapse.time],
    buttons: which.buttons,
    after: () => {
      open = true;
      lapse.draw();
    },
  });
  lapse.draw();
  return lapse.node;
});

export const figures: Record<string, FigureFactory> = {
  'beach-swash': swashStill,
  'beach-cell': cellFigure,
  'beach-table': coastFigure,
};
