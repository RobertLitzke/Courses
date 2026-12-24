// Branch L1, The lichens that left the city: a tree trunk in a city over the
// years, with the lichens that the year's sulphur dioxide and nitrogen allow.
//
// For: work out why the lichens came back in order. Each kind needs the
// sulphur below a limit of its own, then years to settle again.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, player, slider } from './kit';
import { INK, LOOK, stipple } from './look';

const W = 400;

/** Rough yearly mean sulphur dioxide in central London, micrograms per cubic meter. */
const SO2_POINTS: [number, number][] = [[1900, 330], [1950, 320], [1960, 290], [1970, 200], [1980, 100], [1990, 40], [2000, 15], [2010, 5], [2020, 3]];

export function so2(year: number): number {
  for (let i = 1; i < SO2_POINTS.length; i++) {
    const [y0, v0] = SO2_POINTS[i - 1];
    const [y1, v1] = SO2_POINTS[i];
    if (year <= y1) return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
  }
  return SO2_POINTS[SO2_POINTS.length - 1][1];
}

/** Nitrogen in the air from traffic and farms, rising late in the century (0 to 1). */
export const nitrogen = (year: number) => Math.max(0, Math.min(1, (year - 1970) / 40));

/** The kinds of lichen, the sulphur dioxide above which each is lost, and how long each takes to come back. */
export const KINDS = [
  { name: 'Grey crust', limit: 150, lag: 3, colour: '#b7bcae', shape: 'crust' },
  { name: 'Leafy lichens', limit: 60, lag: 8, colour: '#9fb59a', shape: 'leaf' },
  { name: 'Bushy beards', limit: 35, lag: 15, colour: '#b9c79a', shape: 'beard' },
  { name: 'Orange, nitrogen-loving', limit: 80, lag: 3, colour: '#e3a33c', shape: 'leaf' },
] as const;

/** Cover (0 to 1) of each kind on a city tree in a given year. */
export function cover(year: number): number[] {
  return KINDS.map((k, i) => {
    // Clean enough since when? Returns need years of clean air.
    let clean = 0;
    for (let y = year; y >= 1900 && so2(y) < k.limit; y--) clean++;
    let c = Math.min(1, clean / (k.lag * 2));
    if (i === 3) c *= nitrogen(year);
    if (i === 2) c *= 1 - 0.6 * nitrogen(year);
    return c;
  });
}

