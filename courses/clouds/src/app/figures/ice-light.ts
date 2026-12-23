// Two live figures for the high floor: falling ice drawn out into mares'
// tails, and one crystal bending a ray of sunlight.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { ICE_N, deviation, minimumDeviation, refract, type V } from '../../core/optics';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { glowLine, pathOf } from '../../../../../models/diagram-art/src/lines';
import { hexagon, redraw } from './draw';
import { figure, slider } from './kit';
import { INK, LOOK, NIGHT, TONES, blend, type Pt } from './look';
import { gust } from './storm-art';

// ---- Mares' tails ------------------------------------------------------------------
// What the reader should work out: the tail is the path of falling crystals.
// Where the wind is slower lower down they lag behind the tuft that drops
// them, and the more slowly they fall the farther they lag.

export const streaksFigure = figure(['hooks'], (_ctx, t) => {
  const [W, H, TOP] = [400, 300, 44];
  const f = LOOK.frame(W, H, 3, ['#34408a', '#9a86c0']);
  let shear = 0.1;
  let fall = 0.5;
  const sheen = blend([0, 0, 1, 0], [[0, '#2c2f74', 0.75], [0.26, '#2c2f74', 0.45], [0.4, '#2c2f74', 0]]);
  const g = svg('g');
  f.svg.append(sheen.node, svg('rect', { x: 0, y: 0, width: W, height: H, fill: sheen.fill }), g);
  /** Where a crystal is after falling `z` units: the wind it has lost adds up the longer it takes. */
  const lag = (z: number, vs: number) => (shear * 0.0048 * z * z * 70) / vs;
  const paint = () => {
    const vs = 40 + fall * 60;
    const deep = Math.min(H - TOP + 20, vs * 3.1); // a crystal lasts so long, then is gone
    const fine = 0.7 + fall * 0.5;
    const tail = (x: number, y: number, k: number, wide: number, opacity: number) => {
      const n = 26;
      const pts = Array.from({ length: n + 1 }, (_, i) => { const z = (deep * k * i) / n; return [x - lag(z, vs), y + z, wide * fine * (1 - i / n) ** 0.8] as const; });
      return svg('path', { d: `M${[...pts.map(([a, b, r]) => [a - r, b] as const), ...pts.map(([a, b, r]) => [a + r, b] as const).reverse()].map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}Z`, fill: TONES.lit, opacity });
    };
    const tufts: readonly Pt[] = [[166, 8], [238, -6], [362, 4]];
    const plume = ([x, dy]: Pt, i: number) => {
      const y = TOP + dy;
      return [
        ...[-13, -8, -3, 2, 7, 12].map((o, j) => tail(x + o, y + 4 + ((j * 7 + i * 3) % 5), 0.66 + ((j * 5 + i * 2) % 7) * 0.055, 2 + ((j * 3) % 4) * 0.8, 0.34 + ((j * 2) % 3) * 0.12)),
        ...[[-10, 1, 8], [-1, -3, 10], [9, 0, 8], [3, 4, 8]].map(([a, b, r]) => svg('ellipse', { cx: x + a, cy: y + b, rx: r * 1.15, ry: r * 0.72, fill: TONES.lit })),
      ];
    };
    // One tail is followed crystal by crystal, at equal times.
    const [hx, hy] = [302, TOP + 2];
    const steps = [0, 1, 2, 3, 4].map((k) => (deep * 0.92 * k) / 4).map((z): Pt => [hx - lag(z, vs), hy + z]);
    redraw(g,
      ...tufts.flatMap(plume), ...plume([hx, 2], 5),
      ...steps.map(([x, y]) => hexagon(x, y, 5 + fall * 3.5, { fill: '#3b4a96', stroke: NIGHT.ice, 'stroke-width': 2 })),
      ...[0, 1, 2, 3].map((i) => { const y = TOP + 6 + i * 66; return gust(12, y, 12 + 78 * (1 - (shear * 0.86 * i) / 3), y, INK.cream, 7 - shear * i * 0.9, '#34408a'); }),
      LOOK.cream(12, 30, 'the wind'),
      LOOK.pale(12, TOP + 226, shear < 0.25 ? 'the same all' : 'slower lower', { color: INK.cream }), LOOK.pale(12, TOP + 241, shear < 0.25 ? 'the way down' : 'down', { color: INK.cream }),
      LOOK.cream(hx, 26, 'ice forms here', { anchor: 'middle' }),
      LOOK.cream(388, H - 26, 'one crystal,', { anchor: 'end', color: NIGHT.ice }), LOOK.cream(388, H - 11, 'falling', { anchor: 'end', color: NIGHT.ice }),
    );
    f.readout.textContent = shear < 0.25
      ? 'Little change in wind with height: the ice falls nearly straight down in streaks below each tuft.'
      : shear < 0.6
        ? 'The wind slows lower down, so falling crystals drift back behind their tuft and the streaks curve.'
        : 'Strong shear: long sweeping tails ending in a hook where the crystals formed. Mares’ tails: cirrus uncinus, Latin for hooked.';
    if (t.goal === 'hooks' && shear >= 0.6) t.done();
  };
  f.controls.append(
    slider('Wind shear', 0, 1, 0.01, shear, (v) => (v < 0.25 ? 'little' : v < 0.6 ? 'some' : 'strong'), (v) => { shear = v; paint(); }, 'ice').node,
    slider('Crystal size', 0, 1, 0.01, fall, (v) => (v < 0.35 ? 'tiny, falls slowly' : v < 0.7 ? 'medium' : 'large, falls fast'), (v) => { fall = v; paint(); }, 'ice').node,
  );
  paint();
  return f.node;
});

