// Stills for why wind blows round a storm: the push on the air read off a map
// of isobars, how far the ground turns under you in a day by latitude, a low
// beside a high from above and from the side, and the jet stream in winter
// and in summer.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { contour, crossing } from './contour';
import { seaMap } from './coasts';
import { SEA } from './hurricane-art';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, TONES, bands, blend, heap, type Pt } from './look';
import { bend, earth, flow, gust, rainfall } from './storm-art';

/** Points on a spiral round `c` from radius `r0` to `r1`; `dir` 1 runs clockwise on the page. */
const spiral = (c: Pt, r0: number, r1: number, start: number, turns: number, dir: 1 | -1, flat = 1): Pt[] =>
  Array.from({ length: 41 }, (_, i) => {
    const [r, a] = [r0 + ((r1 - r0) * i) / 40, start + (dir * i * turns * 2 * Math.PI) / 40];
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * flat] as const;
  });

const big = (x: number, y: number, letter: string, color: string) => LOOK.ink(x, y, letter, { as: 'figure', anchor: 'middle', color: LOOK.deep(color) });

// ---- Air slides downhill ------------------------------------------------------
// What the reader should work out: the push crosses the lines at right angles,
// high to low, and is hardest where they crowd. The lines and the pushes both
// come out of one pressure field.

export const pressureMapDiagram: FigureFactory = () => {
  const [W, H, MAPH] = [400, 292, 236];
  const d = LOOK.still(W, H);
  const [L, Hc]: Pt[] = [[134, 118], [316, 128]];
  const p = (x: number, y: number) => {
    // The low is steep on its west side, the high broad.
    const low = ((x - L[0]) / (x < L[0] ? 46 : 84)) ** 2 + ((y - L[1]) / 66) ** 2;
    const high = ((x - Hc[0]) / 74) ** 2 + ((y - Hc[1]) / 74) ** 2;
    return 1010 - 23 * Math.exp(-low / 1.5) + 18 * Math.exp(-high / 1.6);
  };
  const box = { x: 0, y: 0, w: W, h: MAPH };
  const ink = LOOK.deep(COL.env);
  const levels = [992, 996, 1000, 1004, 1008, 1012, 1016, 1020, 1024];
  const push = (x: number, y: number) => {
    const e = 1;
    const down = (a: number, b: number): Pt => [-(p(a + e, b) - p(a - e, b)) / 2, -(p(a, b + e) - p(a, b - e)) / 2];
    const hard = Math.hypot(...down(x, y));
    const pts: Pt[] = [[x, y]];
    for (let i = 0; i < 14; i++) {
      const [a, b] = pts[pts.length - 1];
      const [u, v] = down(a, b);
      const len = Math.hypot(u, v) || 1;
      pts.push([a + (u / len) * (2.2 + hard * 3), b + (v / len) * (2.2 + hard * 3)]);
    }
    return flow(pts, COL.parcel, 3 + hard * 14);
  };
  const tint = (c: Pt, color: string) => [0, 1, 2, 3, 4].map((i) => svg('ellipse', { cx: c[0], cy: c[1], rx: 92 - i * 17, ry: 84 - i * 15, fill: color, opacity: 0.09 }));
  const labels = levels.flatMap((level) => {
    const at = level < 1010 ? crossing(p, level, L, [L[0] + 34, 0]) : crossing(p, level, Hc, [Hc[0] - 6, 0]);
    return at && at[1] > 14 ? [LOOK.soft(at[0], at[1] + 4, `${level}`, { anchor: 'middle', color: ink, edge: '#e9e2f2' })] : [];
  });
  d.svg.append(
    bands(W, MAPH), ...tint(L, COL.red), ...tint(Hc, COL.blue),
    ...levels.map((level) => svg('path', { d: contour(p, level, box), fill: 'none', stroke: ink, 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.75 })),
    push(40, 106), push(54, 172), push(64, 48), push(268, 96), push(262, 166), push(352, 128), push(322, 180),
    ...labels,
    big(L[0], L[1] + 10, 'L', COL.red), big(Hc[0], Hc[1] + 10, 'H', COL.blue),
    svg('rect', { x: 0, y: MAPH, width: W, height: H - MAPH, fill: COL.ground }),
    LOOK.cream(12, MAPH + 22, 'Air slides downhill, from high pressure to low,'),
    LOOK.pale(12, MAPH + 41, 'and hardest where the lines of equal pressure (hPa) crowd.'),
  );
  return { node: d.node };
};

// ---- How far the ground turns in a day -------------------------------------------

