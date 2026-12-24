// The storm on radar. The map: what the reader should work out is which front
// is which from the shape of its rain alone, a wide smooth shield or a thin
// broken line. The front from above: that its steepness decides which. The
// slices: where in a thunderstorm the rain is at each stage of its life.

import { svg } from 'didactics/dom';
import { line, radarImage, redraw } from './draw';
import { rainDbz } from '../../core/radar';
import { frontLift } from '../../core/storm';
import { fbm } from '../clouds/noise';
import { frontLine } from './front-marks';
import { COL, figure, slider, type FigureFactory } from './kit';
import { along, coldAir, sheetCloud } from './layer-art';
import { INK, LOOK, bands, heap, type Pt } from './look';
import { RADAR_LAND, radarScale } from './radar-art';
import { anvil, bend, earth, gust, rainfall, tower } from './storm-art';

/** How far a point is from a line through `pts`, which side of it (1 is right of the way it is drawn), and how far along. */
function offset(pts: readonly Pt[], x: number, y: number): { d: number; side: number; along: number } {
  let best = { d: Infinity, side: 1, along: 0 };
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    const [vx, vy] = [bx - ax, by - ay];
    const len = Math.hypot(vx, vy);
    const k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (len * len)));
    const d = Math.hypot(x - ax - k * vx, y - ay - k * vy);
    if (d < best.d) best = { d, side: vx * (y - ay) - vy * (x - ax) > 0 ? 1 : -1, along: run + k * len };
    run += len;
  }
  return best;
}

export const radarMapDiagram: FigureFactory = () => {
  const [W, MAPH, H] = [400, 284, 336];
  const d = LOOK.still(W, H);
  // The same storm as the map at the start of the lesson (low-map.ts).
  const L: Pt = [152, 92];
  const warm = bend([L[0] + 3, L[1] + 2], [246, 96], [330, 196], 24);
  const cold = bend([L[0] - 1, L[1] + 5], [156, 186], [76, 262], 24);
  const echo = (x: number, y: number) => {
    const [w, c] = [offset(warm, x, y), offset(cold, x, y)];
    const n = fbm(x / 20, y / 20);
    const fromL = Math.hypot(x - L[0], y - L[1]);
    // The cold front: a narrow line of cells just behind it.
    if (c.along > 12 && (c.side > 0 ? c.d < 11 : c.d < 3)) return 28 + 80 * Math.max(0, fbm(x / 8 + 40, y / 8) - 0.42);
    // Ahead of the warm front, and wrapped round the north of the low: the wide shield of steady rain.
    const ahead = w.side < 0 && w.d < 62 + n * 52 && y < 222;
    if (ahead || (fromL < 46 + n * 30 && y < L[1] + (n - 0.4) * 30)) return (ahead ? 36 - w.d * 0.2 : 30 - fromL * 0.2) + (n - 0.5) * 12;
    // Behind the cold front: scattered showers over the warm ground.
    if (c.side > 0 && c.d > 16 && y > L[1] + 20) {
      const s = fbm(x / 12 + 90, y / 12 + 30, 2);
      return s > 0.68 ? 16 + (s - 0.68) * 110 : -Infinity;
    }
    // The warm sector: mostly dry, a little drizzle.
    const s = fbm(x / 14 + 10, y / 14 + 70, 2);
    return w.side > 0 && c.side < 0 && s > 0.72 ? 10 + (s - 0.72) * 60 : -Infinity;
  };
  const plate = (x: number, y: number, wide: number, a: string, b: string, color: string = INK.ink) => [
    svg('rect', { x: x - wide / 2, y: y - 14, width: wide, height: 34, rx: 5, fill: '#ffffff', opacity: 0.86 }),
    LOOK.ink(x, y, a, { anchor: 'middle', color }), LOOK.soft(x, y + 15, b, { anchor: 'middle' }),
  ];
  const [red, blue] = [LOOK.deep(COL.red), LOOK.deep(COL.blue)];
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: RADAR_LAND }),
    radarImage(0, 0, W, MAPH, 3, echo),
    frontLine(cold, 'cold', -1, { size: 7 }), frontLine(warm, 'warm', -1, { size: 7 }),
    LOOK.ink(L[0] - 24, L[1] + 24, 'L', { as: 'title', anchor: 'middle', color: red, edge: RADAR_LAND }),
    ...plate(300, 26, 178, 'a wide shield of steady rain', 'ahead of the warm front', red),
    ...plate(190, 242, 128, 'a narrow broken line', 'showers and storms', blue),
    ...plate(68, 134, 122, 'scattered showers', 'behind it'),
    ...plate(246, 186, 88, 'warm sector', 'mostly dry', LOOK.deep(COL.parcel)),
    LOOK.soft(388, MAPH - 10, 'north is up', { anchor: 'end' }),
    earth(W, MAPH, H), radarScale(12, MAPH + 21, 376),
  );
  return { node: d.node };
};