// ---- One crystal, one ray ------------------------------------------------------------
// What the reader should work out: there is a least bend, about 22°, and near
// it turning the crystal hardly changes the bend, so light piles up there.
// The ray is worked out in the crystal's own frame, then the whole picture is
// turned so that the sunlight always comes in level and the crystal turns.

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
const unit = (deg: number): V => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

export const prismFigure = figure(['min'], (_ctx, t) => {
  const [W, H, R] = [400, 344, 56];
  const f = LOOK.frame(W, H, 3, LOOK.dusk);
  const g = svg('g');
  const C: V = [186, 96];
  const verts: V[] = Array.from({ length: 6 }, (_, k) => mul(unit(60 * k), R));
  const [nIn, nOut] = [unit(150), unit(30)]; // outward normals of the faces light goes in and out by, 60° apart
  const entry = mul(add(verts[2], verts[3]), 0.5);
  const minD = minimumDeviation();
  const plot = axes(LOOK, {
    x: 52, y: 222, w: 330, h: 82, dusk: true,
    across: { from: 10, to: 90, marks: [20, 40, 60, 80].map((v) => [v, `${v}°`] as const), name: 'angle the light comes in at' },
    up: { from: 18, to: 48, marks: [20, 30, 40].map((v) => [v, `${v}°`] as const), name: 'how much it is bent' },
  });
  const curve: Pt[] = [];
  for (let i = 13; i <= 90; i += 0.5) {
    const d = deviation(i);
    if (d != null && d < 48) curve.push([plot.X(i), plot.Y(d)]);
  }
  const ice = blend([0.85, 0.1, 0.15, 0.9], [[0, '#c5dcff', 0.75], [1, '#6f86d6', 0.5]]);
  f.svg.append(ice.node, ...plot.ground,
    line(plot.X(10), plot.Y(minD), plot.X(90), plot.Y(minD), NIGHT.parcel, 1.6, { 'stroke-dasharray': '6 4' }),
    LOOK.cream(plot.X(42), plot.Y(32), 'the least it can bend: 22°', { anchor: 'middle', color: NIGHT.parcel }),
    svg('path', { d: pathOf(curve), fill: 'none', stroke: NIGHT.ice, 'stroke-width': 2.6, 'stroke-linecap': 'round' }), g);
  const paint = (inc: number) => {
    const aim = 180 + 150 + inc; // the ray's direction in the crystal's frame
    const d0 = unit(aim);
    const d1 = refract(d0, nIn, 1, ICE_N);
    const turn = (v: V): V => { const [c, s] = unit(-aim); return add(C, [v[0] * c - v[1] * s, v[0] * s + v[1] * c]); };
    const s = (a: V, b: V, color: string, w: number, o: Record<string, string | number> = {}) => { const [p, q] = [turn(a), turn(b)]; return line(p[0], p[1], q[0], q[1], color, w, o); };
    const ray = (a: V, b: V) => glowLine(pathOf([turn(a), turn(b)]), NIGHT.sun, 3.2);
    const dev = deviation(inc);
    const parts: SVGElement[] = [
      svg('polygon', { points: verts.map((v) => turn(v).map((x) => x.toFixed(1)).join(',')).join(' '), fill: ice.fill, stroke: NIGHT.ice, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      s(verts[2], verts[3], TONES.lit, 4, { 'stroke-linecap': 'round' }), s(verts[0], verts[1], TONES.lit, 4, { 'stroke-linecap': 'round' }),
      ray(add(entry, mul(d0, -260)), entry),
    ];
    if (d1) {
      const hit = dot(add(verts[0], mul(entry, -1)), nOut) / dot(d1, nOut);
      const exit = add(entry, mul(d1, hit));
      const d2 = refract(d1, mul(nOut, -1), ICE_N, 1);
      parts.push(ray(entry, exit));
      if (d2 && dev != null) {
        const [e, end, on] = [turn(exit), turn(add(exit, mul(d2, 400))), turn(add(exit, mul(d0, 400)))];
        // The bend, as an arc from the way it was going to the way it goes.
        const [a0, a1] = [Math.atan2(on[1] - e[1], on[0] - e[0]), Math.atan2(end[1] - e[1], end[0] - e[0])];
        const arc = Array.from({ length: 17 }, (_, i): Pt => { const a = a0 + ((a1 - a0) * i) / 16; return [e[0] + Math.cos(a) * 82, e[1] + Math.sin(a) * 82]; });
        parts.push(line(e[0], e[1], on[0], on[1], INK.pale, 1.4, { 'stroke-dasharray': '5 5' }), ray(exit, add(exit, mul(d2, 400))),
          svg('path', { d: pathOf(arc), fill: 'none', stroke: NIGHT.parcel, 'stroke-width': 2.6 }),
          LOOK.cream(388, on[1] + (a1 > a0 ? -12 : 26), `bent ${dev.toFixed(1)}°`, { as: 'title', anchor: 'end', color: NIGHT.parcel }));
      } else {
        // Thrown back inside, on toward another face.
        const k = 2 * dot(d1, nOut);
        parts.push(s(exit, add(exit, mul(add(d1, mul(nOut, -k)), 34)), NIGHT.sun, 2.4, { 'stroke-dasharray': '3 4' }),
          LOOK.cream(388, 86, 'trapped inside:', { anchor: 'end', color: NIGHT.sun }), LOOK.pale(388, 102, 'it leaves by', { anchor: 'end' }), LOOK.pale(388, 117, 'another face', { anchor: 'end' }));
      }
    }
    redraw(g, ...parts,
      LOOK.cream(12, 86, 'sunlight', { color: NIGHT.sun }),
      ...(dev != null && dev < 48 ? [svg('circle', { cx: plot.X(inc), cy: plot.Y(dev), r: 6.5, fill: NIGHT.sun, stroke: '#2c2458', 'stroke-width': 1.8 })] : []),
    );
    f.readout.textContent = dev == null
      ? 'At this angle the light cannot get out of the far face.'
      : Math.abs(dev - minD) < 0.6
        ? `Bent ${dev.toFixed(1)}°: the minimum. Nearby angles all bend almost exactly this much, so light piles up here.`
        : `Bent ${dev.toFixed(1)}°. Turn the crystal and find the angle where the bend is smallest.`;
    if (t.goal === 'min' && dev != null && Math.abs(dev - minD) < 0.6) t.done();
  };
  f.controls.append(slider('Turn the crystal', 14, 89, 0.5, 70, (v) => `${v.toFixed(0)}°`, paint, 'ice').node);
  paint(70);
  return f.node;
});
