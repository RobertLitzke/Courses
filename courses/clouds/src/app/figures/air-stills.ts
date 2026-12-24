// Stills for rising air: the same molecules in more room, and the parts of a
// fair-weather heap.

import { svg } from 'didactics/dom';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, bands, blend, heap, type Pt } from './look';
import { bend, earth, flow, gust, level } from './storm-art';

// What the reader should work out: nothing cold touches the parcel. It cools
// because its own molecules push it wider as the air around thins.
export const expandDiagram: FigureFactory = () => {
  const [W, H, GROUND, PX, N] = [400, 306, 276, 132, 12];
  const d = LOOK.still(W, H);
  const Y = (km: number) => GROUND - 30 - km * 88;
  // It widens as the air around it thins: the violet dots are as crowded as
  // the parcel's own at each height, because the two are at the same pressure.
  const R = (km: number) => 20 * (34 / 20) ** (km / 2);
  const gapAt = (y: number) => R((Y(0) - y) / 88) * Math.sqrt(Math.PI / N);
  const parcels: [number, string][] = [[0, '24 °C'], [1, '14 °C'], [2, '4 °C']];
  const warm = blend([0, 0, 0, 1], [[0, '#ffe9dd'], [1, '#ffc6a8']]);
  const [orange, violet] = [LOOK.deep(COL.parcel), LOOK.deep(COL.env)];
  const dots: SVGElement[] = [];
  for (let y = GROUND - 5, row = 0; y > 6; row++) {
    const gap = gapAt(y);
    for (let x = 4 + (row % 2) * gap * 0.5; x < 226; x += gap) if (!parcels.some(([km]) => Math.hypot(x - PX, y - Y(km)) < R(km) + 4 || (x > PX && x < PX + R(km) + 52 && Math.abs(y - Y(km)) < 11) || (x < 92 && Math.abs(y - Y(km) + 10) < 8))) dots.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 1.9, fill: COL.env, opacity: 0.5 }));
    y -= gap;
  }
  const own = (km: number) => Array.from({ length: N }, (_, i) => { const [r, a] = [R(km) * 0.8 * Math.sqrt((i + 0.5) / N), i * 2.39996 + km]; return svg('circle', { cx: PX + r * Math.cos(a), cy: Y(km) + r * Math.sin(a), r: 2.4, fill: orange }); });
  const say = (y: number, lines: string[], color: string = INK.ink) => lines.map((s, i) => LOOK.ink(238, y + i * 15, s, { color }));
  d.svg.append(
    bands(W, GROUND), warm.node, ...dots, earth(W, GROUND, H),
    ...[0, 1, 2].map((km) => level(4, PX - R(km) - 4, Y(km), INK.soft, '2 5')),
    ...['near the ground', '1 km up', '2 km up'].map((s, km) => LOOK.ink(8, Y(km) - 6, s)),
    gust(PX, Y(0) - 24, PX, Y(1) + 32, COL.parcel, 7), gust(PX, Y(1) - 30, PX, Y(2) + 42, COL.parcel, 7),
    ...parcels.flatMap(([km, t]) => [svg('circle', { cx: PX, cy: Y(km), r: R(km), fill: warm.fill, stroke: COL.parcel, 'stroke-width': 2.4 }), ...own(km), LOOK.ink(PX + R(km) + 7, Y(km) + 5, t, { color: orange, as: 'title' })]),
    ...[-0.6, -1.57, -2.5, 2.5, 0.9].map((a) => gust(PX + 36 * Math.cos(a), Y(2) + 36 * Math.sin(a), PX + 50 * Math.cos(a), Y(2) + 50 * Math.sin(a), COL.parcel, 4)),
    ...say(24, ['Higher up, less air', 'presses down, so the', 'parcel spreads out.']), ...say(82, ['Spreading takes energy', 'from its molecules, so', 'it cools: about 10 °C a', 'kilometer.']),
    ...say(158, ['Orange: the parcel’s', `${N} molecules, the same`, `${N} at every height.`], orange), ...say(218, ['Violet: the air around,', 'thinning out as fast.'], violet),
  );
  return { node: d.node };
};

// What the reader should work out: a heap is a rising column made visible from
// its dew-point level up, with clear air sinking all around it.
export const heapDiagram: FigureFactory = () => {
  const [W, H, GROUND, BASE, CX] = [400, 288, 254, 150, 200];
  const d = LOOK.still(W, H);
  const [orange, violet, teal] = [LOOK.deep(COL.parcel), LOOK.deep(COL.env), LOOK.deep(COL.dew)];
  const glow = svg('radialGradient', { id: 'heap-warmth', cx: 0.5, cy: 1, r: 1, gradientTransform: 'translate(0.25 0) scale(0.5 1)' }, svg('stop', { offset: 0, 'stop-color': '#ff9a5c', 'stop-opacity': 0.75 }), svg('stop', { offset: 1, 'stop-color': '#ffb27c', 'stop-opacity': 0 }));
  const down = (s: 1 | -1): Pt[] => bend([CX + s * 34, 44], [CX + s * 150, 26], [CX + s * 146, 130]).concat(bend([CX + s * 146, 132], [CX + s * 144, 190], [CX + s * 142, 232]));
  d.svg.append(
    bands(W, GROUND), glow, svg('rect', { x: CX - 90, y: GROUND - 70, width: 180, height: 70, fill: 'url(#heap-warmth)' }), earth(W, GROUND, H), svg('ellipse', { cx: CX, cy: GROUND + 3, rx: 58, ry: 4, fill: '#ffb27c' }),
    heap(CX, BASE, 84, 66, 6), level(0, W, BASE, teal),
    flow(down(1), COL.env, 8), flow(down(-1), COL.env, 8),
    ...[-26, 26].map((x) => gust(CX + x, GROUND - 8, CX + x * 0.8, BASE + 8, COL.parcel, 7)), gust(CX, GROUND - 8, CX, 78, COL.parcel, 11),
    LOOK.ink(CX, 26, 'bright top, still rising', { anchor: 'middle' }),
    LOOK.ink(66, BASE - 22, 'dew-point', { color: teal }), LOOK.ink(66, BASE - 7, 'level', { color: teal }),
    LOOK.ink(CX + 40, BASE + 20, 'flat base: here', { color: orange }), LOOK.ink(CX + 40, BASE + 35, 'rising air meets', { color: orange }), LOOK.ink(CX + 40, BASE + 50, 'its dew point', { color: orange }),
    ...['sinking', 'air warms:', 'clear'].map((s, i) => LOOK.ink(68, 190 + i * 15, s, { color: violet })),
    LOOK.cream(CX, GROUND + 24, 'sun-warmed ground', { anchor: 'middle' }),
  );
  return { node: d.node };
};
