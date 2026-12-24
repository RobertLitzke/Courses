// How ice makes rain: which droplets freeze, why ice wins the vapor, a crystal
// that eats its neighbors, snow that melts on the way down, and the hole a
// passing plane can start in a sheet of supercooled cloud.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fullOverIce, fullOverWater } from '../../core/air';
import { glowLine } from '../../../../../models/diagram-art/src/lines';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { traffic, type Mover } from '../../../../../models/diagram-art/src/traffic';
import { hexagon, redraw } from './draw';
import { figure, slider, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, TONES, blend, heap, type Pt } from './look';
import { bend, earth, flow, gust, level } from './storm-art';

/** A snow crystal: six arms with barbs, the more of them the bigger it is. */
export function snow(x: number, y: number, r: number, color: string = NIGHT.ice, width = Math.max(1.3, r / 8), turn = Math.PI / 6): SVGElement {
  const d: string[] = [];
  for (let k = 0; k < 6; k++) {
    const a = turn + (k * Math.PI) / 3;
    const at = (s: number, off = 0, b = 0): string => `${(x + Math.cos(a) * r * s + Math.cos(a + off) * b).toFixed(1)},${(y + Math.sin(a) * r * s + Math.sin(a + off) * b).toFixed(1)}`;
    d.push(`M${x.toFixed(1)},${y.toFixed(1)}L${at(1)}`);
    for (const [s, b] of r > 13 ? [[0.4, 0.34], [0.68, 0.24]] as const : r > 5 ? [[0.52, 0.34]] as const : []) for (const side of [1, -1]) d.push(`M${at(s)}L${at(s, side * 1.05, b * r)}`);
  }
  return svg('path', { d: d.join(''), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
}

/** A droplet of water on the dark ground: teal, lit from the upper right. */
function drop(x: number, y: number, r: number, opacity = 1): SVGElement {
  const b = blend([0.85, 0.08, 0.2, 0.95], [[0, '#c9f3f1'], [0.4, '#6cc3cf'], [1, '#2f7f9d']]);
  return svg('g', { opacity }, b.node, svg('circle', { cx: x, cy: y, r, fill: b.fill, stroke: '#d6f6f4', 'stroke-width': 1.2 }));
}

// ---- What makes a droplet freeze --------------------------------------------
// What the reader should work out: water needs a pattern to copy. The grain
// with ice's own spacing gives it one; salt does not, so that droplet stays liquid.

export const freezeSeedsDiagram: FigureFactory = () => {
  const [W, H] = [400, 268];
  const d = LOOK.still(W, H, LOOK.dusk);
  const [A, B, Y, R] = [102, 298, 104, 58];
  const rng = makeRng(3);
  const loose: SVGElement[] = [];
  const taken: Pt[] = [];
  for (let i = 0; i < 900 && taken.length < 62; i++) {
    const [a, r] = [rng() * 2 * Math.PI, Math.sqrt(rng()) * (R - 6)];
    const p: Pt = [A + Math.cos(a) * r, Y + Math.sin(a) * r];
    if ((Math.abs(p[0] - A) < 17 && Math.abs(p[1] - Y) < 17) || taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 9)) continue;
    taken.push(p);
    loose.push(svg('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.5, fill: '#114a63' }));
  }
  // Ice: the same molecules on a honeycomb, which the grain's own atoms line up with.
  const s = 9.4;
  const nodes: { p: Pt; grain: boolean }[] = [];
  const bonds: SVGElement[] = [];
  const inside = ([x, y]: Pt, r: number) => [0, 1, 2].every((k) => { const a = Math.PI / 2 + (k * Math.PI) / 3; return Math.abs((x - B) * Math.cos(a) + (y - Y) * Math.sin(a)) <= r * 0.866; });
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) for (const k of [0, 1]) {
    const p: Pt = [B + s * Math.sqrt(3) * (i + j / 2 + k * 0.5) , Y + s * 1.5 * j + (k ? s * 0.5 : 0) - s * 0.5 + s];
    if (inside(p, R - 4)) nodes.push({ p, grain: inside(p, 20) });
  }
  nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => { if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < s * 1.1) bonds.push(line(a.p[0], a.p[1], b.p[0], b.p[1], a.grain && b.grain ? '#5a3a1c' : '#3a6fb8', a.grain && b.grain ? 2 : 1.4)); }));
  const ice = blend([0.8, 0.05, 0.2, 0.95], [[0, '#f8fbff'], [1, '#a9c9f0']]);
  d.svg.append(
    line(200, 18, 200, 212, INK.pale, 1, { opacity: 0.4 }),
    LOOK.cream(A, 28, 'on salt or soot', { as: 'title', anchor: 'middle' }), LOOK.cream(B, 28, 'on a rare dust grain', { as: 'title', anchor: 'middle' }),
    drop(A, Y, R), ...loose, svg('rect', { x: A - 12, y: Y - 12, width: 24, height: 24, rx: 2, fill: '#e9e2ef', stroke: '#5b4f78', 'stroke-width': 1.3 }),
    ice.node, hexagon(B, Y, R + 2, { fill: ice.fill, stroke: '#ffffff', 'stroke-width': 1.6 }, 0),
    hexagon(B, Y, 21, { fill: '#c79a63' }, 0),
    ...bonds, ...nodes.map(({ p, grain }) => svg('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.5, fill: grain ? '#5a3a1c' : '#2f5fa8' })),
    LOOK.cream(A, 186, 'wrong shape to copy', { anchor: 'middle' }), LOOK.cream(A, 203, 'stays liquid, supercooled', { anchor: 'middle', color: NIGHT.dew }),
    LOOK.cream(B, 186, 'its atoms line up like ice', { anchor: 'middle' }), LOOK.cream(B, 203, 'the droplet freezes', { anchor: 'middle', color: NIGHT.ice }),
    LOOK.cream(200, 236, 'Only about one speck in a million can do this.', { anchor: 'middle' }),
    LOOK.pale(200, 254, 'Below −38 °C every droplet freezes, speck or no speck.', { anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- Ice holds its molecules tighter ----------------------------------------
// What the reader should work out: the same air can be just right for water
// and too full for ice, because fewer molecules get away from ice.

export const escapeDiagram: FigureFactory = () => {
  const [W, H] = [400, 278];
  const d = LOOK.still(W, H, LOOK.dusk);
  const [A, B, Y] = [94, 306, 110];
  const out = (cx: number, r: number, angles: readonly number[]) => angles.flatMap((a) => {
    const at = (s: number): Pt => [cx + Math.cos(a) * s, Y + Math.sin(a) * s];
    return [gust(...at(r + 3), ...at(r + 25), NIGHT.parcel, 4.4, LOOK.dusk[0]), svg('circle', { cx: at(r + 31)[0], cy: at(r + 31)[1], r: 4, fill: NIGHT.dew })];
  });
  const ice = blend([0.8, 0.05, 0.2, 0.95], [[0, '#f8fbff'], [1, '#a9c9f0']]);
  d.svg.append(
    LOOK.cream(A, 28, 'supercooled droplet', { as: 'title', anchor: 'middle' }), LOOK.cream(B, 28, 'ice crystal', { as: 'title', anchor: 'middle' }),
    drop(A, Y, 34), ...out(A, 34, [0.25, 1.05, 1.9, 2.75, 3.6, 4.45, 5.35]),
    ice.node, hexagon(B, Y, 36, { fill: ice.fill, stroke: '#ffffff', 'stroke-width': 1.6 }), snow(B, Y, 28, '#5f8fd0', 2), ...out(B, 36, [0.95, 5.5]),
    flow(bend([154, 96], [200, 78], [252, 98]), NIGHT.dew, 6, LOOK.dusk[0]),
    LOOK.cream(202, 66, 'vapor drifts', { anchor: 'middle', color: NIGHT.dew }), LOOK.cream(202, 114, 'to the ice', { anchor: 'middle', color: NIGHT.dew }),
    LOOK.cream(A, 198, 'molecules escape easily', { anchor: 'middle' }), LOOK.pale(A, 214, 'so it needs more vapor', { anchor: 'middle' }), LOOK.pale(A, 229, 'around it to hold steady', { anchor: 'middle' }),
    LOOK.cream(B, 198, 'locked in place, few escape', { anchor: 'middle' }), LOOK.pale(B, 214, 'less vapor is enough', { anchor: 'middle' }), LOOK.pale(B, 229, 'to make it grow', { anchor: 'middle' }),
    svg('rect', { x: 0, y: 242, width: W, height: H - 242, fill: '#1d1744', opacity: 0.55 }),
    LOOK.cream(200, 264, 'At −12 °C, air just right for droplets is 13% too full for ice.', { anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- An ice crystal among supercooled droplets ------------------------------
// What the reader should work out: the crystal grows on the water of its
// neighbors, and fastest where the air is much too full for ice but just full
// for them, between about −10 and −15 °C.

export const iceGrowthFigure = figure(['fall'], (ctx, t) => {
  const [W, H] = [400, 262];
  const C: Pt = [200, 128];
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  let tempC = -2;
  let eaten = 0; // share of the droplets' water now on the crystal, 0 to 1
  let fallen = 0; // units
  let clock = 0;
  let owed = 0;
  let count = 0;
  const near = Array.from({ length: 24 }, (_, i): Pt => {
    const a = (i / 24) * Math.PI * 2 + (i % 3) * 0.3;
    const r = 62 + ((i * 37) % 70);
    return [C[0] + Math.cos(a) * r * 1.35, C[1] + 4 + Math.sin(a) * r * 0.72];
  });
  const drops = near.map(([x, y]) => drop(x, y, 7));
  const frozen = svg('g', { style: 'display:none' }, ...near.map(([x, y]) => hexagon(x, y, 6, { fill: '#dcebff', stroke: '#ffffff', 'stroke-width': 1 })));
  const flake = svg('g');
  const vapor = traffic({ edge: LOOK.dusk[0] });
  const said = svg('g');
  f.svg.append(...drops, frozen, vapor.node, flake, said);
  let bits: { key: string; at: Pt; born: number }[] = [];
  const over = () => fullOverWater(tempC) / fullOverIce(tempC) - 1;
  const push = () => (tempC <= -38 ? 0 : Math.max(0, fullOverWater(tempC) - fullOverIce(tempC)));

  const paint = () => {
    const all = tempC <= -38;
    const r = 7 + 33 * Math.sqrt(eaten);
    frozen.style.display = all ? '' : 'none';
    drops.forEach((g) => {
      const c = g.querySelector('circle')!;
      c.setAttribute('r', (all ? 0 : 7.5 * Math.cbrt(1 - eaten)).toFixed(2));
      c.setAttribute('stroke-opacity', eaten > 0.98 ? '0' : '1');
    });
    redraw(flake, snow(C[0], C[1] + fallen, r, '#e6f1ff'));
    const pct = Math.max(0, over() * 100);
    redraw(said,
      LOOK.cream(12, 26, `${tempC} °C`.replace('-', '−'), { as: 'title' }),
      LOOK.cream(388, 24, all ? '' : tempC >= 0 ? 'air: full for water and for ice' : 'air: just full for the droplets', { anchor: 'end', color: NIGHT.dew }),
      LOOK.cream(388, 41, all || tempC >= 0 ? '' : `${pct.toFixed(0)}% too full for ice`, { anchor: 'end', color: NIGHT.ice }),
      all ? LOOK.cream(200, H - 12, 'every droplet has frozen by itself', { anchor: 'middle' }) : eaten < 0.22 ? LOOK.cream(C[0], C[1] + fallen + r + 17, 'ice crystal', { anchor: 'middle', color: NIGHT.ice }) : fallen > 60 ? LOOK.cream(C[0], 96, 'big enough to fall', { anchor: 'middle' }) : null,
    );
    f.readout.textContent = tempC >= 0
      ? 'At 0 °C water and ice are even: neither is gaining on the other.'
      : all
        ? 'Below about −38 °C droplets can’t stay liquid: each one freezes on its own, and the cloud turns to ice all at once.'
        : eaten >= 1
          ? 'The crystal has eaten its neighbors and is heavy enough to fall. Falling through warmer air below, it melts into a raindrop.'
          : `At ${tempC} °C the air is just full for the droplets, but for the ice it is ${pct.toFixed(0)}% overfull. Vapor leaves the droplets and freezes onto the crystal: the droplets shrink as the crystal grows.`.replace('-', '−');
    if (t.goal === 'fall' && fallen > 60) t.done();
  };
  const motion = stir(f.node, ctx, (raw) => {
    const dt = Math.max(0, raw);
    clock += dt;
    const p = push();
    if (p > 0.005 && eaten < 1) {
      eaten = Math.min(1, eaten + p * dt * 0.85);
      owed += p * dt * 42;
      while (owed > 1) {
        owed -= 1;
        const at = near[(count * 7) % near.length];
        bits.push({ key: `v${count++}`, at, born: clock });
      }
    } else if (eaten >= 1 && fallen < 80) fallen = Math.min(80, fallen + dt * 120);
    bits = bits.filter((b) => (clock - b.born) * 280 < Math.hypot(C[0] - b.at[0], C[1] - b.at[1]) - 12);
    vapor.draw(bits.map((b): Mover => {
      const [dx, dy] = [C[0] - b.at[0], C[1] - b.at[1]];
      const long = Math.hypot(dx, dy);
      const s = (clock - b.born) * 280;
      return { key: b.key, x: b.at[0] + (dx / long) * s, y: b.at[1] + (dy / long) * s, angle: (Math.atan2(dy, dx) * 180) / Math.PI, color: NIGHT.dew, trail: Math.min(26, s), k: 0.75 };
    }));
    paint();
    // It goes on by itself while there is anything left to happen.
    if ((p > 0.005 && eaten < 1) || (eaten >= 1 && fallen < 80) || bits.length) motion.wake();
  }, 3);
  f.controls.append(slider('Temperature', -40, 0, 1, tempC, (v) => `${v} °C`.replace('-', '−'), (v) => {
    tempC = v;
    if (eaten >= 1) [eaten, fallen, bits] = [0, 0, []];
    paint();
    motion.wake();
  }, 'ice').node);
  paint();
  return f.node;
});

// ---- Snow becomes rain ------------------------------------------------------
// What the reader should work out: a cloud has to reach up to the cold level
// where crystals grow fast; the rain at the ground started there as ice.

export const snowToRainDiagram: FigureFactory = () => {
  const [W, H, GROUND, FREEZE] = [400, 320, 292, 190];
  const d = LOOK.still(W, H, LOOK.dusk);
  const X = 112;
  const shaft = blend([0, 0, 0, 1], [[0, '#2a2560', 0.92], [0.6, '#3b3373', 0.92], [1, '#4a3a70', 0.86]]);
  const step = (y: number, name: string, sub: string, color: string) => [
    line(158, y - 4, 210, y - 4, color, 1.2), svg('circle', { cx: 158, cy: y - 4, r: 2.6, fill: color }),
    LOOK.cream(216, y, name, { color }), LOOK.pale(216, y + 15, sub),
  ];
  d.svg.append(
    shaft.node, heap(X, 222, 196, 84, 6),
    // A slice through the middle, where the ice can be seen on its way down.
    svg('rect', { x: X - 44, y: 40, width: 88, height: GROUND - 40, rx: 12, fill: shaft.fill, stroke: INK.cream, 'stroke-width': 1.6, 'stroke-opacity': 0.8 }),
    svg('rect', { x: 0, y: 50, width: W, height: 46, fill: NIGHT.ice, opacity: 0.16 }),
    svg('rect', { x: X - 43, y: FREEZE - 2, width: 86, height: 26, fill: NIGHT.sun, opacity: 0.36 }),
    level(0, W, FREEZE, NIGHT.ice),
    ...([[-22, 62, 4], [4, 58, 5], [24, 66, 4], [-10, 76, 5], [14, 84, 6]] as const).map(([x, y, r]) => snow(X + x, y, r)),
    ...([[-20, 116, 9], [18, 110, 8], [0, 132, 11]] as const).map(([x, y, r]) => snow(X + x, y, r)),
    ...([[-30, 134], [30, 128], [-6, 108], [26, 146], [-32, 104]] as const).map(([x, y]) => drop(X + x, y, 3.4)),
    snow(X - 14, 162, 13), snow(X - 3, 170, 11), snow(X + 24, 164, 13),
    ...([[-20, 206], [22, 204]] as const).flatMap(([x, y]) => [svg('ellipse', { cx: X + x, cy: y, rx: 9, ry: 7, fill: '#9fd3ec', opacity: 0.75 }), snow(X + x, y, 8, '#ffffff', 1.4)]),
    ...([[-24, 240], [6, 232], [26, 250], [-8, 262], [16, 278]] as const).map(([x, y]) => svg('path', { d: `M${X + x},${y - 9}q6,8 0,12q-6,-4 0,-12Z`, fill: NIGHT.rain, stroke: '#eaf3ff', 'stroke-width': 0.8 })),
    earth(W, GROUND, H),
    ...step(72, 'ice crystals grow fastest', 'where it is −10 to −15 °C', NIGHT.ice),
    ...step(124, 'they fall, catch droplets', 'and clump into snowflakes', INK.cream),
    LOOK.cream(390, FREEZE - 7, '0 °C: the freezing level', { anchor: 'end', color: NIGHT.ice }),
    ...step(212, 'melting snow', 'a bright band on radar', NIGHT.sun),
    ...step(256, 'raindrops', 'that began as snow', NIGHT.rain),
    LOOK.pale(12, 24, 'a deep cloud, cut open'), LOOK.cream(12, GROUND + 19, 'rain at the ground'),
  );
  return { node: d.node };
};

// ---- A fallstreak hole ------------------------------------------------------
// What the reader should work out: a hole grows from one line of ice. The
// plane freezes a trail, the ice eats the droplets round it, and falls out.

export const fallstreakDiagram: FigureFactory = () => {
  const [W, H, Y] = [400, 286, 92];
  const d = LOOK.still(W, H, ['#34408a', '#9a86c0']);
  const tuft = blend([0.8, 0.05, 0.25, 0.95], [[0, '#ffffff'], [0.4, TONES.lit], [0.75, '#dcbcd3'], [1, '#9c86c0']]);
  const rng = makeRng(12);
  const all = Array.from({ length: 110 }, (_, i) => ({ x: ((i * 0.618) % 1) * 122, y: Y - 11 + rng() * 24, r: 5.5 + rng() * 4 })).sort((a, b) => a.y - b.y);
  /** The sheet in one panel, with a hole `half` wide either side of the middle. */
  const sheet = (x0: number, half: number) => all.filter((p) => Math.abs(p.x - 61) > half + p.r * 0.7 - 4).map((p) => svg('ellipse', { cx: (x0 + p.x).toFixed(1), cy: p.y.toFixed(1), rx: (p.r * 1.25).toFixed(1), ry: (p.r * 0.78).toFixed(1), fill: tuft.fill }));
  const streak = (x: number, y: number, dx: number, dy: number, w: number, o: number) => svg('path', { d: `M${x - w},${y}Q${x - w + dx * 0.2},${y + dy * 0.6} ${x + dx},${y + dy}Q${x + w + dx * 0.3},${y + dy * 0.55} ${x + w},${y}Z`, fill: '#ffffff', opacity: o });
  const panel = (i: number, n: string, a: string, b: string, c: string) => {
    const x = 7 + i * 132 + 61;
    return [LOOK.cream(x, 186, `${n} ${a}`, { anchor: 'middle' }), LOOK.cream(x, 203, b, { anchor: 'middle', color: '#ffffff' }), LOOK.cream(x, 220, c, { anchor: 'middle', color: '#ffffff' })];
  };
  const [x1, x2, x3] = [7, 139, 271];
  d.svg.append(
    tuft.node,
    ...sheet(x1, -9), ...sheet(x2, 17), ...sheet(x3, 38),
    ...[0, 1].map((i) => line(134 + i * 132, 52, 134 + i * 132, 224, '#ffffff', 1, { opacity: 0.35 })),
    // The plane and the line of ice it leaves.
    glowLine(`M${x1 + 14},142L${x1 + 92},58`, NIGHT.ice, 2.2),
    svg('path', { d: 'M-15,0L-11,-2L-5,-2.4L-1,-11L2.5,-11L2,-2.4L11,-2Q16,-1 16,0.6Q15,2 11,2L2,2.4L2.5,9L-1,9L-5,2.4L-12,2L-15,-6L-18,-6Z', transform: `translate(${x1 + 99} 50) rotate(-47)`, fill: INK.cream, stroke: INK.ink, 'stroke-width': 1 }),
    ...([[-9, -6, 5], [4, 3, 6], [-3, 12, 4], [10, -8, 4]] as const).map(([a, b, r]) => snow(x2 + 61 + a, Y + b, r, '#ffffff')),
    ...[-24, 26].flatMap((o) => [gust(x2 + 61 + o * 1.5, Y - 25, x2 + 61 + o * 0.45, Y - 14, NIGHT.dew, 4.4, INK.ink)]),
    ...([[-14, 26, 58, 5, 0.3], [-4, 30, 74, 7, 0.45], [8, 24, 66, 6, 0.5], [16, 22, 50, 4, 0.35]] as const).map(([o, dx, dy, w, a]) => streak(x3 + 55 + o, Y - 8, dx, dy, w, a)),
    LOOK.cream(12, 24, 'A sheet of droplets at −15 °C, still liquid', { as: 'title' }),
    ...panel(0, '1', 'a plane', 'climbs through', 'and leaves ice'), ...panel(1, '2', 'the ice', 'takes the vapor,', 'droplets vanish'), ...panel(2, '3', 'half an hour', 'later: a hole,', 'and falling ice'),
    svg('rect', { x: 0, y: 238, width: W, height: H - 238, fill: '#1d1744', opacity: 0.5 }),
    LOOK.cream(12, 257, 'Why a plane can do it:'), LOOK.pale(12, 274, 'air over its wings and propeller tips cools below −40 °C.'),
  );
  return { node: d.node };
};
