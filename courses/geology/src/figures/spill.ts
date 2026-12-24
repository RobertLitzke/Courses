// Lessons F1, The scablands: the height of a flood read from the loess it left, and a waterfall that cuts back through basalt.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { CREAM, span, words } from '../../../../models/diagram-art/src/type';
import { H as FALLS_H, lipAt, M, paintCataract, START, TOP, W as FALLS_W } from './cataract-art';
import { COL, figure, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { along, FILL } from './pieces';

const W = 400;

/** Heights of the divides between the river's valley and each channel beyond, meters above the valley floor, west to east. */
export const DIVIDES = [35, 70, 105, 140] as const;
/** The floor of each valley, the river's first. */
export const FLOORS = [0, 10, 25, 30, 45] as const;
/** How high the flood stood: below this the loess is gone. */
export const MARK = 115;
/** Each valley's width, m; how steeply the plateau falls to the southwest; and Manning's roughness for a rocky bed. */
const WIDE = 1500, FALL = 0.002, ROUGH = 0.04;
/** The channels that hold water when it stands `level` meters above the river: a valley fills once every divide before it is under. */
export const channels = (level: number) => (level > 0 ? 1 + DIVIDES.filter((_h, k) => DIVIDES.slice(0, k + 1).every((x) => level > x)).length : 0);
/** What it takes to hold the water that high, cubic meters a second, by Manning's equation in each channel. */
export const flowFor = (level: number) => FLOORS.slice(0, channels(level)).reduce<number>((sum, floor) => sum + (WIDE * Math.sqrt(FALL) * (level - floor) ** (5 / 3)) / ROUGH, 0);
/** The same for one valley, turned round: how deep a river of `q` stands in it. */
export const depthOf = (q: number) => ((q * ROUGH) / (WIDE * Math.sqrt(FALL))) ** 0.6;
/** The Mississippi's greatest recorded flood, 1927, and all the world's rivers together, cubic meters a second. */
const MISSISSIPPI = 70_000, RIVERS = 1.2e6;

// What it is for: Bretz's own reasoning, from the marks to the flood. The loess
// is gone from three divides and trimmed to one height on the fourth, so the
// water stood at that height in every valley at once; then the flow that takes
// is beyond any river. The reader finds the level from the marks alone, and the
// figure does the sum.
export const spillFigure = figure(['spilled'], (_ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'A cross-section of the plateau today: a river valley on the left and four shallower valleys beyond it. Pale loess covers the ground high up. It is gone from the three lower divides, which are bare rock, and on the highest divide it survives only above 115 meters. The reader raises water in the valleys to match these marks.');
  let level = 20;
  const base = 200; // the river valley's floor
  const U = 0.8; // px per meter
  const xs = [48, 128, 206, 284, 360];
  const crest = (k: number) => (xs[k] + xs[k + 1]) / 2;
  const up = (m: number) => base - m * U;
  const top = [`M-8,${up(174)}`, `L0,${up(172)}`, `C16,${up(168)} 20,${up(20)} 34,${up(0)}`];
  xs.forEach((x, k) => {
    const [l, r] = [x - 14, x + 14];
    if (k) top.push(`C${crest(k - 1) + 20},${up(DIVIDES[k - 1])} ${l - 5},${up(FLOORS[k] + 6)} ${l},${up(FLOORS[k])}`);
    top.push(`L${r},${up(FLOORS[k])}`);
    if (k < DIVIDES.length) top.push(`C${r + 5},${up(FLOORS[k] + 6)} ${crest(k) - 20},${up(DIVIDES[k])} ${crest(k)},${up(DIVIDES[k])}`);
  });
  top.push(`C382,${up(60)} 386,${up(168)} ${W},${up(172)}`, `L${W + 8},${up(174)}`);
  const ground = top.join(' ');
  const land = `${ground} L${W + 8},${H} L-8,${H} Z`;
  /** Flat-lying basalt, flow over flow, for the land's outline to cut. */
  const rock = svg('g', { 'clip-path': 'url(#spill-land)' });
  for (let k = 0; k < 9; k++) rock.append(bed(along((x) => 52 + k * 24 + 1.5 * Math.sin(x / 40 + k * 2), -5, W + 5, 15), [[-5, 90 + k * 24], [W + 5, 90 + k * 24]], k % 2 ? '#746a6b' : '#857a78', k + 11, 0.6));
  /** The loess: a blanket on the ground, cut off level where the water reached. */
  const blanket = (width: number, stroke: string, down = 0) => svg('path', { d: ground, fill: 'none', stroke, 'stroke-width': width, 'stroke-linejoin': 'round', transform: `translate(0 ${down})` });
  const loess = svg('g', { 'clip-path': 'url(#spill-loess)' }, blanket(23, INK), blanket(20, '#d9b671'), blanket(3, '#c39a55', -3));
  f.svg.append(svg('defs', {},
    svg('clipPath', { id: 'spill-land' }, svg('path', { d: land })),
    // Only where the ground itself stands above the mark: the two walls and the last divide.
    svg('clipPath', { id: 'spill-loess' }, ...[[0, 60], [crest(3) - 36, W]].map(([x0, x1]) => svg('rect', { x: x0, y: 0, width: x1 - x0, height: up(MARK) })))));
  const water = svg('g');
  f.svg.insertBefore(water, g);
  f.svg.insertBefore(loess, g);
  f.svg.insertBefore(rock, g);
  const BLUE = LOOK.deep(COL.water);
  const plate = (x: number, y: number, text: string) => LOOK.ink(x, y, text, { anchor: 'middle', color: '#fff8ea' });
  /** A flow to two figures, as rough as the model is. */
  const flow = (v: number) => (v >= 1e6 ? `${Number((v / 1e6).toPrecision(2))} million m³/s` : `${Number(v.toPrecision(2)).toLocaleString('en-US')} m³/s`);
  const against = (v: number) => (v >= RIVERS * 1.5 ? `${Math.round(v / RIVERS)} times all the world’s rivers`
    : v >= RIVERS * 0.75 ? 'As much as all the world’s rivers'
      : v >= MISSISSIPPI * 1.5 ? `${Math.round(v / MISSISSIPPI)} times the Mississippi’s record flood`
        : v >= MISSISSIPPI * 0.6 ? 'The Mississippi’s record flood' : 'Less than the Mississippi in flood');
  const fits = () => Math.abs(level - MARK) <= 6;
  const paint = () => {
    const n = channels(level);
    const q = flowFor(level);
    const wet: SVGElement[] = [];
    // Water first; the land laid over it gives it its shape.
    for (let k = 0; k < n; k++) {
      const x0 = k ? crest(k - 1) : 0;
      const x1 = k < DIVIDES.length ? crest(k) : W;
      wet.push(svg('rect', { x: x0, y: up(level), width: x1 - x0 + 0.5, height: level * U + 4, fill: FILL.water }), line(x0, up(level), x1, up(level), BLUE, 2.4));
    }
    redraw(water, ...wet);
    const river = up(depthOf(MISSISSIPPI));
    redraw(g,
      svg('path', { d: ground, fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      LOOK.ink(38, 24, against(q), { as: 'title' }),
      LOOK.ink(38, 41, `about ${flow(q)}`),
      // The Mississippi in the same valley.
      line(xs[0] - 17, river, xs[0] + 17, river, INK, 1.6, { 'stroke-dasharray': '4 3' }),
      ...DIVIDES.slice(0, 3).map((h, k) => LOOK.ink(crest(k), up(h) - 13, 'bare rock', { anchor: 'middle', edge: level > h && k < n ? FILL.water : LOOK.paper[0] })),
      LOOK.ink(crest(3), up(DIVIDES[3]) - 17, 'loess', { anchor: 'middle' }),
      plate(xs[0] + 4, base + 22, 'river valley'), plate((xs[1] + xs[4]) / 2, base + 22, 'valleys beyond it, all dry today'),
      LOOK.soft(12, base + 48, 'dashed: the Mississippi’s 1927 flood in this valley', { color: '#f0e3cf' }),
    );
    const bare = DIVIDES.slice(0, 3).filter((h) => level <= h).length;
    f.readout.textContent = fits()
      ? `At ${Math.round(level)} m the water covers every bare divide and stops where the loess begins. ${n} valleys run at once, which takes ${Math.round(q / RIVERS)} times the flow of every river on Earth put together.`
      : level > MARK
        ? `At ${Math.round(level)} m the water ${level > DIVIDES[3] ? 'covers the last divide' : 'stands above the edge of the loess'}. It would have washed off loess that is still there.`
        : `At ${Math.round(level)} m the water fills ${n === 1 ? 'one valley' : `${n} valleys`}. It leaves ${bare === 0 ? 'rock bare above it, up to the edge of the loess,' : bare === 1 ? 'one bare divide dry' : `${bare} bare divides dry`}${bare === 0 ? ' unexplained' : ', so something else must have stripped the loess there'}.`;
  };
  const height = slider('Water level', { value: level, min: 2, max: 165, step: 1, show: (v) => `${v} m above the river`, onInput: (v) => { level = v; paint(); }, color: 'water' });
  // Only a level the reader stops at counts, not one passed on the way.
  height.node.addEventListener('change', () => { if (fits() && t.goal === 'spilled') t.done(); });
  f.controls.append(height.node);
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