// ---- How steep a front is, on radar -----------------------------------------

/** The color of an echo, in words. */
const colorName = (d: number) => (d < 20 ? 'blue' : d < 35 ? 'green' : d < 45 ? 'yellow' : d < 65 ? 'red' : 'magenta');

export const frontRadarFigure = figure(['cells'], (_ctx, t) => {
  const [W, FLOOR, MAPY, MAPH, H] = [400, 92, 100, 146, 298];
  const f = LOOK.frame(W, H, 4);
  // One unit is one kilometer. The front lies as in the slice through it earlier in the lesson: cold air on the left.
  const nose = 304;
  const [field, over, slice] = [svg('g'), svg('g'), svg('g')];
  f.svg.append(
    svg('g', { transform: `translate(0 ${MAPY})` }, svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: RADAR_LAND }), field, over),
    svg('g', {}, svg('rect', { x: 0, y: -2, width: W, height: FLOOR + 2, fill: '#dfe7f6' }), bands(W, FLOOR, ['#ffffff'])), slice,
    svg('rect', { x: 0, y: FLOOR, width: W, height: MAPY - FLOOR, fill: COL.ground }),
    LOOK.soft(12, 17, 'from the side, heights stretched 15 times'),
    earth(W, MAPY + MAPH, H), radarScale(12, MAPY + MAPH + 21, 376));
  /** The front from the side, over the same kilometers: 15 units to a kilometer up, the cold air 4 km deep at most. */
  const side = (towers: boolean, color: string) => {
    const surf = (x: number) => FLOOR - Math.min(4, Math.max(0, nose - x) / slope) * 15;
    const belt = nose - 3 * slope;
    const from = Math.max(-6, belt);
    const cells = Math.max(2, Math.round((nose - belt) / 34));
    redraw(slice,
      ...(towers
        ? Array.from({ length: cells }, (_, i) => heap(nose - 10 - ((i + 0.3) * (nose - belt - 14)) / cells, FLOOR - 14, 56 - (i % 2) * 12, 15, 4 + i))
        : [sheetCloud(along(from, nose - 4, (x) => { const k = Math.sqrt(Math.min(1, (nose - 4 - x) / 24)); return Math.min(surf(x) - 7, 32 + Math.sin(x / 13) * 2) * k + (surf(x) - 6) * (1 - k); }), along(from, nose - 4, (x) => surf(x) - 3), 0.5)]),
      coldAir(along(-4, nose, surf, 4), FLOOR, 0.92),
      rainfall(from + 8, nose - 6, FLOOR - 13, FLOOR - 1, { slant: -2, step: towers ? 5 : 9, opacity: towers ? 1 : 0.6 }),
      svg('path', { d: `M${along(-4, nose, surf, 4).map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`, fill: 'none', stroke: color, 'stroke-width': 2.6 }),
      LOOK.ink(12, FLOOR - 6, 'cold air', { color: LOOK.deep(COL.blue) }), LOOK.ink(W - 8, FLOOR - 20, 'warm air', { anchor: 'end', color: LOOK.deep(COL.parcel) }),
    );
  };
  const sample = Array.from({ length: 400 }, (_, i) => fbm(((i * 37) % 400) / 14, ((i * 91) % 150) / 14));
  let slope = 200 * Math.pow(25 / 200, 0.33);
  const paint = () => {
    const lift = frontLift(slope);
    const belt = nose - 3 * slope;
    // The same rain, gathered into cells as the lifting gets brisker: towers
    // drop it in a few downpours with dry air between, layers spread it evenly.
    const p = Math.max(0, Math.min(1, (lift.cmPerS - 6) / 16)) * 10;
    const mean = sample.reduce((s, n) => s + n ** p, 0) / sample.length;
    let peak = -Infinity;
    redraw(field, radarImage(0, 0, nose + 2, MAPH, 3, (x, y) => {
      const n = fbm(x / 14, y / 14);
      if (x < belt + (n - 0.5) * 40) return -Infinity;
      const v = rainDbz((lift.mmPerHour * n ** p) / mean) + (fbm(x / 10, y / 10) - 0.5) * 6;
      if (v > peak) peak = v;
      return v;
    }));
    const [warm, cold] = [slope >= 70, slope <= 55];
    side(p >= 2, warm ? COL.red : cold ? COL.blue : INK.ink);
    const width = Math.round(nose - belt);
    const from = Math.max(0, belt);
    const way: Pt[] = Array.from({ length: 11 }, (_, k) => [nose, -8 + k * (MAPH + 16) / 10] as const);
    redraw(over,
      warm || cold ? frontLine(way, warm ? 'warm' : 'cold', warm ? 1 : -1, { size: 8, gap: 34 }) : line(nose, 0, nose, MAPH, INK.ink, 2.6),
      warm ? gust(nose - 16, 22, nose - 62, 22, COL.red, 7) : cold ? gust(nose + 16, 22, nose + 62, 22, COL.blue, 7) : null,
      LOOK.ink(W - 8, 52, warm ? 'warm front,' : cold ? 'cold front,' : 'in between', { anchor: 'end', color: warm ? LOOK.deep(COL.red) : cold ? LOOK.deep(COL.blue) : INK.ink }),
      warm || cold ? LOOK.soft(W - 8, 67, warm ? 'moving left' : 'moving right', { anchor: 'end' }) : null,
      // The belt's width along the bottom, and the scale.
      svg('path', { d: `M${from},${MAPH - 5}H${nose}${belt > 0 ? `M${from},${MAPH - 11}v12` : ''}M${nose},${MAPH - 11}v12`, stroke: INK.ink, 'stroke-width': 2, fill: 'none' }),
      svg('rect', { x: nose - 116, y: MAPH - 27, width: 112, height: 17, rx: 3, fill: '#ffffff', opacity: 0.86 }), LOOK.ink(nose - 10, MAPH - 14, `rain ${width} km wide`, { anchor: 'end' }),
      svg('path', { d: `M${W - 58},${MAPH - 12}v5h50v-5`, fill: 'none', stroke: INK.soft, 'stroke-width': 1.4 }), LOOK.soft(W - 33, MAPH - 16, '50 km', { anchor: 'middle' }),
    );
    const typical = rainDbz(lift.mmPerHour);
    f.readout.textContent = p < 2
      ? `1 in ${slope.toFixed(0)}: a band ${width} km wide${belt < 0 ? ', wider than the picture' : ''}, mostly ${colorName(typical)}, about ${Math.round(typical)} dBZ: steady rain, ${lift.mmPerHour.toFixed(1)} mm an hour. A warm front looks like this.`
      : p < 6.5
        ? `1 in ${slope.toFixed(0)}: a band ${width} km wide, lumpy, with patches up to ${Math.round(peak)} dBZ (${colorName(peak)}) in a weaker field.`
        : `1 in ${slope.toFixed(0)}: a line only ${width} km wide, broken into cells of up to ${Math.round(peak)} dBZ (${colorName(peak)}) with little between them: showers and storms. A cold front looks like this.`;
    if (t.goal === 'cells' && p >= 6.5) t.done();
  };
  f.controls.append(slider('Steepness', 0, 1, 0.01, 0.33, (v) => `1 in ${Math.round(200 * Math.pow(25 / 200, v))}`, (v) => { slope = 200 * Math.pow(25 / 200, v); paint(); }, 'parcel').node);
  paint();
  return f.node;
});

