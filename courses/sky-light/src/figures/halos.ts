// Lesson 4, Halos, sundogs and arcs: the whole sky with the halos that
// tumbling crystals and flat plates make at a chosen Sun height, worked out
// from the crystal geometry in light.ts; one flat plate and its three light
// paths; and a corona against a 22° halo round the Moon.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import type { P } from 'didactics/draw';
import { glowLine, pathOf } from '../../../../models/diagram-art/src/lines';
import { figure, slider, toggles } from './kit';
import { chaAltitude, czaAltitude, iceIndex, prismMin, sundogAzimuth, waveColour } from './light';
import { INK, LIGHT, LOOK, WARM, blend, clip, halo, sky } from './look';

const rad = Math.PI / 180;
const deg = 180 / Math.PI;
const N = iceIndex(550);
const NR = iceIndex(650);
const NB = iceIndex(450);

/** Ice's critical angle: light inside meeting a face more steeply than this, from straight on, cannot leave. */
export const CRITICAL = Math.asin(1 / N) * deg;

/** Where light entering a plate's top face meets a side face, in degrees from straight on (circumzenithal arc), and the same for side in, bottom out (circumhorizontal arc). */
export const czaInside = (h: number) => Math.acos(Math.cos(h * rad) / N) * deg;
export const chaInside = (h: number) => Math.acos(Math.sin(h * rad) / N) * deg;

type V = [number, number, number];
/** A direction in the sky from its height above the horizon and its angle round from the Sun's direction, both in degrees. */
const dir = (alt: number, az: number): V => [Math.cos(alt * rad) * Math.sin(az * rad), Math.cos(alt * rad) * Math.cos(az * rad), Math.sin(alt * rad)];

/** The halos and arcs a sky shows, by name, for the crystals in it and the Sun's height. */
export function halosShown(h: number, tumbling: boolean, plates: boolean): string[] {
  const out: string[] = [];
  if (tumbling) out.push('22° halo', '46° halo');
  if (plates) {
    if (!Number.isNaN(sundogAzimuth(h, N))) out.push('sundogs');
    out.push('parhelic circle');
    if (!Number.isNaN(czaAltitude(h, N))) out.push('circumzenithal arc');
    if (!Number.isNaN(chaAltitude(h, N))) out.push('circumhorizontal arc');
    if (h < 20) out.push('sun pillar');
  }
  return out;
}

