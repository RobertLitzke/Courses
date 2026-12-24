// Figures for tornadoes: a roll of air laid on its side by the wind changing
// with height, and taken up by a storm's updraft; a supercell from the side
// with its wall cloud; its hook on the radar; and the scale tornadoes are
// rated on by the damage they do. The squeezed column is in skater.ts.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { radarImage, redraw } from './draw';
import { COL, figure, slider, tint, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, bands, blend, heap, wind, type Pt } from './look';
import { radarScale } from './radar-art';
import { anvil, bend, dusklight, earth, flow, gust, rainfall, tower } from './storm-art';

/** An arrow most of the way round an ellipse; `dir` 1 runs clockwise on the page. `from` is where it starts, radians. */
export function whirl(cx: number, cy: number, rx: number, ry: number, dir: 1 | -1, color: string, wide = 5, from = 0, edge = '#ffffff'): SVGElement {
  const pts = Array.from({ length: 41 }, (_, i): Pt => { const a = from + (dir * i * 1.62 * Math.PI) / 40; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  return svg('path', { d: wind(pts, wide, 2.4), fill: color, stroke: edge, 'stroke-width': 1, 'stroke-opacity': 0.75 });
}

// ---- The roll stood on end ------------------------------------------------------
// What the reader should work out: the updraft turns only if the roll lies
// along the air flowing in, and that takes a wind that turns with height.

export const shearRollFigure = figure(['spin'], (ctx, t) => {
  const [W, H, GROUND, MID] = [400, 290, 218, 158];
  const f = LOOK.frame(W, H, 4);
  let shear = 10;
  let turn = 0;
  const g = svg('g');
  const spin = svg('g');
  const [violet, orange] = [LOOK.deep(COL.env), LOOK.deep(COL.parcel)];
  f.svg.append(
    bands(W, GROUND), svg('rect', { x: 0, y: GROUND, width: MID, height: H - GROUND, fill: COL.ground }),
    svg('rect', { x: MID, y: 0, width: W - MID, height: H, fill: '#efe3e4' }), line(MID, 0, MID, H, '#ffffff', 2),
    LOOK.ink(12, 24, 'from the side', { as: 'title' }), LOOK.ink(MID + 12, 24, 'from above', { as: 'title' }), g, spin,
  );
  const [CX, CY] = [268, 134];
  /** An arrow that goes round (x, y) at `rate` radians a second. It is drawn once and turned. */
  const about = (x: number, y: number, r: number, dir: 1 | -1, wide: number, color: string, rate: number, from = 0) => {
    const node = svg('g', {}, whirl(0, 0, r, r, dir, color, wide));
    let at = from;
    return { node, go: (dt: number) => { at += dt * rate * dir; node.setAttribute('transform', `translate(${x} ${y}) rotate(${((at * 180) / Math.PI).toFixed(2)})`); } };
  };
  let spins: ReturnType<typeof about>[] = [];
  /** The arrows that go round. */
  const turning = () => {
    const strong = Math.min(1, shear / 50);
    const [along, across] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
    spins = !shear ? [] : [
      about(104, 160, 27, 1, 3 + strong * 5, COL.env, 1.5 + shear / 10),
      // The two legs of the arch, on the roll. Tilting gives the leg to the right of the wind's change the anticlockwise turn.
      ...(across > 0.25 ? [about(CX - across * 44, CY - along * 44, 14, 1, 2.6 + across * strong * 3.4, COL.env, 9), about(CX + across * 44, CY + along * 44, 14, -1, 2.6 + across * strong * 3.4, COL.env, 9, Math.PI)] : []),
      ...(along > 0.25 ? [about(CX, CY, 25, -1, 3 + along * strong * 5, COL.red, 3 + along * shear / 10)] : []),
    ];
    redraw(spin, ...spins.map((s) => s.node));
    spins.forEach((s) => s.go(0));
  };
  const motion = stir(f.node, ctx, (dt) => spins.forEach((s) => s.go(dt)), 3);
  const paint = () => {
    const a = (turn * Math.PI) / 180;
    const [along, strong] = [Math.sin(a), Math.min(1, shear / 50)];
    // The roll lies square to the way the wind changes with height.
    const [rx, ry] = [Math.cos(a) * 74, Math.sin(a) * 74];
    const o: Pt = [352, 86];
    const high = 14 + shear * 0.42;
    redraw(g,
      ...[0, 1, 2].map((k) => gust(12, 200 - k * 56, 34 + (k * shear) / 1.6, 200 - k * 56, INK.ink, 5)),
      LOOK.soft(12, 72, shear ? 'faster higher up' : 'the same all the way up'),
      ...(shear ? [LOOK.cream(12, GROUND + 19, 'the wind rolls the air', { color: NIGHT.env }), LOOK.pale(12, GROUND + 35, 'like a pencil under'), LOOK.pale(12, GROUND + 50, 'a hand')] : [LOOK.cream(12, GROUND + 19, 'nothing rolls the air')]),
      // From above: the roll under the updraft, and the warm air flowing in from the south.
      ...(shear ? [line(CX - rx, CY - ry, CX + rx, CY + ry, COL.env, 9 + strong * 8, { opacity: 0.34, 'stroke-linecap': 'round' })] : []),
      svg('circle', { cx: CX, cy: CY, r: 34, fill: tint(COL.parcel, 0.3), stroke: COL.parcel, 'stroke-width': 2 }),
      LOOK.ink(CX + 4, CY - 44, 'the updraft', { anchor: 'middle', color: orange, edge: '#efe3e4' }),
      gust(CX, 266, CX, 184, COL.parcel, 7),
      LOOK.ink(CX + 14, 262, 'warm air flows in', { color: orange }),
      ...(shear ? [LOOK.ink(turn > 60 ? CX - 14 : 172, turn > 60 ? CY + 68 : CY + (turn ? 62 : 40), 'the roll', { color: violet, anchor: turn > 60 ? 'end' : 'start' })] : []),
      // Which way the wind blows, low and high.
      gust(o[0], o[1], o[0] + Math.sin(a) * high, o[1] - Math.cos(a) * high, COL.env, 8),
      gust(o[0], o[1], o[0], o[1] - 24, INK.ink, 3.4),
      svg('circle', { cx: o[0], cy: o[1], r: 2.6, fill: INK.ink }),
      LOOK.ink(352, 104, 'wind low', { anchor: 'middle' }), LOOK.ink(352, 119, 'and high', { anchor: 'middle', color: violet }),
    );
    turning();
    f.readout.textContent = shear === 0
      ? 'The wind is the same at every height: nothing rolls the air over, and nothing spins.'
      : along < 0.25
        ? 'The roll lies across the warm inflow. The updraft lifts it in an arch, and its two legs spin opposite ways on either side of the updraft. The storm tends to split in two.'
        : along > 0.9
          ? 'The wind turns as it climbs, so the roll lies along the warm inflow, and the updraft swallows it end on. Now the whole updraft spins, anticlockwise: a mesocyclone.'
          : 'The roll lies partly along the inflow: the updraft takes up some of its spin, and begins to turn.';
    if (t.goal === 'spin' && shear * along >= 30) t.done();
  };
  f.controls.append(
    slider('Wind change near the ground', 0, 60, 5, shear, (v) => `${v} km/h`, (v) => { shear = v; paint(); motion.wake(); }, 'ink').node,
    slider('How far the wind turns with height', 0, 90, 15, turn, (v) => `${v}°`, (v) => { turn = v; paint(); motion.wake(); }, 'env').node,
  );
  paint();
  return f.node;
});

// ---- A supercell from the side ------------------------------------------------------
// What the reader should work out: where to look. Rain falls at the front, the
// warm air goes in at the back, and the tornado hangs under that rain-free part.

export const supercellDiagram: FigureFactory = () => {
  const [W, H, GROUND, BASE] = [400, 318, 268, 200];
  const d = LOOK.still(W, H, LOOK.dusk);
  const dark = blend([0, 0, 1, 1], [[0, '#a693c6'], [1, '#5b4a86']]);
  const funnel = blend([0, 0, 1, 0], [[0, '#7a6a9c'], [0.6, '#b9a9cf'], [1, '#e3d3e0']]);
  d.svg.append(
    ...dusklight(W, GROUND), dark.node, funnel.node,
    rainfall(238, 326, BASE - 4, GROUND, { color: NIGHT.rain, step: 6, slant: -5 }),
    rainfall(292, 352, 96, GROUND, { color: NIGHT.rain, step: 9, slant: -10, opacity: 0.35 }),
    tower(158, BASE, 134, 74, 34, 6), heap(256, BASE, 74, 60, 11),
    heap(196, 74, 30, 26, 4),
    anvil(194, 66, 96, 398, 58, 26),
    // The wall cloud, and the tornado under it.
    svg('path', { d: `M96,${BASE - 3}C110,${BASE + 4} 168,${BASE + 4} 184,${BASE - 3}C178,${BASE + 10} 168,${BASE + 20} 158,${BASE + 20}H116C108,${BASE + 18} 100,${BASE + 8} 96,${BASE - 3}Z`, fill: dark.fill }),
    svg('path', { d: `M126,${BASE + 18}C130,${BASE + 34} 124,${BASE + 50} 128,${GROUND}H135C135,${BASE + 50} 146,${BASE + 34} 150,${BASE + 18}Z`, fill: funnel.fill }),
    svg('ellipse', { cx: 131, cy: GROUND, rx: 17, ry: 5, fill: '#8a6a86' }),
    earth(W, GROUND, H),
    flow(bend([8, GROUND - 12], [96, GROUND - 14], [142, BASE - 10], 22), NIGHT.parcel, 7, INK.ink), gust(150, BASE - 16, 176, 100, NIGHT.parcel, 9, INK.ink),
    whirl(163, 150, 40, 12, -1, COL.env, 6, -0.2, INK.cream),
    flow(bend([52, 112], [66, 158], [92, BASE + 24]), COL.ice, 6, INK.cream),
    LOOK.cream(8, 96, 'cold air sinks'), LOOK.pale(8, 111, 'at the back', { edge: LOOK.dusk[0] }),
    LOOK.cream(8, GROUND - 47, 'warm,', { color: NIGHT.parcel }), LOOK.cream(8, GROUND - 32, 'damp air in', { color: NIGHT.parcel }),
    LOOK.ink(212, 140, 'the updraft', { edge: '#f1dfe8' }), LOOK.ink(212, 155, 'turns', { edge: '#f1dfe8' }),
    LOOK.cream(192, BASE + 21, 'wall cloud', { edge: LOOK.dusk[1] }), line(188, BASE + 16, 166, BASE + 12, INK.cream, 1.2),
    LOOK.cream(131, GROUND + 17, 'tornado', { anchor: 'middle' }), LOOK.cream(282, GROUND + 17, 'rain and hail', { anchor: 'middle', color: NIGHT.rain }),
    LOOK.pale(12, H - 10, 'back of the storm'), LOOK.pale(388, H - 10, 'front', { anchor: 'end' }),
    gust(196, H - 14, 262, H - 14, INK.cream, 5, INK.ink), LOOK.cream(190, H - 10, 'it moves', { anchor: 'end' }),
    LOOK.cream(196, 28, 'top pushed up by the updraft', { anchor: 'middle' }), LOOK.cream(388, 50, 'anvil', { anchor: 'end' }),
  );
  return { node: d.node };
};

// ---- The hook on the radar ---------------------------------------------------------
// What the reader should work out: the clear notch inside the hook is the
// updraft, so the danger is at the hook's tip and not in the heaviest rain.

export const hookEchoDiagram: FigureFactory = () => {
  const [W, H, MAPH] = [400, 300, 246];
  const d = LOOK.still(W, H, LOOK.dusk);
  const [cx, cy] = [254, 104];
  const [hx, hy] = [cx - 50, cy + 50];
  // The storm's echo: a broad blob of rain to the northeast, and a hook of rain wrapped round the rotating updraft at its southwest corner.
  const dbz = (x: number, y: number) => {
    const [dx, dy] = [(x - cx) / 84, (y - cy) / 55];
    const body = 62 - 30 * (dx * dx + dy * dy);
    const r = Math.hypot(x - hx, y - hy);
    // The rain is blown round the back, west side of the updraft and on under it; the warm air's way in is left open to the southeast.
    const ang = Math.atan2(y - hy, hx - x);
    const onArc = ang > -1.1 && ang < 2.5 ? Math.exp(-(((r - 30) / 10) ** 2)) : 0;
    const notch = Math.min(1, Math.exp(-((r / 18) ** 2)) + Math.exp(-((Math.hypot(x - hx - 30, y - hy - 8) / 15) ** 2)));
    return Math.max(body - 40 * notch, 56 * onArc - 60 * notch);
  };
  const note = (x: number, y: number, name: string, sub: string[], at: Pt, color: string = INK.cream) => [
    svg('path', { d: `M${at.join(',')}L${x + 2},${y - 5}`, stroke: INK.cream, 'stroke-width': 1.3 }), svg('circle', { cx: at[0], cy: at[1], r: 2.8, fill: INK.cream }),
    LOOK.cream(x, y, name, { anchor: 'end', color }), ...sub.map((s, i) => LOOK.pale(x, y + 15 + i * 15, s, { anchor: 'end' })),
  ];
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: '#1d1744', opacity: 0.5 }),
    ...[60, 120, 180].map((r) => svg('circle', { cx: hx, cy: hy, r, fill: 'none', stroke: INK.pale, 'stroke-width': 0.8, opacity: 0.22 })),
    radarImage(40, 10, 360, 232, 4, dbz),
    whirl(hx, hy, 13, 13, -1, '#ffffff', 4, 0.3, INK.ink),
    ...note(140, 128, 'the updraft,', ['turning, rain-free:', 'any tornado here'], [hx - 10, hy - 6]),
    ...note(140, 204, 'the hook', ['rain wrapped round', 'the updraft'], [hx - 4, hy + 32]),
    LOOK.ink(cx + 26, cy - 4, 'heavy rain', { anchor: 'middle', color: '#ffffff', edge: '#4a0c18' }), LOOK.ink(cx + 26, cy + 12, 'and hail', { anchor: 'middle', color: '#ffffff', edge: '#4a0c18' }),
    gust(374, 236, 374, 206, INK.cream, 4, INK.ink), LOOK.cream(374, 196, 'N', { anchor: 'middle' }),
    svg('rect', { x: 0, y: MAPH, width: W, height: H - MAPH, fill: COL.ground }),
    radarScale(14, MAPH + 21, 372),
  );
  return { node: d.node };
};