// ---- A thunderstorm on radar ------------------------------------------------

export const stormRadarDiagram: FigureFactory = (ctx) => {
  const [W, H, GROUND, KM] = [400, 334, 238, 15.6];
  const d = LOOK.still(W, H);
  const yOf = (km: number) => GROUND - km * KM;
  const bell = (v: number, s: number) => Math.exp(-((v / s) ** 2));
  const mid = [74, 198, 322];
  // Each stage's echo, by distance from the tower's middle (units) and height (km).
  const stages: ((dx: number, km: number) => number)[] = [
    // Growing: the first rain forms high in the tower, where there is ice; none has reached the ground.
    (dx, km) => 38 * bell(dx, 15) * bell(km - 6, 1.5) + 4,
    // Mature: a core of heavy rain and hail from the ground up; a faint anvil drifting downwind.
    (dx, km) => Math.max((km < 9.5 ? 52 + 12 * bell(km - 5, 1.6) - 3 * Math.max(0, km - 7) : 0) * bell(dx, 15 + km * 0.6), (18 - dx * 0.05) * bell(km - 11.2, 0.6) * bell((dx - 16) / 44, 1)),
    // Dissipating: the downdraft has won; the last rain falls out of the bottom, the anvil lingers.
    (dx, km) => Math.max((km < 4 ? 34 - km * 3 : 0) * bell(dx, 22), 14 * bell(km - 11.2, 0.6) * bell((dx - 12) / 44, 1)),
  ];
  const base = yOf(1.3);
  const says = [['Growing', 'first echo high up;', 'dry at the ground'], ['Mature', 'a core from the', 'ground up, with hail'], ['Dissipating', 'the rain falls out;', 'the anvil lingers']] as const;
  d.svg.append(
    bands(W, GROUND),
    ...([[5, '5 km', 4.572, '15k ft'], [10, '10 km', 9.144, '30k ft']] as const).flatMap(([km, metric, ft, imperial]) => {
      const m = ctx.save.units === 'metric';
      const y = yOf(m ? km : ft);
      return [line(0, y, W, y, INK.soft, 0.8, { opacity: 0.35 }), LOOK.soft(6, y - 4, m ? metric : imperial)];
    }),
    tower(mid[0], base, yOf(0) - yOf(7), 32, 0, 8),
    tower(mid[1], base, yOf(0) - yOf(9.8), 42, 0, 5), anvil(mid[1], yOf(12), mid[1] - 46, mid[1] + 66, 24, 24),
    svg('g', { opacity: 0.5 }, tower(mid[2], yOf(5), yOf(0) - yOf(5.4), 22, 0, 12)), anvil(mid[2], yOf(12), mid[2] - 48, mid[2] + 66, 17, 24),
    ...mid.map((cx, k) => radarImage(cx - 48, 0, k ? 124 : 96, GROUND, 3, (x, y) => {
      const n = stages[k](x - cx, (GROUND - y) / KM) + (fbm(x / 9, y / 9) - 0.5) * 8;
      return n < 8 ? -Infinity : n;
    })),
    earth(W, GROUND, H),
    ...mid.flatMap((cx, k) => [LOOK.ink(cx, 20, says[k][0], { as: 'title', anchor: 'middle' }), LOOK.cream(cx, GROUND + 18, says[k][1], { anchor: 'middle' }), LOOK.cream(cx, GROUND + 33, says[k][2], { anchor: 'middle' })]),
    radarScale(12, H - 32, 376),
  );
  return { node: d.node };
};
