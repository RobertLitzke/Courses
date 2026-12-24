// Lesson 4, Seven trillion spores: how far a spore drifts as it falls (by its
// size and the wind), why gills must hang within a few degrees of vertical,
// and Buller's drop, the catapult that launches a spore (a still).

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { span } from '../../../../models/diagram-art/src/type';
import { drop, floor, notes, spore } from './pieces';
import { COL, figure, slider } from './kit';
import { INK, LOOK, mushroom, stipple } from './look';

const W = 400;

/**
 * How fast a spore of diameter `um` micrometers falls through still air, in
 * millimeters a second: Stokes's law for a small sphere a little denser than
 * water (1,100 kg per cubic meter) in air (viscosity 1.8e-5 Pa s).
 */
export function fallSpeed(um: number): number {
  const r = (um / 2) * 1e-6;
  return ((2 / 9) * 1100 * 9.81 * r * r) / 1.8e-5 * 1000;
}

/** How far a spore drifts, in meters, falling `heightCm` in a steady wind of `wind` meters a second. */
export function drift(um: number, heightCm: number, wind: number): number {
  const seconds = (heightCm / 100) / (fallSpeed(um) / 1000);
  return wind * seconds;
}

const meters = (m: number) => (m < 1 ? `${Math.round(m * 100)} cm` : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

/** Across the fall chart: distance on a squeezed scale, so 1 m, 10 m and 1 km are all on it. */
const CAP_X = 66;
const far = (m: number) => CAP_X + 20 + (300 * Math.log10(1 + m)) / Math.log10(1 + 2000);

export const fallFigure = figure(['tiny'], (_ctx, t) => {
  const f = LOOK.frame(W, 260, 4);
  const g = svg('g');
  f.svg.append(g);
  let size = 10;
  let wind = 1;
  let sawSmall = false;
  let sawBig = false;
  const height = 8;
  const ground = 186;
  const gills = 116;
  /** Where a spore of `um` is when it has fallen a share `k` of the way. */
  const at = (um: number, k: number) => [far(drift(um, height, wind) * k), gills + (ground - gills) * k] as const;
  const way = (um: number) => Array.from({ length: 61 }, (_, i) => at(um, (i / 60) ** 2).map((v) => v.toFixed(1)).join(',')).join('L');
  const violet = LOOK.deep(COL.spore);
  const paint = () => {
    const v = fallSpeed(size);
    const d = drift(size, height, wind);
    const s = height / 100 / (v / 1000);
    const end = far(d);
    // Beside the landing, clear of both paths where there is room.
    const name = end > 270 ? end - 132 : Math.max(end + 12, size > 10 && far(drift(10, height, wind)) - end < 130 ? far(drift(10, height, wind)) + 8 : 0);
    const time = s < 120 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`;
    redraw(g,
      ...floor(ground, 12),
      mushroom(CAP_X, ground + 2, 152),
      span(14, gills, 14, ground, INK.ink), LOOK.soft(18, 156, '8 cm'),
      // The wind: longer arrows for more of it.
      ...[0, 1, 2].map((i) => arrow(128 + i * 7, 50 + i * 10, 148 + i * 7 + wind * 22, 50 + i * 10, COL.water, 1.8)),
      LOOK.ink(128, 38, `wind ${wind.toFixed(1)} m/s`, { color: LOOK.deep(COL.water) }),
      // The spore in hand, magnified.
      spore(364, 48, size * 0.62, size * 0.86, 20),
      LOOK.ink(338, 40, `${size} µm`, { anchor: 'end', color: violet }), LOOK.soft(338, 55, 'magnified', { anchor: 'end' }),
      // A middling spore for comparison, then this one: nine places, equal times apart.
      ...(size !== 10 ? [svg('path', { d: `M${way(10)}`, fill: 'none', stroke: INK.soft, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' })] : []),
      svg('path', { d: `M${way(size)}`, fill: 'none', stroke: COL.spore, 'stroke-width': 1.3, opacity: 0.5 }),
      ...Array.from({ length: 8 }, (_, i) => { const [x, y] = at(size, i / 8); return svg('circle', { cx: x, cy: y, r: 3.4, fill: COL.spore, opacity: 0.45 + i * 0.06 }); }),
      spore(end, ground - 4, 4.6, 5.6),
      svg('rect', { x: name - 4, y: ground - 32, width: 118, height: 18, rx: 4, fill: '#f0ddd3', opacity: 0.85 }),
      LOOK.ink(name, ground - 18, `lands ${meters(d)} away`, { color: violet }),
      // The ground's scale.
      ...[[1, '1 m'], [10, '10 m'], [100, '100 m'], [1000, '1 km']].flatMap(([m, w]) => [line(far(m as number), ground, far(m as number), ground + 12, INK.ink, 1.3), LOOK.soft(far(m as number), ground + 26, w as string, { anchor: 'middle' })]),
      LOOK.soft(388, ground + 42, 'distance, on a squeezed scale', { anchor: 'end' }),
      LOOK.ink(12, 251, `It falls ${v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : Math.round(v)} mm a second: ${time} to the ground`),
      ...(size !== 10 ? [line(300, 87, 316, 87, INK.soft, 1.3, { 'stroke-dasharray': '4 4' }), LOOK.soft(321, 91, 'a 10 µm one')] : []),
    );
    if (size <= 4) sawSmall = true;
    if (size >= 20) sawBig = true;
    f.readout.textContent = size <= 4
      ? `A spore this small falls so slowly that any breeze carries it ${meters(d)} before it lands, and the faintest updraft lifts it. Once above the trees, such spores can travel for days.`
      : size >= 20
        ? `A big spore falls fast and lands within ${meters(d)}. Most fungi with spores this large spread them some other way: by animals, insects or rain splash.`
        : `Fall speed goes with the square of size: halve a spore's width and it falls four times slower, so it drifts four times as far.`;
    if (sawSmall && sawBig) t.done();
  };
  const sz = slider('Spore size', 2, 30, 1, size, (v) => `${v} µm`, (v) => { size = v; paint(); }, 'spore');
  const wd = slider('Wind under the trees', 0.2, 3, 0.2, wind, (v) => `${v.toFixed(1)} m/s`, (v) => { wind = Math.round(v * 10) / 10; paint(); }, 'water');
  f.controls.append(sz.node, wd.node);
  paint();
  return f.node;
});

// ---- Gills that hang straight -----------------------------------------------------------------------

/** Gill depth and gap in millimeters, and how far a spore is shot out before it falls. */
export const GILL = { depth: 8, gap: 0.6, shot: 0.1 } as const;

/**
 * The share of spores that fall clear of the gills when the cap is tilted
 * `deg` degrees. Spores are shot from both faces of each gap. On the face that
 * leans out over the gap, a falling spore meets its own gill again unless it
 * starts within (shot / tan) of the bottom; on the other face it has the gap's
 * width less the shot to fall through before the leaning gill opposite catches it.
 */
export function escape(deg: number): number {
  const tan = Math.tan((deg * Math.PI) / 180);
  if (tan === 0) return 1;
  const clear = (room: number) => Math.min(1, room / (GILL.depth * tan));
  return (clear(GILL.shot) + clear(GILL.gap - GILL.shot)) / 2;
}

// What the reader should be able to feel: how little it takes. Gills are such
// deep, narrow slots that a lean nobody would notice on the mushroom already
// drops most of its spores onto a gill. The reader tilts the cap and watches
// both: the slot, magnified, and the whole mushroom at the same angle.
export const gillFigure = figure(['tilt'], (_ctx, t) => {
  const f = LOOK.frame(W, 246, 4);
  const g = svg('g');
  f.svg.append(g);
  let tilt = 0;
  const paint = () => {
    const share = escape(tilt);
    const tan = Math.tan((tilt * Math.PI) / 180);
    // Drawn stretched sideways: across 66 units a millimeter, down 19.
    const top = 40;
    const X = (mm: number) => 104 + mm * 66;
    const Y = (mm: number) => top + mm * 19;
    const face = (gill: number, y: number) => gill * GILL.gap + y * tan;
    const [caught, clear]: SVGElement[][] = [[], []];
    for (let k = 0; k < 6; k++) {
      const fromLeft = k % 2 === 0;
      const y0 = GILL.depth * (0.12 + 0.76 * (Math.floor(k / 2) / 2)) + (fromLeft ? 0 : 0.5);
      const xs = fromLeft ? face(0, y0) + GILL.shot : face(1, y0) - GILL.shot;
      // Where it meets a gill face, falling straight down.
      const room = fromLeft ? GILL.shot : GILL.gap - GILL.shot;
      const hitY = tan > 0 ? y0 + room / tan : Infinity;
      const blocked = hitY < GILL.depth;
      const endY = blocked ? hitY : GILL.depth + 0.75;
      const x = X(xs) + (blocked ? 0 : (k - 2.5) * 0.6);
      (blocked ? caught : clear).push(
        line(X(fromLeft ? face(0, y0) : face(1, y0)), Y(y0), X(xs), Y(y0), COL.spore, 1.4),
        line(X(xs), Y(y0), x, Y(endY), COL.spore, 1.4, blocked ? {} : { 'stroke-dasharray': '4 3' }),
        spore(x, Y(endY), 3.8, 4.8),
        ...(blocked ? [svg('path', { d: `M${x - 7},${Y(endY) - 7}l14,14 m0,-14l-14,14`, stroke: INK.ink, 'stroke-width': 1.6 })] : []),
      );
    }
    const gill = (n: number) => {
      const [a, b] = [X(face(n, 0)), X(face(n, GILL.depth))];
      const side = n ? 13 : -13;
      return svg('path', { d: `M${a},${top} L${b},${Y(GILL.depth)} q${side / 2},7 ${side},0 L${a + side},${top} Z`, fill: '#cf9a74', stroke: COL.cap, 'stroke-width': 1.2 });
    };
    redraw(g,
      // The cap's flesh above, and the two gills hanging from it.
      svg('path', { d: `M44,${top} V22 Q120,8 262,24 V${top} Z`, fill: COL.cap }),
      stipple([46, 18, 214, 21], () => 0.3, '#4a2418', { size: 1, gap: 2.6, opacity: 0.6 }),
      gill(0), gill(1), ...caught, ...clear,
      // The two measures that make the slot deep and narrow.
      span(30, top, 30, Y(GILL.depth), INK.ink), LOOK.ink(12, 213, `${GILL.depth} mm deep`),
      span(X(0) + 1, top - 7, X(GILL.gap) - 1, top - 7, INK.cream), LOOK.cream(X(GILL.gap) + 8, top - 4, `gap ${GILL.gap} mm`),
      LOOK.ink(388, 74, `${Math.round(share * 100)}%`, { as: 'figure', anchor: 'end' }),
      LOOK.ink(388, 91, 'fall clear', { anchor: 'end' }),
      LOOK.soft(388, 31, `tilt ${tilt}°`, { anchor: 'end' }),
      // The whole mushroom at the same angle, beside one standing straight.
      mushroom(334, 196, 76, { lean: tilt }),
      svg('path', { d: 'M334,194 V106', stroke: INK.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }),
      svg('path', { d: 'M296,197 H372', stroke: COL.wood, 'stroke-width': 1.5 }),
      LOOK.ink(388, 213, 'the same tilt', { anchor: 'end' }),
      LOOK.soft(388, 238, `two gills, edge on, stretched sideways; each spore shot ${GILL.shot} mm`, { anchor: 'end' }),
    );
    f.readout.textContent = tilt === 0
      ? 'Hanging straight, every spore shot into the gap falls clear below the cap. Lean the mushroom until most of them land on a gill instead.'
      : share > 0.5
        ? `The gills now lean into the falling spores, and those shot from the overhanging face land back on their own gill. ${Math.round(share * 100)}% still fall clear.`
        : `${tilt <= 6 ? `Only ${tilt}°, a lean you would hardly notice on the mushroom, and` : `At ${tilt}°`} most of the spores land on a gill: ${Math.round(share * 100)}% fall clear. The slot is so deep and narrow that a small tilt closes it.`;
    if (share < 0.5) t.done();
  };
  const ts = slider('Tilt of the cap', 0, 12, 1, tilt, (v) => `${v}°`, (v) => { tilt = v; paint(); }, 'cap');
  f.controls.append(ts.node);
  paint();
  return f.node;
});

// ---- Buller's drop (still) ------------------------------------------------------------------------

export const launchStill = () => {
  const s = LOOK.still(W, 262);
  const base = 170;
  const step = (x: number, title: string, body: readonly string[], n: number): SVGElement[] => {
    const lit = '#fbf0dc';
    const sx = x + 14;
    return [
      LOOK.ink(x, 24, title, { as: 'title', anchor: 'middle' }),
      // The cell on the gill, its prong, and the spore.
      svg('path', { d: `M${x - 20},${base} V122 Q${x - 18},104 ${x - 4},103 L${x - 1},92 L${x + 5},103 Q${x + 18},106 ${x + 18},122 V${base} Z`, fill: lit, stroke: COL.hypha, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
      stipple([x - 18, 108, 36, base - 110], (px) => 0.4 * Math.max(0, (px - x) / 18), COL.cap, { size: 1, gap: 2.6 }),
      ...(n < 3 ? [spore(sx, 68, 13, 19, 22)] : [spore(x + 44, 56, 13, 19, 62)]),
      ...(n === 1 ? [drop(x - 4, 86, 7, 7), drop(sx + 14, 61, 5, 11, 22), ...LOOK.tag([x - 6, 84], [x - 20, 60], 'drop', [], { anchor: 'end', color: LOOK.deep(COL.water) }), LOOK.ink(x + 38, 48, 'film', { color: LOOK.deep(COL.water) })] : []),
      ...(n === 2 ? [drop(sx + 11, 60, 8, 14, 22), svg('path', { d: `M${x - 9},88 C${x - 26},66 ${x - 14},42 ${x + 7},38 m-8,-2 l8,2 l-5,7`, stroke: INK.ink, 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), LOOK.ink(x - 24, 56, 'weight', { anchor: 'end' }), LOOK.ink(x - 24, 70, 'shifts', { anchor: 'end' })] : []),
      ...(n === 3 ? [drop(x + 50, 47, 13, 9, 30), arrow(x + 4, 84, x + 26, 68, INK.ink, 2), span(x - 1, 100, x + 52, 100, INK.ink), LOOK.ink(x + 26, 117, '0.1 mm', { edge: LOOK.paper[0] })] : []),
      ...notes(x, 192, body, { anchor: 'middle' }),
    ];
  };
  s.svg.append(
    ...step(66, '1. Two drops', ['A drop grows at the', 'spore’s base; a film', 'of water spreads', 'on its side.'], 1),
    ...step(200, '2. They merge', ['The drop runs into the', 'film. Its weight shifts', 'in a few millionths', 'of a second.'], 2),
    ...step(328, '3. Launched', ['The jolt snaps the', 'spore off, out into', 'the gap between', 'the gills.'], 3),
  );
  return { node: s.node };
};