// What the reader should work out: which halos show depends on two things,
// whether the crystals tumble or lie flat, and how high the Sun is.
export const crystalSkyFigure = figure(['no-arcs', 'no-sundogs'], (_ctx, t) => {
  const f = LOOK.frame(400, 392, 5);
  const g = svg('g');
  let h = 15;
  let wobble = 2;
  let tumbling = true;
  let plates = true;
  const cx = 200;
  const cy = 188;
  const Rp = 178;
  const dome = clip(svg('circle', { cx, cy, r: Rp }));
  const paintSky = sky(400, 392, ['#4a62ac', '#5f7cc0', '#8f9fd2'], 0.1);
  f.svg.append(dome.node, svg('g', { 'clip-path': dome.path }, paintSky, g),
    svg('circle', { cx, cy, r: Rp, fill: 'none', stroke: INK.ink, 'stroke-width': 5 }),
    LOOK.ink(cx, 386, 'horizon, toward the Sun', { anchor: 'middle' }));
  /** The fisheye: the zenith in the middle, the horizon round the edge, the Sun's direction straight down. */
  const proj = (v: V): P | null => {
    const alt = Math.asin(Math.max(-1, Math.min(1, v[2]))) * deg;
    if (alt < 0) return null;
    const az = Math.atan2(v[0], v[1]);
    const r = ((90 - alt) / 90) * Rp;
    return [cx + r * Math.sin(az), cy + r * Math.cos(az)];
  };
  /** A circle of angular radius `a` round the Sun, in pieces above the horizon. */
  const ring = (a: number): P[][] => {
    const s = dir(h, 0);
    const u: V = [1, 0, 0];
    const w: V = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]];
    const runs: P[][] = [[]];
    for (let k = 0; k <= 180; k++) {
      const phi = (k / 180) * 2 * Math.PI;
      const v: V = [0, 1, 2].map((i) => Math.cos(a * rad) * s[i] + Math.sin(a * rad) * (Math.cos(phi) * u[i] + Math.sin(phi) * w[i])) as V;
      const p = proj(v);
      if (p) runs[runs.length - 1].push(p);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    return runs.filter((r) => r.length > 1);
  };
  /** A circle of constant height above the horizon, from azimuth `a0` to `a1` round from the Sun. */
  const level = (alt: number, a0: number, a1: number): P[] => Array.from({ length: 61 }, (_, k) => proj(dir(alt, a0 + ((a1 - a0) * k) / 60))!).filter(Boolean);
  const paint = () => {
    const shown = halosShown(h, tumbling, plates);
    const has = (n: string) => shown.includes(n);
    const sun = proj(dir(h, 0))!;
    const parts: (SVGElement | null)[] = [];
    const names: SVGElement[] = [];
    const name = (x: number, y: number, text: string, o: { anchor?: 'start' | 'middle' | 'end'; color?: string } = {}) => names.push(LOOK.cream(x, y, text, { edge: '#35488a', ...o }));
    const band = (pts: P[], color: string, width: number, on: number) => svg('path', { d: pathOf(pts), fill: 'none', stroke: color, 'stroke-width': width, opacity: on, 'stroke-linecap': 'round' });
    // Inside the 22° ring the sky is a little darker, as it is in a real one.
    if (has('22° halo')) for (const r of ring(prismMin(NR))) parts.push(svg('path', { d: pathOf(r), fill: '#3c549e', opacity: 0.35 }));
    parts.push(halo(sun[0], sun[1], 34, LIGHT, 1.6));
    if (has('46° halo')) {
      for (const r of ring(prismMin(N, 90) + 0.6)) parts.push(band(r, '#ffffff', 5, 0.14), band(r, '#ffffff', 2, 0.42));
      const y = sun[1] - (prismMin(N, 90) / 90) * Rp + 17;
      if (h > 50) name(sun[0], sun[1] + (prismMin(N, 90) / 90) * Rp - 9, '46° halo', { anchor: 'middle' });
      else name(sun[0], y > cy - 12 && y < cy + 20 ? cy + 24 : y, '46° halo', { anchor: 'middle' });
    }
    if (has('22° halo')) {
      for (const r of ring(prismMin(N) + 1.6)) parts.push(band(r, '#ffffff', 8, 0.2));
      for (const r of ring(prismMin(N) + 0.6)) parts.push(band(r, '#ffffff', 3, 0.85));
      for (const r of ring(prismMin(NR) - 0.4)) parts.push(band(r, '#e8694a', 2.2, 0.9));
      name(sun[0], sun[1] + (h > 50 ? 32 : -28), '22° halo', { anchor: 'middle' });
    }
    if (has('parhelic circle')) {
      parts.push(band(level(h, -180, 180), '#ffffff', 1.6, 0.6));
      const top = cy - ((90 - h) / 90) * Rp;
      name(cx, h < 12 ? top + 17 : top - 7, 'parhelic circle', { anchor: 'middle' });
    }
    if (has('sundogs')) {
      for (const sgn of [-1, 1]) {
        const az = sundogAzimuth(h, N);
        const [pr, pw] = [proj(dir(h, sgn * sundogAzimuth(h, NR)))!, proj(dir(h, sgn * (az + 1.6)))!];
        const tall = 4.4 + wobble * 1.4;
        parts.push(halo(pw[0], pw[1], 16, '#ffffff', 1.3));
        parts.push(svg('ellipse', { cx: pw[0], cy: pw[1], rx: 5.4, ry: tall, fill: '#ffffff' }));
        parts.push(svg('ellipse', { cx: pr[0], cy: pr[1], rx: 3.6, ry: tall, fill: '#ee7650' }));
        name(pw[0] + sgn * 8, pw[1] - tall - 7, 'sundog', { anchor: 'middle' });
      }
    }
    // Drawn half a degree apart, wider than they are, red on the side toward the Sun: below in the arc overhead, above in the low one.
    const rainbow = (at: (h: number, n: number) => number, half: number, red: 1 | -1) => ([[650, NR], [580, iceIndex(580)], [520, iceIndex(520)], [450, NB]] as const).map(([nm, n], i) => band(level(at(h, n) + (1.5 - i) * 0.5 * red, -half, half), waveColour(nm), 3, 0.95));
    if (has('circumzenithal arc')) {
      parts.push(...rainbow(czaAltitude, 45, -1));
      const r = ((90 - czaAltitude(h, N)) / 90) * Rp;
      name(cx + r * 0.7 + 9, cy + r * 0.7 - 2, 'circumzenithal arc');
    }
    if (has('circumhorizontal arc')) {
      parts.push(...rainbow(chaAltitude, 55, 1));
      name(cx, cy + ((90 - chaAltitude(h, N)) / 90) * Rp + 19, 'circumhorizontal arc', { anchor: 'middle' });
    }
    if (has('sun pillar') && wobble > 0.5) {
      const top = proj(dir(Math.min(89, h + wobble * 2), 0))!;
      parts.push(glowLine(`M${sun.join(',')} L${top.join(',')}`, '#ffe9c2', 4, 0.9));
      name(sun[0] + 12, sun[1] - 4, 'pillar');
    }
    redraw(
      g,
      ...parts.filter((p): p is SVGElement => !!p),
      svg('circle', { cx: sun[0], cy: sun[1], r: 7, fill: '#fffbe8' }),
      svg('path', { d: `M${cx - 5},${cy} h10 M${cx},${cy - 5} v10`, stroke: INK.cream, 'stroke-width': 1.3 }),
      LOOK.cream(cx - 10, cy + 4, 'zenith', { as: 'note', edge: '#35488a', anchor: 'end' }),
      ...names,
    );
    const missing: string[] = [];
    if (plates && !has('circumzenithal arc')) missing.push(`No circumzenithal arc: light in at a plate's top meets its side ${czaInside(h).toFixed(0)}° from straight on. Past ${CRITICAL.toFixed(0)}° ice reflects it back inside.`);
    if (plates && !has('circumhorizontal arc') && h > 32) missing.push(`No circumhorizontal arc: light in at a side meets the bottom ${chaInside(h).toFixed(0)}° from straight on.`);
    if (plates && !has('sundogs')) missing.push('No sundogs: light cannot leave the far side.');
    f.readout.textContent = shown.length ? `Sun ${h}° up. ${missing.length ? missing.join(' ') : `Showing: ${shown.filter((n) => n !== 'sun pillar' || wobble > 0.5).join(', ')}.`}` : `Sun ${h}° up. No crystals, no halos.`;
    if (t.goal === 'no-arcs' && plates && !has('circumzenithal arc') && !has('circumhorizontal arc')) t.done();
    if (t.goal === 'no-sundogs' && plates && !has('sundogs')) t.done();
  };
  const sw = toggles(['Tumbling crystals', 'Flat plates'], [tumbling, plates], (on) => { [tumbling, plates] = on; paint(); });
  f.controls.append(
    sw.node,
    slider('Sun height', { min: 0, max: 70, step: 1, value: h, show: (v) => `${v}°`, onInput: (v) => { h = v; paint(); }, color: 'sun' }).node,
    slider('Plates rocking', { min: 0, max: 10, step: 0.5, value: wobble, show: (v) => `${v}°`, onInput: (v) => { wobble = v; paint(); }, color: 'ice' }).node,
  );
  paint();
  return f.node;
});

