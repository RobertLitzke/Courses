// The painting behind the megathrust figure (megathrust.ts): a coast at dusk
// with its front cut away, the sea and the hills running back from the cut,
// and under them a subduction zone. The sinking plate is cold and blue against the
// glowing mantle, the edge of the continent lies over it in bent beds, and
// the stuck fault between them heats as the strain builds.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, mix, quiet, ramp, shape, stars, sweep, trace, wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { dryBrush } from './look';

export const W = 400;
export const H = 346;
export const SEA = 146;
/** Drawing units per kilometre along the section, and per metre of the ground's movement (exaggerated). */
export const KMX = W / 420;
export const MPX = 3;
/** The far horizon: the sea and the land run back to it from the cut face. */
const FAR = SEA - 27;
export const TRENCH = 18; // km

const C = {
  night: '#161c36', slate: '#3b4a70', dawn: '#c9837a', peach: '#f9c48c',
  deep: '#0d2f4a', snow: '#e6e2ea', ink: '#120f1b', hot: '#ff8a4c',
};

/** A color between two, as #rrggbb. */
const mix6 = (a: string, b: string, t: number): string =>
  `#${mix(a, b, t).match(/\d+/g)!.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k); };

/** The top of the ocean plate, drawing units, at `km` from the left edge: sea floor, then bending down under the continent. */
export function slabTop(km: number): number {
  if (km <= TRENCH) return SEA + 37 + 8 * ease((km + 30) / 48);
  return SEA + 45 + 122 * ((km - TRENCH) / 402) ** 1.35;
}

/** The ground of the continent's edge at rest, drawing units: a sketch of a slope, a shelf with an island, a coast and hills. */
export function groundAt(km: number): number {
  const slope = SEA + 45 - 37 * clamp01((km - TRENCH) / 92) ** 0.8;
  const shelf = slope - 10 * ease((km - 196) / 22);
  const hills = km > 214 ? (km - 214) * 0.095 + 2.4 * Math.sin((km - 214) / 13) * clamp01((km - 235) / 30) : 0;
  const island = 46 * Math.exp(-((Math.abs(km - 120) / 17) ** 1.7)) + 11 * Math.exp(-(((km - 145) / 8) ** 2));
  return shelf - hills - island;
}

/** Where the land's crust ends below: on the sinking plate near the trench, on mantle farther in. */
const crustBase = (km: number) => Math.min(slabTop(km), SEA + 66 - 8 * ease((km - 190) / 120));

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, FAR, [[0, C.night], [0.42, C.slate], [0.76, C.dawn], [1, C.peach]]);
  c.fillRect(0, 0, W, FAR + 2);
  stars(c, W, 70, 26, '#fff3dc', 21);
  glow(c, 62, FAR, 190, '#ffdca0', 0.85, 0.42);
  // A few long bars of cloud, lit from below.
  const rng = makeRng(12);
  for (let i = 0; i < 5; i++) {
    const y = 74 + rng() * 34;
    c.fillStyle = mix(C.slate, C.peach, (y - 66) / 60, 0.4);
    c.beginPath();
    c.ellipse(rng() * 250, y, 40 + rng() * 70, 0.8 + rng() * 1.4, 0, 0, 7);
    c.fill();
  }
  // Far peaks, their seaward sides in the last light.
  for (const [px, h, half] of [[352, 20, 56], [262, 20, 44], [305, 38, 52], [404, 44, 54]] as const) {
    const foot = FAR + 6;
    const peak = foot - h - 6;
    shape(c, [[px - half, foot], [px - half * 0.42, foot - h * 0.52], [px - 3, peak], [px + 3, peak + 1], [px + half * 0.38, foot - h * 0.5], [px + half, foot]], '#65608a');
    shape(c, [[px - half, foot], [px - half * 0.42, foot - h * 0.52], [px - 3, peak], [px + 1, peak + 1], [px - 4, foot - h * 0.6], [px + 5, foot - h * 0.35], [px - 3, foot]], '#c08a86');
    const k = h * 0.36;
    shape(c, [[px - half * 0.29, peak + k + 2], [px - 3, peak], [px + 3, peak + 1], [px + half * 0.25, peak + k + 1], [px + half * 0.12, peak + k * 0.75], [px + 2, peak + k * 1.25], [px - half * 0.12, peak + k * 0.7]], '#f8dfca');
  }
  quiet(c, 0, FAR - 70, W, 76, '#a07f92', 0.42, 40);
  // The sea, running back to the horizon under the low light.
  c.fillStyle = ramp(c, 0, FAR, 0, SEA + 2, [[0, '#f0bd90'], [0.2, mix('#7fa9bb', C.peach, 0.5)], [0.65, mix('#6fa6bd', C.peach, 0.18)], [1, '#6fa9c0']]);
  c.fillRect(0, FAR, W, SEA - FAR + 4);
  for (let i = 0; i < 26; i++) {
    const y = FAR + 1.5 + (SEA - FAR - 4) * (i / 26) ** 1.2;
    const near = (y - FAR) / (SEA - FAR);
    c.fillStyle = fade('#ffe6b4', (0.8 - near * 0.5) * (0.5 + 0.5 * rng()));
    c.fillRect(62 + (rng() - 0.5) * (22 + near * 66), y, 5 + rng() * (8 + near * 14), 0.7 + near * 0.7);
  }
}

/** The country behind the cut: hills running back from the edge, rising and falling with it. */
function country(c: Ctx, ground: (km: number) => number) {
  const roll = wander(71, 26, 0.6);
  // A headland far off, then the near land.
  for (const [from, lift, tone, foot] of [[194, 19, '#5c5273', 18], [208, 10, '#7a6650', 6]] as const) {
    const pts: [number, number][] = [];
    for (let km = from; km <= 424; km += 5) pts.push([km * KMX, Math.min(SEA - 1, ground(km) + (ground(km) > SEA ? -3 : 0)) - (lift + 4 * roll(km)) * ease((km - from) / 34)]);
    const x0 = from * KMX;
    sweep(c, pts);
    c.lineTo(W + 4, SEA + 8);
    c.lineTo(x0 + foot, SEA + 6);
    c.closePath();
    c.fillStyle = ramp(c, x0, 0, W, 0, [[0, mix(tone, C.peach, 0.42)], [0.5, mix(tone, C.peach, 0.12)], [1, mix(tone, C.night, 0.12)]]);
    c.fill();
  }
  // The far side of the island, behind the cut.
  const back: [number, number][] = [];
  for (let km = 86; km <= 166; km += 4) back.push([km * KMX + 3, Math.min(SEA - 1, ground(km) - 1 - 2 * Math.exp(-(((km - 122) / 22) ** 2)))]);
  if (ground(120) < SEA - 1) {
    sweep(c, back);
    c.closePath();
    c.fillStyle = ramp(c, 92, 0, 146, 0, [[0, '#b98a66'], [0.5, '#8a6a5c'], [1, '#6e5762']]);
    c.fill();
  }
}

/** What does not move: hot mantle, and the cold plate going down through it. */
function deepEarth(c: Ctx) {
  c.fillStyle = ramp(c, 0, SEA + 40, 0, H, [[0, mix(COL.mantle, COL.heat, 0.22)], [0.45, mix(COL.mantle, COL.heat, 0.55)], [1, mix(COL.heat, C.ink, 0.45)]]);
  c.fillRect(0, SEA + 36, W, H);
  glow(c, 344, SEA + 104, 100, '#ffd3a0', 0.7, 0.55);
  glow(c, 60, H + 4, 170, '#ffb070', 0.5, 0.4);
  // Slow currents in the mantle: long, faint strokes.
  const rng = makeRng(5);
  c.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const right = i % 2 === 0;
    const x = right ? 268 + rng() * 140 : rng() * 330 - 40;
    const y = right ? SEA + 74 + rng() * 60 : H - 60 + rng() * 60 + x * 0.12;
    c.strokeStyle = fade(rng() > 0.5 ? '#ffe0b8' : '#8f2f2a', 0.1 + rng() * 0.16);
    c.lineWidth = 1 + rng() * 2.4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 22, y + (right ? -7 : 3), x + 46, y + (right ? 1 : 11));
    c.stroke();
  }
  // The plate: stiff cold mantle under a dark skin of ocean crust.
  const line = (off: number): [number, number][] => {
    const pts: [number, number][] = [];
    for (let km = -6; km <= 470; km += 6) {
      const slope = slabTop(km + 3) - slabTop(km - 3);
      pts.push([km * KMX - (slope / 6) * off, slabTop(km) + off]);
    }
    return pts;
  };
  shape(c, [...line(0), ...line(86).reverse()], ramp(c, 40, SEA + 40, 0, SEA + 150, [[0, mix(COL.lid, '#cfdcf2', 0.12)], [0.35, mix(COL.lid, C.night, 0.35)], [1, mix(COL.lid, C.night, 0.68)]]));
  for (let i = 1; i < 5; i++) {
    sweep(c, line(8 + i * 16));
    c.strokeStyle = fade(i % 2 ? '#c5d2ec' : C.night, i % 2 ? 0.06 : 0.12);
    c.lineWidth = 1;
    c.stroke();
  }
  // Heat soaking into its underside.
  sweep(c, line(85));
  c.strokeStyle = fade(C.hot, 0.5);
  c.lineWidth = 2.5;
  c.stroke();
  shape(c, [...line(0), ...line(9).reverse()], mix(COL.oceanCrust, C.ink, 0.25));
  for (let km = -4; km < 430; km += 5) {
    const x = km * KMX;
    c.strokeStyle = fade('#a9adc8', 0.22);
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(x, slabTop(km) + 2 + rng() * 2);
    c.lineTo(x - 1, slabTop(km) + 7.5);
    c.stroke();
  }
}

/** Speckle and short bedding strokes for the land's crust. */
function rockTexture(c: Ctx) {
  const rng = makeRng(404);
  for (let i = 0; i < 260; i++) {
    const x = rng() * W;
    const y = SEA - 40 + rng() * 130;
    c.fillStyle = rng() > 0.5 ? fade('#fff0cf', 0.1 + rng() * 0.14) : fade('#3a2418', 0.1 + rng() * 0.2);
    c.beginPath();
    c.ellipse(x, y, 0.5 + rng() * 2.6, 0.4 + rng() * 0.5, 0, 0, 7);
    c.fill();
  }
}

export interface Margin {
  /** How far the edge is bent, 0 (just sprung back) to 1 (about to go); may swing past zero as it springs. */
  bend: number;
  /** Height change of the ground at full bend, metres, at a distance along the section. */
  bent: (km: number) => number;
  /** The bend that the dashed line remembers: where the ground stood after the last earthquake, or just before this one. */
  from: number;
  /** The tints for ground that has risen and ground that has sunk. */
  up: string;
  down: string;
  /** Years of squeezing so far, for the plate's marks. */
  years: number;
  quaked: boolean;
  /** Metres the sea stands above its level. */
  sea: (km: number) => number;
  /** Seconds or minutes since the fault slipped, as a fade: 1 at the slip, 0 long after. */
  shock: number;
}

export function paintMargin(c: Ctx, s: Stage, m: Margin): void {
  const ground = (km: number) => groundAt(km) - m.bent(km) * m.bend * MPX;
  const surface = (km: number) => SEA - m.sea(km) * MPX;
  s.still(c, 'sky', sky, { box: [0, 0, W, SEA + 6] });
  country(c, ground);
  s.still(c, 'deep', deepEarth, { box: [0, SEA + 34, W, H - SEA - 34] });
  marks(c, m.years);

  // The sea, down to the ground and the ocean floor.
  const top: [number, number][] = [];
  for (let km = -4; km <= 262; km += 3) top.push([km * KMX, surface(km)]);
  const floor: [number, number][] = [];
  for (let km = 262; km >= -4; km -= 3) floor.push([km * KMX, km <= TRENCH ? slabTop(km) : Math.max(surface(km), ground(km))]);
  sweep(c, top);
  sweep(c, floor, true);
  c.closePath();
  c.fillStyle = ramp(c, 0, SEA - 34, 0, SEA + 46, [[0, mix(COL.water, '#8fd0e0', 0.12)], [0.42, mix(COL.water, C.deep, 0.12)], [0.62, mix(COL.water, C.deep, 0.3)], [1, C.deep]]);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 5; i++) {
    const pts = top.map(([x, y], k) => [x, y + 6 + i * 7.5 + Math.sin(k / 3 + i * 2) * 0.8] as [number, number]);
    sweep(c, pts);
    c.setLineDash([26 + i * 9, 18 + i * 7]);
    c.lineDashOffset = i * 31;
    c.strokeStyle = fade('#d6f0f2', 0.3 - i * 0.05);
    c.lineWidth = 1;
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
  sweep(c, top.filter(([x, y]) => x < 200 || y < ground(x / KMX) - 0.6));
  c.strokeStyle = fade('#fff0d2', 0.95);
  c.lineWidth = 1.6;
  c.stroke();

  crust(c, s, m);
  before(c, m, ground);
  fault(c, m);
  scenery(c, ground);

  // Shaking runs out from the slip through the rock.
  if (m.shock > 0.02) {
    const [hx, hy] = [118 * KMX, slabTop(118)];
    glow(c, hx, hy, 90, '#ffe2a8', 0.75 * m.shock, 0.7);
    for (let i = 1; i <= 6; i++) {
      c.beginPath();
      c.arc(hx, hy, i * 17 * (1.35 - 0.35 * m.shock), 0, 7);
      c.strokeStyle = fade('#fff0cf', m.shock * (0.85 - i * 0.11));
      c.lineWidth = 2.6 - i * 0.28;
      c.stroke();
    }
  }
}

/** Where the ground was: the ground that has risen above it, or sunk below it, tinted between the two lines. */
function before(c: Ctx, m: Margin, ground: (km: number) => number) {
  const was = (km: number) => groundAt(km) - m.bent(km) * m.from * MPX;
  const kms = Array.from({ length: 101 }, (_, i) => TRENCH + i * 4);
  if (Math.abs(m.from - m.bend) < 0.02) return;
  for (const up of [true, false]) {
    const [a, b] = [was, ground].map((y) => kms.map((km) => [km * KMX, y(km)] as [number, number]));
    const far = kms.map((km, i) => [km * KMX, up ? Math.min(a[i][1], b[i][1]) : Math.max(a[i][1], b[i][1])] as const);
    trace(c, [...a, ...far.slice().reverse()]);
    c.fillStyle = fade(up ? m.up : m.down, 0.5);
    c.fill();
  }
  sweep(c, kms.map((km) => [km * KMX, was(km)] as const));
  c.setLineDash([4, 3.5]);
  c.strokeStyle = fade('#fff6e2', 0.9);
  c.lineWidth = 1.2;
  c.stroke();
  c.setLineDash([]);
}

/** Pale chevrons on the sinking plate, carried along by the years. */
function marks(c: Ctx, years: number) {
  const step = 74;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = -1; i < 11; i++) {
    const km = i * step + ((years * 0.3) % step);
    const a = Math.atan2(slabTop(km + 4) - slabTop(km - 4), 8 * KMX);
    c.save();
    c.translate(km * KMX - Math.sin(a) * 21, slabTop(km) + Math.cos(a) * 21);
    c.rotate(a);
    // They fade where the words sit.
    const clear = Math.min(1, Math.max(0, Math.abs(km * KMX - 122) - 64) / 22);
    c.strokeStyle = fade('#eaf0ff', 0.45 * clear);
    c.lineWidth = 2;
    for (const dx of [0, 6]) {
      c.beginPath();
      c.moveTo(dx - 3, -4.5);
      c.lineTo(dx + 2, 0);
      c.lineTo(dx - 3, 4.5);
      c.stroke();
    }
    c.restore();
  }
}

/** The edge of the continent, in beds that bend with it. */
function crust(c: Ctx, s: Stage, m: Margin) {
  // The stiff mantle that belongs to the plate, under the crust and only where there is room for it.
  const lid: [number, number][] = [];
  const lidBase: [number, number][] = [];
  for (let km = 126; km <= 424; km += 6) {
    const y = crustBase(km);
    lid.push([km * KMX, y]);
    lidBase.unshift([km * KMX, Math.min(slabTop(km), y + 25 - 4 * ease((km - 200) / 60))]);
  }
  shape(c, [...lid, ...lidBase], ramp(c, 0, SEA + 55, 0, SEA + 92, [[0, mix(COL.lid, C.peach, 0.18)], [1, mix(COL.lid, COL.heat, 0.3)]]));

  const kms: number[] = [];
  for (let km = TRENCH; km <= 424; km += 4) kms.push(km);
  /** The bed line a share `u` of the way down the crust: the top moves with the ground, the bottom stays. */
  const bed = (u: number): [number, number][] => kms.map((km) => {
    const g = groundAt(km);
    const b = crustBase(km);
    // Beds are laid flat under the hills and the island, not draped on them.
    const plain = u < 0.02 ? g : g + (b - g) * u + (Math.max(0, SEA + 8 - g) * 0.55 * (1 - u) * (u < 0.3 ? u / 0.3 : 1));
    return [km * KMX, plain - m.bent(km) * m.bend * MPX * (1 - u) ** 0.8] as [number, number];
  });
  const lit = mix(COL.landCrust, '#ffe9bd', 0.35);
  const tones = [lit, mix(COL.landCrust, '#a4582f', 0.22), COL.landCrust, mix(COL.landCrust, '#8a4a35', 0.45), mix(COL.landCrust, '#6a5a52', 0.3), mix(COL.landCrust, '#7a3f34', 0.5), mix(COL.landCrust, '#4e3a3c', 0.5), mix(COL.landCrust, '#45303a', 0.66)];
  const lines = Array.from({ length: tones.length + 1 }, (_, i) => bed(i / tones.length));
  sweep(c, lines[0]);
  sweep(c, lines[tones.length].slice().reverse(), true);
  c.closePath();
  c.save();
  c.clip();
  tones.forEach((tone, i) => {
    // Each a hair deeper than the next one's top, so no seam shows between them.
    sweep(c, lines[i]);
    sweep(c, lines[i + 1].map(([x, y]) => [x, y + 0.8] as const).reverse(), true);
    c.closePath();
    c.fillStyle = tone;
    c.fill();
  });
  tones.forEach((_, i) => i && dryBrush(c, lines[i], mix6(COL.landCrust, '#fff0cc', 0.55), i + 11, 0.62));
  // The beds are there to show the bend, not to be read one by one.
  quiet(c, 0, SEA - 64, W, 200, mix6(COL.landCrust, '#7a4a35', 0.35), 0.26);
  s.still(c, 'texture', rockTexture, { box: [0, SEA - 44, W, 140] });
  c.fillStyle = ramp(c, 0, SEA - 20, 0, SEA + 74, [[0, fade(C.ink, 0)], [0.4, fade(C.ink, 0.08)], [1, fade(C.ink, 0.46)]]);
  c.fillRect(0, SEA - 60, W, 180);
  // Strain gathers above the stuck part of the fault.
  const strain = clamp01(m.bend);
  if (strain > 0) {
    for (const km of [60, 100, 140, 178]) glow(c, km * KMX, slabTop(km), 52, C.hot, 0.62 * strain, 0.72);
  }
  c.restore();
  // The skin of the land: lit edge.
  sweep(c, lines[0]);
  c.strokeStyle = fade('#fff0cc', 0.9);
  c.lineWidth = 1.5;
  c.stroke();
}

/** The fault: jammed teeth while it is stuck, a clean bright cut once it has slipped. */
function fault(c: Ctx, m: Margin) {
  const strain = clamp01(m.bend);
  const whole: [number, number][] = [];
  for (let km = TRENCH; km <= 424; km += 6) whole.push([km * KMX, slabTop(km)]);
  sweep(c, whole);
  c.strokeStyle = fade(COL.heat, 0.55);
  c.lineWidth = 1.4;
  c.stroke();
  const teeth: [number, number][] = [];
  for (let km = 36, i = 0; km <= 190; km += m.quaked ? 6 : 5.5, i++) teeth.push([km * KMX, slabTop(km) + (m.quaked ? 0 : i % 2 ? 2.6 : -2.6)]);
  const run = () => (m.quaked ? sweep(c, teeth) : trace(c, teeth));
  c.lineJoin = 'round';
  c.lineCap = 'round';
  run();
  c.strokeStyle = fade(C.hot, 0.2 + 0.4 * (m.quaked ? 1 : strain));
  c.lineWidth = 6 + 3 * strain;
  c.stroke();
  run();
  c.strokeStyle = mix(COL.heat, '#fff0cc', m.quaked ? 0.75 : 0.15 + 0.6 * strain);
  c.lineWidth = 2.2;
  c.stroke();
}

/** Trees and houses standing on the ground wherever it has gone. */
function scenery(c: Ctx, ground: (km: number) => number) {
  const tree = (km: number, h: number) => {
    const x = km * KMX;
    const y = Math.max(ground(km - h * 0.25), ground(km + h * 0.25)) + 0.4;
    shape(c, [[x - h * 0.3, y], [x, y - h], [x + h * 0.3, y]], '#3a4438');
  };
  const rng = makeRng(88);
  for (const [a, b, n, h] of [[98, 114, 6, 6.5], [126, 150, 7, 6], [250, 338, 15, 7], [384, 420, 8, 8]] as const)
    for (let i = 0; i < n; i++) tree(a + ((b - a) * (i + rng() * 0.8)) / n, h * (0.65 + rng() * 0.6));
  const house = (km: number, w: number, h: number) => {
    const x = km * KMX;
    const y = Math.min(ground(km - 2), ground(km + 2)) + 1.6;
    c.fillStyle = '#2a2230';
    c.fillRect(x - w / 2, y - h, w, h);
    shape(c, [[x - w / 2 - 1, y - h], [x, y - h - 3.2], [x + w / 2 + 1, y - h]], '#8f3f33');
    c.fillStyle = '#ffd98a';
    c.fillRect(x - 1.1, y - h + 1.6, 2.2, 2.4);
  };
  for (const [km, w, h] of [[120, 6, 5.5], [219, 6, 5], [226, 7, 7.5], [233.5, 6, 5.5], [240, 5, 5], [351, 6, 6], [359, 7.5, 8.5], [367, 6, 6.5], [374, 5.5, 5]] as const) house(km, w, h);
}
