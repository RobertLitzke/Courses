// Lesson 19, Half the Earth?: a forest square cut free of the forest around it,
// losing species for decades, and the species-area rule run backward.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { block, chart, deep, key, rule, spot } from './chart';
import { COL, figure, guessFirst, pick, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { row, shape } from './shapes';

const W = 400;

/** Species of forest bird in a stretch of unbroken forest. */
export const FOREST_KINDS = 100;
/** The species-area exponent, Darlington's rule. */
export const Z = 0.3;
/** Area that holds the whole forest's species, ha. */
const FULL = 10000;

/** The core of a square of `ha` hectares, once a strip `edge` metres deep around it is too bright, dry and windy for forest-interior birds. */
export function core(ha: number, edge: number): number {
  const side = Math.sqrt(ha) * 100;
  const inner = Math.max(0, side - 2 * edge);
  return (inner * inner) / 10000;
}

/** Species a forest square holds in the end: the species-area rule applied to its core (with a few edge-tolerant ones kept even with no core). */
export function settled(ha: number, edge: number): number {
  const c = core(ha, edge);
  const interior = FOREST_KINDS * 0.8 * Math.min(1, (Math.max(c, 0.0001) / FULL) ** Z) * (c > 0 ? 1 : 0);
  const edgeKinds = FOREST_KINDS * 0.2 * Math.min(1, (ha / FULL) ** Z);
  return interior + edgeKinds;
}

/** How many years it takes to lose about two-thirds of the species a square will eventually lose: longer for bigger squares. */
export const lag = (ha: number) => 4 * Math.sqrt(ha);

/** Species left `years` after the cut. */
export const left = (ha: number, edge: number, years: number) => {
  const end = settled(ha, edge);
  return end + (FOREST_KINDS - end) * Math.exp(-years / lag(ha));
};

const SIZES = [1, 10, 100];

const DEEP_FOREST = '#2f5f2c';
/** Tree crowns over the map, the same every time: x and y from 0 to 1 across a square of 100 ha. */
const CANOPY = (() => { const rng = makeRng(12); return Array.from({ length: 220 }, () => [rng(), rng(), 1.6 + rng() * 1.6] as const); })();

/**
 * What the reader should be able to work out: most of the loss comes long
 * after the cut, so a square that looks full of birds still owes some. The
 * tinted gap between the line and where it will settle is that debt, and the
 * map shows why a small square owes most: it is all edge.
 */
export const fragmentFigure = figure(['debt'], (ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let at = 2;
  let edge = 100;
  let year = 0;
  const paint = () => {
    const ha = SIZES[at];
    const side = Math.sqrt(ha) * 13;
    const strip = Math.min(side / 2, edge * 0.13);
    const [cx, cy] = [80, 100];
    const inner = (x: number, y: number) => Math.min(x, y, 1 - x, 1 - y) * side > strip;
    const a = chart({ x: 196, y: 30, w: 190, h: 142, across: { from: 0, to: 60, marks: [0, 20, 40, 60], name: 'years after the cut' }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Kinds of forest bird' } });
    const pts = Array.from({ length: Math.round(year) + 1 }, (_, y) => [y, left(ha, edge, y)] as const);
    const now = left(ha, edge, year);
    const end = settled(ha, edge);
    const inside = core(ha, edge);
    redraw(g,
      block(8, 28, 144, 144, '#e9dfae', { rx: 3 }),
      ink(80, 19, 'cleared pasture', { anchor: 'middle' }),
      block(cx - side / 2, cy - side / 2, side, side, COL.lichen),
      block(cx - side / 2 + strip, cy - side / 2 + strip, side - 2 * strip, side - 2 * strip, DEEP_FOREST),
      ...CANOPY.slice(0, ha === 100 ? 220 : ha === 10 ? 60 : 9).map(([x, y, r]) => spot(cx + (x - 0.5) * (side - 5), cy + (y - 0.5) * (side - 5), r, inner(x, y) ? '#4c8240' : '#c3cf8e')),
      ...(ha < 100 ? [rule(80, 164, 145, 164, LOOK.color.ink, 1.3), rule(80, 160, 80, 168, LOOK.color.ink, 1.3), rule(145, 160, 145, 168, LOOK.color.ink, 1.3), soft(112, 157, '500 m', { anchor: 'middle', color: LOOK.color.ink })] : []),
      ink(8, 192, `${ha} ha, core ${inside && inside < 10 ? inside.toFixed(1) : Math.round(inside)} ha`),
      ...key(8, 212, [{ text: 'edge', color: COL.lichen, as: 'patch' }, { text: 'core forest', color: DEEP_FOREST, as: 'patch' }]),
      ...a.ground,
      ...(open() ? [
        ...(year >= 1 ? [a.between(pts, [[0, end], [year, end]], COL.heat, 0.16)] : []),
        a.level(end, COL.model, '5 3'),
        soft(a.X(60) - 3, a.Y(end) + 15 > 168 ? a.Y(end) - 6 : a.Y(end) + 15, `settles at ${Math.round(end)}`, { anchor: 'end', color: deep(COL.model), edge: LOOK.paper[0] }),
        a.curve(pts, COL.prey),
        a.dot(year, now, COL.prey),
      ] : []),
      ...row('bird', 8, 252, open() ? now : 100, 5, 17, 14.5, deep(COL.prey)),
      soft(392, 250, 'a bird: 5 kinds', { anchor: 'end' }),
    );
    if (!open()) return;
    const owed = now - end;
    f.readout.textContent = year < 1
      ? `Just cut: the ${ha}-hectare square still holds all ${FOREST_KINDS} kinds of forest bird. Press Play.`
      : `${Math.round(year)} years on: ${Math.round(now)} kind${Math.round(now) === 1 ? '' : 's'} left. ${Math.round(owed) < 1 ? 'The losses are over: the extinction debt is paid.' : `The square will settle near ${Math.round(end)}, so ${Math.round(owed)} more are still to go: an extinction debt, not yet paid.`}`;
    if (year >= 30) t.done();
  };
  const ys = slider('Years after the cut', 0, 60, 1, 0, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 9 });
  const sizes = pick(SIZES.map((h) => `${h} ha`), at, (i) => { at = i; paint(); });
  const es = slider('Edge depth', 0, 300, 10, edge, (v) => `${v} m`, (v) => { edge = v; paint(); }, 'sun');
  f.controls.append(play.node, ys.node, sizes.node, es.node);
  const open = guessFirst(t, f, {
    ask: 'Ranchers clear the forest around a 100-hectare square and leave it standing. When does the square lose the birds it can no longer support?',
    options: ['All at once, as the forest around is cut', 'Gradually, over decades', 'Never: the square keeps them'],
    answer: 1,
    sliders: [ys, es],
    buttons: [play.node, ...sizes.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Running the curve backward ---------------------------------------------------------------

/** Share of species kept in the long run when a share `kept` of the land is left, by the species-area rule. With species spread evenly over their land, fewer are lost, since a species is lost only when all its range goes. */
export const keptShare = (kept: number, spread: boolean) => (kept <= 0 ? 0 : kept ** (spread ? 0.1 : Z));

/**
 * What the reader should be able to work out: the curve is flat at first and
 * then falls away, so half the land keeps most of the species and the last
 * tenth decides the rest, and how much depends on how clumped species are.
 * The row of birds counts what the point on the curve says.
 */
export const halfFigure = figure(['half'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let kept = 1;
  let spread = false;
  const a = chart({ x: 38, y: 30, w: 348, h: 142, across: { from: 0, to: 100, marks: [0, 25, 50, 75, 100], name: 'land left as habitat, %' }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Species kept in the long run, %' } });
  const curve = (sp: boolean) => Array.from({ length: 101 }, (_, i) => [i, keptShare(i / 100, sp) * 100] as const);
  const paint = () => {
    const k = keptShare(kept, spread) * 100;
    const [x, y] = [a.X(kept * 100), a.Y(k)];
    redraw(g,
      ...a.ground,
      a.curve(curve(!spread), COL.model, 1.2, '4 3'),
      ...a.ridge(curve(spread), COL.model, { fill: 0.3 }),
      rule(x, 172, x, y, LOOK.color.ink, 1.2, '3 3'),
      rule(38, y, x, y, LOOK.color.ink, 1.2, '3 3'),
      a.dot(kept * 100, k, COL.heat, 5.4),
      ink(x + (kept > 0.8 ? -10 : 10), y + 20, `${Math.round(k)}%`, { anchor: kept > 0.8 ? 'end' : 'start', edge: LOOK.paper[0] }),
      ...key(38, 224, [{ text: spread ? 'spread evenly' : 'in clumps', color: COL.model }, { text: spread ? 'in clumps' : 'spread evenly', color: COL.model, as: 'dash' }]),
      // Twenty birds, each a twentieth of the species: those lost are faint.
      ...Array.from({ length: 20 }, (_, i) => {
        const b = shape('bird', 16 + i * 14.2, 254, 16.5, deep(COL.prey));
        b.setAttribute('opacity', Math.max(0.16, Math.min(1, k / 5 - i)).toFixed(2));
        return b;
      }),
      soft(392, 252, 'a bird: 5%', { anchor: 'end' }),
    );
    f.readout.textContent = kept > 0.995 ? 'All the land is left, and all its species with it. Take some away.' : `Leave ${Math.round(kept * 100)}% of the land and, in the long run, about ${Math.round(k)}% of its species survive${spread ? ', if each species is spread across the land and is lost only when its whole range goes' : ', by the species-area rule run backward'}. Lose the rest and ${Math.round(100 - k)}% are eventually gone.`;
    if (Math.abs(kept - 0.5) < 0.02) t.done();
  };
  const s = slider('Land left as habitat', 0, 1, 0.01, kept, (v) => `${Math.round(v * 100)}%`, (v) => { kept = v; paint(); }, 'plant');
  const sw = toggles(['Species spread evenly'], [false], (on) => { spread = on[0]; paint(); });
  f.controls.append(s.node, sw.node);
  paint();
  return f.node;
});
