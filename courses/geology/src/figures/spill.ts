// Lessons F1, The scablands: a flood that spills out of its valley across low
// divides, and a waterfall that cuts back through basalt.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { frame, slider as logSlider } from 'didactics/figure';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { CREAM, span, words } from '../../../../models/diagram-art/src/type';
import { H as FALLS_H, lipAt, M, paintCataract, START, TOP, W as FALLS_W } from './cataract-art';
import { COL, figure, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { along, FILL, measure } from './pieces';

const W = 400;

/** Depth of water in a valley like the Spokane's for a flow of `q` cubic meters a second (a rough rating curve). */
export const floodDepth = (q: number) => 3 * (q / 1000) ** 0.42;
/** Heights of the divides between the river's valley and each channel beyond, meters above the valley floor, west to east. */
export const DIVIDES = [35, 70, 105, 140] as const;

// What it is for: working out that a flood spills into the next valley only once
// it stands higher than the divide between them, and that no ordinary river
// comes near that. So each divide has its height, and a line keeps the biggest
// flood on the Mississippi to compare with.
export const spillFigure = figure(['spilled'], (_ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'A cross-section of a plateau with a river valley on the left and four shallower valleys beyond it, separated by divides of 35, 70, 105 and 140 meters. The flood fills the river valley, and once it stands higher than a divide it pours into the next valley.');
  let q = 5000;
  let isOpen: () => boolean = () => false;
  /** A flow to two figures, as rough as the model is. */
  const flow = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} million m³/s` : `${Number(v.toPrecision(2)).toLocaleString('en-US')} m³/s`);
  const base = 200; // the river valley's floor
  const U = 0.8; // px per meter
  const xs = [48, 128, 206, 284, 360];
  const floors = [0, 10, 25, 30, 45];
  const crest = (k: number) => (xs[k] + xs[k + 1]) / 2;
  const up = (m: number) => base - m * U;
  const land = [`M0,${H}`, `L0,${up(172)}`, `C16,${up(168)} 20,${up(20)} 34,${up(0)}`];
  xs.forEach((x, k) => {
    const [l, r] = [x - 14, x + 14];
    if (k) land.push(`C${crest(k - 1) + 20},${up(DIVIDES[k - 1])} ${l - 5},${up(floors[k] + 6)} ${l},${up(floors[k])}`);
    land.push(`L${r},${up(floors[k])}`);
    if (k < DIVIDES.length) land.push(`C${r + 5},${up(floors[k] + 6)} ${crest(k) - 20},${up(DIVIDES[k])} ${crest(k)},${up(DIVIDES[k])}`);
  });
  land.push(`C382,${up(60)} 386,${up(168)} ${W},${up(172)}`, `L${W},${H}`, 'Z');
  /** Flat-lying basalt, flow over flow, for the land's outline to cut. */
  const clip = 'spill-land';
  const rock = svg('g', { 'clip-path': `url(#${clip})` });
  for (let k = 0; k < 9; k++) rock.append(bed(along((x) => 52 + k * 24 + 1.5 * Math.sin(x / 40 + k * 2), -5, W + 5, 15), [[-5, 90 + k * 24], [W + 5, 90 + k * 24]], k % 2 ? '#746a6b' : '#857a78', k + 11, 0.6));
  f.svg.append(svg('defs', {}, svg('clipPath', { id: clip }, svg('path', { d: land.join(' ') }))));
  f.svg.insertBefore(rock, g);
  const water = svg('g');
  f.svg.insertBefore(water, rock);
  const BLUE = LOOK.deep(COL.water);
  const plate = (x: number, y: number, text: string) => LOOK.ink(x, y, text, { anchor: 'middle', color: '#fff8ea' });
  const paint = () => {
    const d = floodDepth(q);
    const open = DIVIDES.filter((_h, k) => DIVIDES.slice(0, k + 1).every((x) => d > x)).length;
    const wet: SVGElement[] = [];
    // Water first; the land laid over it gives it its shape. A valley holds water once every divide before it is under.
    for (let k = 0; k <= open; k++) {
      const x0 = k ? crest(k - 1) : 0;
      const x1 = k < DIVIDES.length ? crest(k) : W;
      wet.push(svg('rect', { x: x0, y: up(d), width: x1 - x0 + 0.5, height: d * U + 4, fill: FILL.water }), line(x0, up(d), x1, up(d), BLUE, 2.4));
    }
    redraw(water, ...wet);
    const was = floodDepth(70_000);
    redraw(g,
      svg('path', { d: land.join(' '), fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      LOOK.ink(12, 24, `${Math.round(d)} m deep`, { as: 'title' }),
      isOpen() && d > was + 8 ? LOOK.cream(12, base + 50, `dashed: Mississippi, ${Math.round(was)} m`) : null,
      LOOK.ink(W - 12, 24, `${open + 1} of 5 valleys filled`, { anchor: 'end', color: open ? BLUE : INK }),
      ...DIVIDES.map((h, k) => LOOK.ink(crest(k), up(h) - 9, `${h} m`, { anchor: 'middle', edge: d > h && k < open ? FILL.water : LOOK.paper[0] })),
      measure(xs[0], base, up(d), INK),
      isOpen() && d > was + 8 ? line(24, up(was), 74, up(was), INK, 1.8, { 'stroke-dasharray': '4 3' }) : null,
      plate(xs[0], base + 28, 'river valley'), plate((xs[1] + xs[4]) / 2, base + 28, 'shallower valleys beyond it'),
      LOOK.soft(W - 12, base + 50, 'heights from the valley floor', { anchor: 'end', color: '#f0e3cf' }),
    );
    if (!isOpen()) return;
    f.readout.textContent = open === 0
      ? `${flow(q)} fills the valley about ${Math.round(d)} m deep. The water stays in its valley, as every river ever measured would.`
      : `${flow(q)} fills the valley about ${Math.round(d)} m deep. It pours over ${open === 1 ? 'the lowest divide' : `${open} divides`} into the next valley${open > 1 ? 's' : ''}, so ${open + 1} channels carry water at once, splitting and rejoining around islands of higher ground.`;
    if (open >= 2 && t.goal === 'spilled') t.done();
  };
  const qs = logSlider('Flow', { value: q, min: 1000, max: 20_000_000, scale: 'log', show: flow, onInput: (v) => { q = v; paint(); }, color: COL.water });
  isOpen = guessFirst(t, f, {
    ask: 'The Mississippi’s biggest recorded flood carried about 70,000 cubic metres of water a second. On this plateau, would a flood that size escape from the river’s valley into the next one? Guess first.',
    options: ['Yes, over the lowest divide', 'No, it would stay in its valley'],
    answer: 1,
    sliders: [qs],
    // Show the flood the question asked about.
    after: () => { q = 70_000; qs.set(q); paint(); },
  });
  f.controls.append(qs.node);
  paint();
  return f.node;
});

/** How fast a cataract cuts back through jointed basalt, km a day, under water `depth` metres deep at its lip. */
export const retreatRate = (depth: number) => Math.max(0, (depth - 10) / 90) * 0.35;

export const cataractFigure = figure(['retreated'], (ctx, t) => {
  /** Kilometers upstream of where the falls began, named every five. */
  const ruler = () => Array.from({ length: 11 }, (_, i) => i).flatMap((i) => [
    svg('line', { x1: lipAt(i), y1: 284, x2: lipAt(i), y2: i % 5 ? 289 : 293, stroke: CREAM, 'stroke-width': 1, opacity: 0.7 }),
    i === 5 || i === 10 ? words(lipAt(i), 306, `${i} km`, { as: 'note', anchor: 'middle' }) : null,
  ]);
  let depth = 60;
  let days = 0;
  let run = 0;
  const done = { km: 0 };
  const at = () => retreatRate(depth) * days;
  const art: Stage = stage(FALLS_W, FALLS_H, (c) => paintCataract(c, art, { depth, km: at(), run, tearing: depth > 10 }));
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'A coulee at dusk, cut open along its floor to show layers of columnar basalt, with a waterfall where the flood drops over a cliff. As flood time passes, columns of basalt are torn from the cliff and the waterfall moves upstream, leaving a deeper canyon behind it.');
  const paint = () => {
    const km = at();
    done.km = Math.max(done.km, km);
    const lip = lipAt(km);
    const surface = TOP - depth * M;
    redraw(g,
      words(14, 34, `${km.toFixed(1)} km`, { as: 'figure' }),
      words(15, 54, `cut back in ${days} ${days === 1 ? 'day' : 'days'} of flood`),
      // The water's depth, on the water.
      depth >= 4 ? span(16, surface + 2, 16, TOP - 1) : null,
      depth === 0 ? words(14, TOP - 8, 'no water')
        : depth < 22 ? words(14, surface - 7, `${depth} m deep`)
          : words(25, (surface + TOP) / 2 + 5, `${depth} m deep`),
      // How far the falls have come, measured on a ruler in the dark rock under them.
      ...ruler(),
      km > 0.05 ? svg('rect', { x: lip, y: 284, width: START - lip, height: 5, rx: 1.5, fill: '#ffd28a' }) : null,
      svg('line', { x1: START, y1: 257, x2: START, y2: 293, stroke: CREAM, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      km > 0.05 ? svg('line', { x1: lip, y1: 257, x2: lip, y2: 293, stroke: CREAM, 'stroke-width': 1.3, 'stroke-linecap': 'round' }) : null,
      km >= 0.3 ? words(km < 6.5 ? lip - 7 : (lip + START) / 2, km < 6.5 ? 279 : 277, `${km.toFixed(1)} km of new canyon`, { anchor: km < 6.5 ? 'end' : 'middle' }) : null,
      words(388, 322, 'falls began here', { as: 'note', anchor: 'end' }),
    );
    art.paint();
    f.readout.textContent = depth === 0
      ? 'With no water going over it the cliff stays put, as Dry Falls has for 15,000 years.'
      : depth <= 10
      ? `Water ${depth} m deep at the lip is too weak to tear blocks out of the basalt. The cliff stays put however long it runs, as Dry Falls has for 15,000 years.`
      : `Water ${depth} m deep pours over the lip and swirls at its foot. It pries apart the basalt along the cracks between its columns and carries the blocks away, so the cliff falls back upstream about ${(retreatRate(depth)).toFixed(2)} km a day.`;
    if (done.km >= 5 && t.goal === 'retreated') t.done();
  };
  const water = stir(art.node, ctx, (dt) => { run += dt * (60 + depth * 1.6); art.flow(); });
  const ds = slider('Water depth at the lip', 0, 100, 1, depth, (v) => `${v} m`, (v) => { depth = v; paint(); water.wake(); }, 'water');
  const ts = slider('Days of flood', 0, 30, 1, 0, (v) => `${v}`, (v) => { days = v; paint(); water.wake(); }, 'old');
  f.controls.append(ds.node, player(ts, ctx, { seconds: 10 }).node, ts.node);
  paint();
  return f.node;
});