// ---- Rated by the damage -------------------------------------------------------------
// What the reader should work out: the rating is read off the wreckage, and
// the wind is only what engineers reckon could have done it.

/** The Enhanced Fujita scale: estimated gust speeds, m/s, from the damage. */
export const EF: [string, number, string][] = [
  ['EF0', 29, 'shingles off, branches down'],
  ['EF1', 38, 'roofs peeled, mobile homes overturned'],
  ['EF2', 50, 'roofs off, big trees snapped'],
  ['EF3', 61, 'walls down, trains overturned'],
  ['EF4', 75, 'houses leveled'],
  ['EF5', 90, 'houses swept off their foundations'],
];
export function efRating(ms: number): string | null {
  let out: string | null = null;
  for (const [name, from] of EF) if (ms >= from) out = name;
  return out;
}

export const efScaleDiagram: FigureFactory = () => {
  const [W, H] = [400, 300];
  const d = LOOK.still(W, H);
  const x0 = 64;
  const X = (ms: number) => x0 + (ms / 115) * 324;
  d.svg.append(
    bands(W, H), LOOK.ink(12, 24, 'Strongest gust, km/h, judged from the damage', { as: 'title' }),
    line(x0, 36, x0, H - 34, INK.ink, 1.3),
    ...EF.flatMap(([name, from, damage], i) => {
      const y = 42 + i * 36;
      const to = EF[i + 1]?.[1];
      const color = ['#f6cdbd', '#efa88f', '#e6876c', '#d9654c', '#bf4532', '#96291f'][i];
      const kmh = `${Math.round(from * 3.6)}${to ? `–${Math.round(to * 3.6) - 1}` : '+'}`;
      return [
        LOOK.ink(x0 - 10, y + 19, name, { as: 'title', anchor: 'end' }),
        svg('rect', { x: x0, y, width: X(from) - x0, height: 14, fill: color }),
        // The stretch of speeds that gets this rating.
        svg('rect', { x: X(from), y, width: X(to ?? 108) - X(from), height: 14, fill: color, opacity: 0.45 }),
        LOOK.ink(X(to ?? 108) + (i === 5 ? -6 : 7), y + 12, kmh, i === 5 ? { anchor: 'end' } : {}),
        LOOK.soft(x0 + 6, y + 28, damage, { color: INK.ink }),
      ];
    }),
    LOOK.soft(12, H - 12, 'Estimated from the wreckage, never measured.'),
  );
  return { node: d.node };
};