export const spinLatitudeDiagram: FigureFactory = () => {
  const [W, H] = [400, 300];
  const d = LOOK.still(W, H);
  const [C, R]: [Pt, number] = [[104, 152], 86];
  const violet = LOOK.deep(COL.env);
  const sphere = blend([0.85, 0.1, 0.2, 0.9], [[0, '#c4dbf4'], [0.5, SEA.lit], [1, SEA.deep]]);
  const at = (lat: number): Pt => [C[0] + Math.cos((lat * Math.PI) / 180) * R, C[1] - Math.sin((lat * Math.PI) / 180) * R];
  const row = (lat: number, y: number, name: string, says: string) => {
    const [x, yy] = at(lat);
    const [cx, r, turn] = [240, 29, Math.sin((lat * Math.PI) / 180)];
    // The part of a full turn the ground makes, anticlockwise from north.
    const rim = Array.from({ length: 61 }, (_, i): Pt => { const a = -Math.PI / 2 - (i / 60) * turn * 2 * Math.PI; return [cx + Math.cos(a) * r, y + Math.sin(a) * r]; });
    const wedge = turn > 0.99 ? svg('circle', { cx, cy: y, r, fill: COL.env, opacity: 0.3 }) : svg('path', { d: `M${cx},${y}L${rim.map((q) => q.map((v) => v.toFixed(1)).join(',')).join('L')}Z`, fill: COL.env, opacity: 0.3 });
    return [
      svg('path', { d: `M${x},${yy} L${cx - r - 6},${y}`, stroke: INK.ink, 'stroke-width': 1.1 }),
      svg('circle', { cx: x, cy: yy, r: 5, fill: COL.parcel, stroke: INK.cream, 'stroke-width': 1.6 }),
      svg('circle', { cx, cy: y, r, fill: TONES.lit, stroke: INK.ink, 'stroke-width': 1.3 }),
      ...(turn > 0.05 ? [wedge, flow(rim.map(([a, b]) => [cx + (a - cx) * 0.8, y + (b - y) * 0.8] as const).slice(0, turn > 0.99 ? 57 : 61), COL.env, 5)] : []),
      line(cx, y - r, cx, y, INK.ink, 1.6),
      LOOK.ink(280, y - 3, name), LOOK.soft(280, y + 13, says, { color: turn > 0.05 ? violet : INK.soft }),
    ];
  };
  const ring = (lat: number) => { const [x, y] = at(lat); const r = x - C[0]; return svg('path', { d: `M${C[0] - r},${y} A${r},${r * 0.16} 0 0 0 ${C[0] + r},${y}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.1, opacity: 0.75 }); };
  d.svg.append(
    bands(W, H), sphere.node,
    line(C[0], C[1] - R - 22, C[0], C[1] + R + 14, INK.ink, 1.6),
    svg('circle', { cx: C[0], cy: C[1], r: R, fill: sphere.fill }), ring(47), ring(0),
    flow(spiral([C[0], C[1] - R - 12], 19, 19, Math.PI * 1.1, 0.72, -1, 0.34), COL.env, 4),
    LOOK.ink(12, 26, 'the Earth turns'),
    LOOK.ink(280, 26, 'in one day'),
    ...row(90, 66, 'North Pole', 'one full turn'),
    ...row(47, 146, 'Washington', '¾ of a turn'),
    ...row(0, 226, 'Equator', 'no turn at all'),
    LOOK.soft(280, 175, '47° N'),
    LOOK.soft(12, H - 14, 'South of the equator the ground turns the other way.'),
  );
  return { node: d.node };
};

// ---- A low and a high -------------------------------------------------------------

export const lowHighDiagram: FigureFactory = () => {
  const [W, H, GROUND] = [400, 356, 330];
  const d = LOOK.still(W, H);
  const [L, Hc]: Pt[] = [[100, 104], [300, 104]];
  const blue = LOOK.deep(COL.blue);
  const disc = (c: Pt, color: string) => [0, 1, 2, 3].map((i) => svg('circle', { cx: c[0], cy: c[1], r: 80 - i * 18, fill: color, opacity: 0.09 }));
  const arms = (c: Pt, inward: boolean, color: string) => [0, 1, 2, 3].map((i) => {
    const start = (i * Math.PI) / 2 + 0.3;
    // Into a low: anticlockwise, winding in. Out of a high: clockwise, winding out.
    return flow(inward ? spiral(c, 74, 24, start, 0.3, -1) : spiral(c, 24, 76, start, 0.3, 1), color, 5.4);
  });
  d.svg.append(
    bands(W, H), ...disc(L, COL.red), ...disc(Hc, COL.blue),
    ...arms(L, true, COL.red), ...arms(Hc, false, COL.blue),
    big(L[0], L[1] + 9, 'L', COL.red), big(Hc[0], Hc[1] + 9, 'H', COL.blue),
    LOOK.ink(12, 20, 'from above'), LOOK.soft(388, 20, 'north is up', { anchor: 'end' }),
    line(12, 196, 388, 196, INK.soft, 1, { opacity: 0.45 }), line(200, 34, 200, GROUND - 8, INK.soft, 1, { opacity: 0.3 }),
    LOOK.ink(12, 214, 'from the side'),
    // The low: in, up, and out of the cloud it makes, rain.
    rainfall(66, 90, 268, GROUND - 3, { step: 8 }), rainfall(112, 138, 268, GROUND - 3, { step: 8 }),
    heap(100, 270, 36, 54, 11),
    gust(100, GROUND - 6, 100, 250, COL.red, 7),
    flow(bend([14, GROUND - 10], [60, GROUND - 9], [88, GROUND - 14]), COL.red, 5.4), flow(bend([186, GROUND - 10], [140, GROUND - 9], [112, GROUND - 14]), COL.red, 5.4),
    // The high: down and out.
    gust(300, 226, 300, GROUND - 22, COL.blue, 7),
    flow(bend([290, GROUND - 16], [262, GROUND - 9], [216, GROUND - 10]), COL.blue, 5.4), flow(bend([310, GROUND - 16], [338, GROUND - 9], [384, GROUND - 10]), COL.blue, 5.4),
    LOOK.ink(320, 256, 'clear', { color: blue }), LOOK.ink(320, 272, 'and dry', { color: blue }),
    earth(W, GROUND, H),
    LOOK.cream(100, GROUND + 18, 'in, anticlockwise, and up', { anchor: 'middle', color: LOOK.lit(COL.red) }),
    LOOK.cream(300, GROUND + 18, 'down, out, clockwise', { anchor: 'middle', color: LOOK.lit(COL.cold) }),
    LOOK.ink(166, 262, 'rain', { color: LOOK.deep(COL.rain), anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- The jet stream, winter and summer ----------------------------------------------

export const jetStreamDiagram: FigureFactory = () => {
  const [W, H, MAPH] = [400, 276, 236];
  const d = LOOK.still(W, H);
  const map = seaMap({ lon: [150, 250], lat: [22, 66], x: 0, y: 0, w: W, h: MAPH }, '#efe6d6', '#ffffff');
  // Mean paths by longitude, the winter one crossing the coast at Washington and Oregon.
  const river = (at: readonly (readonly [number, number])[]): Pt[] => Array.from({ length: 61 }, (_, i) => {
    const lon = at[0][0] + ((at[at.length - 1][0] - at[0][0]) * i) / 60;
    const j = Math.max(1, at.findIndex((q) => q[0] >= lon - 1e-6));
    const [a, b] = [at[j - 1], at[j]];
    const k = (1 - Math.cos(((lon - a[0]) / (b[0] - a[0])) * Math.PI)) / 2;
    return map.xy(lon, a[1] + (b[1] - a[1]) * k);
  });
  const winter = river([[149, 36], [176, 39], [204, 41], [230, 45.5], [247, 44.5]]);
  const summer = river([[149, 51], [178, 55], [208, 53], [233, 56], [246, 56]]);
  const [cold, warm] = [LOOK.deep(COL.env), LOOK.deep(COL.sunInk)];
  // Three storms riding the winter river, on its poleward side.
  const lows = [12, 27, 41].map((i): Pt => [winter[i][0], winter[i][1] - 27]);
  const seattle = map.xy(237.7, 47.6);
  const threads = (pts: Pt[]) => [-3, 3].map((o) => svg('path', { d: `M${pts.slice(12, 50).map(([x, y]) => `${x.toFixed(1)},${(y + o).toFixed(1)}`).join('L')}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1, opacity: 0.5 }));
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: SEA.lit }), map.land,
    ...[30, 40, 50, 60].flatMap((lat) => { const y = map.xy(150, lat)[1]; return [line(0, y, W, y, '#ffffff', 1, { opacity: 0.5 }), LOOK.soft(8, lat === 50 ? y + 13 : y - 4, `${lat}° N`, { color: INK.ink })]; }),
    flow(summer, COL.sun, 12), ...threads(summer), flow(winter, COL.env, 17), ...threads(winter),
    ...lows.flatMap(([x, y]) => [...[0, 1].map((k) => flow(spiral([x, y], 17, 11, Math.PI * k + 0.6, 0.34, -1), COL.red, 3)), LOOK.ink(x, y + 5, 'L', { anchor: 'middle', color: LOOK.deep(COL.red) })]),
    LOOK.ink(120, 28, 'summer: far to the north', { color: warm }),
    LOOK.ink(66, 180, 'winter: aimed at Washington and Oregon', { color: cold }),
    svg('circle', { cx: seattle[0], cy: seattle[1], r: 4, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.3 }),
    LOOK.ink(seattle[0] - 2, seattle[1] - 16, 'Seattle'),
    LOOK.ink(392, 28, 'North America', { anchor: 'end' }),
    svg('rect', { x: 0, y: MAPH, width: W, height: H - MAPH, fill: COL.ground }),
    LOOK.cream(12, MAPH + 25, 'The fast wind about 10 km up, and the lows it carries.'),
  );
  return { node: d.node };
};