type Pair = readonly [number, number];
/** A ray in the plane bent at a face with outward normal `n`, from index `a` to `b`. */
function bend(d: Pair, n: Pair, a: number, b: number): Pair {
  const c = -(d[0] * n[0] + d[1] * n[1]);
  const k = Math.sqrt(1 - (a / b) ** 2 * (1 - c * c));
  return [(a / b) * d[0] + ((a / b) * c - k) * n[0], (a / b) * d[1] + ((a / b) * c - k) * n[1]];
}

/** One flat plate seen from above and from the side, with its three light paths, each at its least bend and drawn with the true angles. */
export function plateStill() {
  const [W, H] = [400, 334];
  const st = LOOK.still(W, H);
  const [tint, edge] = ['#7da9dc', '#33578f'];
  const go = (p: Pair, d: Pair, k: number): Pair => [p[0] + d[0] * k, p[1] + d[1] * k];
  const cast = (from: Pair, into: Pair, faceIn: Pair, faceOut: Pair, across: number, long: number) => {
    const lines = ([[650, NR, '#d0453a'], [450, NB, '#3a63c8']] as const).map(([, n, color]) => {
      const inside = bend(into, faceIn, 1, n);
      const hit = go(from, inside, across / (inside[0] * faceOut[0] + inside[1] * faceOut[1]));
      return { color, hit, end: go(hit, bend(inside, [-faceOut[0], -faceOut[1]], n, 1), long) };
    });
    const start = go(from, into, -long);
    const red = lines[0];
    return [
      ...lines.map((l) => svg('path', { d: `M${from.join(',')} L${l.hit.join(',')} L${l.end.join(',')}`, fill: 'none', stroke: l.color, 'stroke-width': 2.4, 'stroke-linejoin': 'round' })),
      svg('path', { d: `M${start.join(',')} L${from.join(',')}`, stroke: '#ffffff', 'stroke-width': 5 }), svg('path', { d: `M${start.join(',')} L${from.join(',')}`, stroke: LOOK.deep('#d9a521'), 'stroke-width': 2.4 }),
      svg('path', { d: `M${red.hit.join(',')} L${go(red.hit, into, long * 0.8).join(',')}`, stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 4', opacity: 0.7 }),
    ];
  };
  const rad60 = (k: number) => (k * Math.PI) / 3;
  // From above: a hexagon with two faces 60° apart, turned so that the light crosses it level.
  const [HX, HY, HR] = [96, 142, 58];
  const corner = (k: number): Pair => [HX + HR * Math.cos(rad60(k)), HY + HR * Math.sin(rad60(k))];
  const normal = (deg60: number): Pair => [Math.cos((deg60 * Math.PI) / 180), Math.sin((deg60 * Math.PI) / 180)];
  const [nIn, nOut] = [normal(150), normal(30)];
  const apothem = HR * Math.cos(Math.PI / 6);
  const inAt: Pair = [HX + nIn[0] * apothem, HY + nIn[1] * apothem];
  const half = (prismMin(N) / 2) * rad;
  const across = (n: Pair, from: Pair) => apothem - ((from[0] - HX) * n[0] + (from[1] - HY) * n[1]);
  const sixty = cast(inAt, [Math.cos(half), -Math.sin(half)], nIn, nOut, across(nOut, inAt), 48);
  // From the side: a flat slab, light in at the top and out at a side, and in at a side and out at the bottom.
  const slab = (x: number, y: number) => svg('rect', { x, y, width: 118, height: 34, fill: tint, 'fill-opacity': 0.45, stroke: edge, 'stroke-width': 1.6 });
  const [SX, S1, S2] = [214, 74, 224];
  const low = 22 * rad;
  const high = 68 * rad;
  st.svg.append(
    LOOK.ink(12, 24, 'From above', { as: 'title' }), LOOK.soft(12, 40, 'side faces 60° apart'),
    svg('polygon', { points: Array.from({ length: 6 }, (_, k) => corner(k).map((v) => v.toFixed(1)).join(',')).join(' '), fill: tint, 'fill-opacity': 0.45, stroke: edge, 'stroke-width': 1.6 }),
    ...sixty,
    LOOK.soft(12, 72, 'dashed: if it were not bent'),
    LOOK.ink(12, 246, 'side to side: sundogs'), LOOK.soft(12, 262, 'bent sideways by 22° or more'),
    svg('path', { d: `M198,16 V${H - 16}`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.3 }),
    LOOK.ink(SX, 24, 'From the side', { as: 'title' }), LOOK.soft(SX, 40, 'faces 90° apart'),
    slab(SX, S1), ...cast([SX + 104, S1], [Math.cos(low), Math.sin(low)], [0, -1], [1, 0], 14, 58),
    LOOK.ink(SX, 144, 'top to side:'), LOOK.ink(SX, 159, 'circumzenithal arc'), LOOK.soft(SX, 175, 'a low Sun, about 22° up'),
    slab(SX, S2), ...cast([SX, S2 + 20], [Math.cos(high), Math.sin(high)], [-1, 0], [0, 1], 14, 38),
    LOOK.ink(SX + 48, 288, 'side to bottom:'), LOOK.ink(SX + 48, 303, 'circumhorizontal arc'), LOOK.soft(SX + 48, 319, 'a high Sun, about 68°'),
    LOOK.soft(12, 296, 'Every plate falls flat, so'), LOOK.soft(12, 311, 'all bend light the same way.'),
  );
  return { node: st.node };
}

/** A corona and a 22° halo round the Moon, at the same scale. */
export function ringsStill() {
  const [W, H, Y, S] = [400, 304, 118, 4.6];
  const st = LOOK.still(W, H, LOOK.dusk);
  const moon = (x: number) => [halo(x, Y, 13, '#fff3d0', 2), svg('circle', { cx: x, cy: Y, r: 0.26 * S * 2, fill: '#fffbe8' })];
  const corona = [[3.1, 470], [3.5, 520], [3.9, 580], [4.4, 650]].map(([a, nm]) => svg('circle', { cx: 78, cy: Y, r: a * S, fill: 'none', stroke: waveColour(nm), 'stroke-width': 2.2, opacity: 0.85 }));
  const [CX, R] = [280, 22 * S];
  const span = (x: number, r: number, text: string[], dx: number) => [
    svg('path', { d: `M${x + 5},${Y} H${x + r} M${x + r},${Y - 5} v10`, stroke: LIGHT, 'stroke-width': 1.6 }), ...text.map((w, i) => LOOK.cream(x + dx, Y - 8 + i * 26, w, { color: LIGHT, anchor: 'middle' })),
  ];
  const milky = blend([0, 0, 0, H], [[0, '#8f9fd2', 0.14], [1, '#8f9fd2', 0.2]]);
  st.svg.append(
    milky.node, svg('rect', { x: 0, y: 0, width: W, height: H, fill: milky.fill }),
    svg('circle', { cx: 78, cy: Y, r: 3 * S, fill: '#e8ecf5', opacity: 0.45 }), ...corona, ...moon(78),
    svg('circle', { cx: CX, cy: Y, r: R, fill: LOOK.dusk[0], opacity: 0.45 }),
    svg('circle', { cx: CX, cy: Y, r: R + 6, fill: 'none', stroke: '#e8ecf5', 'stroke-width': 10, opacity: 0.14 }),
    svg('circle', { cx: CX, cy: Y, r: 22.6 * S, fill: 'none', stroke: '#eef1ff', 'stroke-width': 3.6, opacity: 0.8 }),
    svg('circle', { cx: CX, cy: Y, r: 21.7 * S, fill: 'none', stroke: WARM, 'stroke-width': 2.4, opacity: 0.95 }),
    ...moon(CX), ...span(CX, R, ['22°', 'a spread hand'], R / 2 - 1),
    LOOK.cream(78, Y - 32, 'about 4° out', { anchor: 'middle', color: LIGHT }),
    svg('path', { d: `M14,22 h${2 * S} M14,18 v8 M${14 + 2 * S},18 v8`, stroke: INK.cream, 'stroke-width': 1.6 }),
    LOOK.pale(14 + 2 * S + 8, 26, '2°, a thumb'), LOOK.pale(14, 42, 'at arm\'s length'),
    LOOK.cream(78, 254, 'corona', { as: 'title', anchor: 'middle' }), LOOK.cream(78, 272, 'water droplets', { anchor: 'middle' }), LOOK.pale(78, 289, 'red outside', { anchor: 'middle' }),
    LOOK.cream(CX, 254, '22° halo', { as: 'title', anchor: 'middle' }), LOOK.cream(CX, 272, 'ice crystals', { anchor: 'middle' }), LOOK.pale(CX, 289, 'red inside', { anchor: 'middle' }),
  );
  return { node: st.node };
}