/** One lichen of each shape, about 20 across, at (x, y). */
function lichen(x: number, y: number, k: number, turn: number): SVGElement {
  const { shape, colour } = KINDS[k];
  const at = { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})` };
  if (shape === 'crust') return svg('g', at, svg('path', { d: 'M-11,1 Q-10,-7 -2,-7 T10,-4 T9,6 T-4,7 T-11,1Z', fill: colour, stroke: '#8c9486', 'stroke-width': 1 }), svg('path', { d: 'M-5,-2h0M1,2h0M5,-2h0M-2,4h0', stroke: '#5b6357', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
  if (shape === 'leaf') return svg('g', at, ...[0, 60, 120, 180, 240, 300].map((a) => svg('path', { d: 'M0,0 C3,-5 4,-9 7,-11 C2,-14 -5,-13 -6,-9 C-5,-5 -2,-3 0,0Z', fill: colour, stroke: k === 3 ? '#b0701c' : '#62805d', 'stroke-width': 0.9, transform: `rotate(${a})` })));
  return svg('g', { ...at, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, ...[-7, -4, -1, 2, 5, 8].map((dx, i) => svg('path', { d: `M0,-8 q${dx * 0.4},9 ${dx},${20 + (i % 3) * 4} m${-dx * 0.4},-12 l${dx < 0 ? -5 : 5},7`, stroke: i % 2 ? colour : '#8ea36c', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round' })));
}

export const barkFigure = figure(['clean'], (ctx, t) => {
  const f = LOOK.frame(W, 316, 4);
  const g = svg('g');
  const trunk = svg('g', {},
    svg('path', { d: 'M22,0 C16,90 24,190 12,316 H120 C108,200 116,90 110,0 Z', fill: '#75604f' }),
    ...Array.from({ length: 9 }, (_, i) => svg('path', { d: `M${28 + i * 10},0 C${22 + i * 10.4},80 ${36 + i * 9.4},150 ${25 + i * 10.6},220 T${22 + i * 11.4},316`, stroke: '#4d3c33', 'stroke-width': 2 + (i % 3), fill: 'none', opacity: 0.55 })),
    stipple([20, 0, 92, 316], (x) => 0.12 + 0.6 * Math.max(0, (x - 66) / 46), '#2b1c18', { size: 1.4, gap: 3.4, opacity: 0.55 }));
  f.svg.append(trunk, g);
  let year = 1950;
  // Fixed places on the bark, three across and each kind in turn.
  const spots = Array.from({ length: 27 }, (_, i) => [36 + (i % 3) * 30 + 7 * Math.sin(i * 2.1), 34 + Math.floor(i / 3) * 30 + 6 * Math.sin(i * 1.3), ((i % 3) + Math.floor(i / 3)) % 4, (i * 67) % 360] as const);
  const paint = () => {
    const c = cover(year);
    const show = open();
    const seen = [0, 0, 0, 0];
    const ax = axes(LOOK, { x: 168, y: 46, w: 206, h: 100, across: { from: 1900, to: 2020, marks: ([1900, 1940, 1980, 2020] as const).map((v) => [v, `${v}`] as const) }, up: { from: 0, to: 350, marks: [0, 100, 200, 300] } });
    const pts = Array.from({ length: 121 }, (_, i) => [1900 + i, so2(1900 + i)] as const);
    const red = LOOK.deep(COL.toxin);
    redraw(g,
      ...(show ? spots.flatMap(([x, y, k, a]) => (++seen[k] <= Math.round(c[k] * 7) ? [lichen(x, y, k, a)] : [])) : [LOOK.cream(66, 150, 'what grew', { anchor: 'middle', edge: '#33202b' }), LOOK.cream(66, 166, 'here?', { anchor: 'middle', edge: '#33202b' })]),
      svg('rect', { x: 38, y: 290, width: 56, height: 18, rx: 5, fill: '#33202b', opacity: 0.82 }),
      LOOK.cream(66, 303.5, `${year}`, { anchor: 'middle' }),
      LOOK.ink(136, 19, 'sulphur dioxide in the air,', { color: red }), LOOK.soft(136, 34, 'µg in a cubic meter'),
      ...ax.ground, ax.between(pts, pts.map(([y]) => [y, 0] as const), COL.toxin, 0.12), ax.curve(pts, red, 2.6),
      line(ax.X(year), ax.Y(so2(year)), ax.X(year), 146, INK.ink, 1.3), ax.dot(year, so2(year), INK.ink, 5),
      // The reading keeps clear of the line: under it while it is high, above it once it has dropped.
      LOOK.ink(year <= 1955 ? Math.max(222, ax.X(year) - 8) : year <= 1990 ? ax.X(year) + 9 : 376, year <= 1955 ? 78 : ax.Y(so2(year)) - (year > 1990 ? 13 : 4), `now ${Math.round(so2(year))}`, { anchor: year > 1955 && year <= 1990 ? 'start' : 'end', edge: LOOK.paper[0] }),
      // Each kind: the sulphur it can bear, and how much of it is back.
      LOOK.soft(136, 184, show ? 'returns once below' : 'the kinds of lichen'), ...(show ? [LOOK.soft(388, 184, 'on the bark', { anchor: 'end' })] : []),
      ...KINDS.flatMap((k, i) => {
        const y = 204 + i * 31;
        const clean = so2(year) < k.limit;
        const name = i === 3 ? 'Orange, likes nitrogen' : k.name;
        return [
          svg('g', { transform: `translate(146 ${y}) scale(0.8)` }, lichen(0, i === 2 ? -4 : 0, i, 0)),
          LOOK.ink(162, y, name),
          ...(show ? [
            LOOK.soft(162, y + 13, `${k.limit} µg${clean ? ', clean enough' : ''}`, { color: clean ? LOOK.deep(COL.leaf) : INK.soft }),
            svg('rect', { x: 326, y: y - 4, width: 62, height: 11, rx: 3, fill: '#ffffff', opacity: 0.6 }), svg('rect', { x: 326, y: y - 4, width: 62 * c[i], height: 11, rx: 3, fill: k.colour, stroke: INK.soft, 'stroke-width': c[i] ? 0.8 : 0 }),
          ] : []),
        ];
      }),
    );
    if (!open()) return;
    const s = so2(year);
    f.readout.textContent = s > 150
      ? `About ${Math.round(s)} µg of sulphur dioxide in each cubic meter. Rain on the bark turns acid, and only a thin green film of single algae grows: a lichen desert.`
      : c[0] <= 0.3
        ? `Sulphur is falling, but at about ${Math.round(s)} µg only the grey crust could live here, and it takes a few clean years to settle.`
      : c[2] > 0.3
        ? 'Clean air for years now: the bushy beards are back, the slowest to return. Nitrogen from traffic and farms now feeds the orange lichens.'
        : c[0] > 0.3 && c[1] < 0.3
          ? 'The air is cleaner, and the tough grey crust comes back first. The leafy and bushy kinds need cleaner air and more years.'
          : 'Sulphur keeps falling, and the leafy lichens spread back over the trunk.';
    if (year >= 2010) t.done();
  };
  const ys = slider('Year', 1900, 2020, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'leaf');
  const play = player(ys, ctx, { seconds: 10 });
  f.controls.append(play.node, ys.node);
  const open = guessFirst(t, f, {
    ask: 'In the smoky air of a 1950s city, which kind of lichen could still grow on a tree?',
    options: ['Only a few flat crusts, or none', 'Bushy beards', 'All kinds equally'],
    answer: 0,
    sliders: [ys],
    after: () => paint(),
  });
  paint();
  return f.node;
});
