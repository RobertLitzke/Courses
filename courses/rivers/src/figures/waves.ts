// Lesson 7, What a wave knows about the wind: water going round in circles
// under a passing wave (and flattening as the bottom comes near), how wind
// speed, fetch and duration each cap the waves, and an ebb current steepening
// waves until they break, as at Point Wilson.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { stir } from '../../../../models/diagram-art/src/stage';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK, NIGHT, type Pt } from './look';
import { box, patch, rule, run } from './pieces';

const W = 400;
export const G = 9.81;
const TAU = 2 * Math.PI;

// ---- Period, wavelength and speed -------------------------------------------------------------

/** Speed of a deep-water wave of period `T` seconds, in m/s: gT/2π, about 1.56 m/s per second. */
export const deepSpeed = (T: number) => (G * T) / TAU;

/** Wavelength of a deep-water wave of period `T`, in metres: gT²/2π. */
export const deepLength = (T: number) => (G * T * T) / TAU;

/** Speed of a wave in water `h` metres deep when the water is shallow for it: √(g h). */
export const shallowSpeed = (h: number) => Math.sqrt(G * h);

/**
 * The wave number k (2π over the wavelength) of a wave of period `T` in water
 * `h` deep, from ω² = g k tanh(k h), solved by Newton's method.
 */
export function waveNumber(T: number, h: number): number {
  const w = TAU / T;
  let k = Math.max((w * w) / G, w / Math.sqrt(G * h));
  for (let i = 0; i < 40; i++) {
    const th = Math.tanh(k * h);
    const f = G * k * th - w * w;
    const df = G * th + G * k * h * (1 - th * th);
    const next = k - f / df;
    if (Math.abs(next - k) < 1e-12 * k) return next;
    k = next;
  }
  return k;
}

/** Speed of a wave of period `T` in water `h` deep, any depth. */
export const waveSpeed = (T: number, h: number) => TAU / T / waveNumber(T, h);

/** Wavelength of a wave of period `T` in water `h` deep. */
export const waveLength = (T: number, h: number) => TAU / waveNumber(T, h);

/**
 * How far a water parcel at depth `z` below the surface goes round, as shares
 * of the surface's swing [across, up and down], for wave number `k` in water
 * `h` deep: cosh and sinh of k(h - z) over sinh(k h). In deep water both are
 * e^(-k z), so the circles shrink by e^(-π), about 4%, half a wavelength down.
 */
export function orbit(k: number, h: number, z: number): [number, number] {
  if (k * h > 18) {
    const e = Math.exp(-k * z);
    return [e, e];
  }
  const s = Math.sinh(k * h);
  return [Math.cosh(k * (h - z)) / s, Math.sinh(k * (h - z)) / s];
}

/** Water seen from the side, `top` to `base`, in flat steps of wash at the depths `steps` (drawing units). */
const sea = (surf: readonly Pt[], base: number, steps: readonly number[]): SVGElement[] => [
  patch([...surf, [W, base], [0, base]], '#3a93a3'),
  ...steps.filter((y) => y < base).map((y, i) => box(0, y, W, base - y, ['#2b7c8e', '#206678', '#174f61'][i % 3])),
  run(surf, '#f4fbf4', 2.4),
];
const EDGE = { edge: 'rgba(6, 34, 46, 0.62)' };

const m1 = (v: number) => (v < 10 ? v.toFixed(1) : String(Math.round(v)));

export const orbitsFigure = figure(['reach', 'shallow'], (ctx, t) => {
  const f = LOOK.frame(W, 306, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale } = LOOK;
  let T = 6;
  let h = 80;
  let phase = 0;
  const top = 78;
  const room = 184;
  const AMP = 13;
  const paint = () => {
    const k = waveNumber(T, h);
    const L = TAU / k;
    const c = waveSpeed(T, h);
    const s = 300 / L; // one wavelength across 300 px
    // Shallow water is drawn deeper than true (at least 125 units), so the layer and its loops can be seen.
    const v = Math.min(16, Math.max(1, 125 / (h * s)));
    const sv = s * v;
    const floor = top + h * sv;
    const amp = Math.min(AMP, 0.3 * h * sv);
    const showFloor = floor < top + room + 8;
    const base = showFloor ? floor : 306;
    const half = top + (L / 2) * sv;
    const surf: Pt[] = Array.from({ length: 101 }, (_, i) => [i * 4, top - amp * Math.cos((TAU * i * 4) / 300 - phase)]);
    const parts: SVGElement[] = [
      // The wash darkens an eighth, a quarter and half a wavelength down; below the last the wave is not felt.
      ...sea(surf, base, [top + (L / 8) * sv, top + (L / 4) * sv, half]),
      ...(showFloor ? [box(0, floor, W, 306 - floor, '#48605f'), rule(0, floor, W, floor, '#dbe8d6', 1.4)] : []),
    ];
    // Water parcels: each goes round its own small loop, a tail showing which way.
    for (let zp = 0; zp <= room; zp += 25) {
      if (showFloor && top + zp > floor - 5) break;
      const [a, b] = orbit(k, h, zp / sv);
      const A = Math.min(3 * amp, amp * a);
      const B = amp * b;
      for (let x0 = 25; x0 < W; x0 += 50) {
        if (x0 === 225 && zp === 0) continue;
        const th = (TAU * x0) / 300 - phase;
        const y0 = top + zp;
        const at = (q: number): Pt => [x0 - A * Math.sin(q), y0 - B * Math.cos(q)];
        if (A > 0.6) parts.push(svg('ellipse', { cx: x0, cy: y0, rx: A, ry: Math.max(0.3, B), fill: 'none', stroke: INK.cream, 'stroke-width': 1, opacity: 0.45 }));
        if (A > 2) parts.push(run(Array.from({ length: 9 }, (_, i) => at(th + (i / 8) * 1.5)), '#ffffff', 2.4, { opacity: 0.75 }));
        const [x, y] = at(th);
        parts.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 4.6, fill: A > 0.6 ? NIGHT.salt : '#7fa3a8', stroke: '#eafaf6', 'stroke-width': 1.2 }));
      }
    }
    // The bottle rides the surface at x = 225.
    const th = (TAU * 225) / 300 - phase;
    const [ba] = orbit(k, h, 0);
    const bx = 225 - Math.min(3 * amp, amp * ba) * Math.sin(th);
    const by = top - amp * Math.cos(th);
    const halfSeen = half < base - 6 && half < 296;
    parts.push(
      svg('rect', { x: bx - 6, y: by - 17, width: 12, height: 21, rx: 4, fill: '#eef6ea', stroke: INK.ink, 'stroke-width': 1.3 }),
      svg('rect', { x: bx - 2.6, y: by - 23, width: 5.2, height: 6, fill: '#b98a49', stroke: INK.ink, 'stroke-width': 1 }),
      cream(12, 21, `Every ${T} seconds, ${m1(L)} m crest to crest`, { as: 'title' }),
      cream(12, 40, `the wave moves at ${m1(c)} m/s`, { color: NIGHT.flow }), arrow(190, 36, 250, 36, NIGHT.flow, 2.8),
      pale(388, 40, 'a floating bottle', { anchor: 'end' }), rule(290, 41, bx + 8, Math.max(46, by - 18), INK.pale, 1),
      ...(halfSeen ? [rule(0, half, W, half, '#ffe3c2', 1.4, { 'stroke-dasharray': '6 4' }), cream(388, half - 6, `half a wavelength, ${m1(L / 2)} m down`, { anchor: 'end', color: '#ffe3c2', ...EDGE })] : []),
      showFloor
        ? cream(388, Math.min(300, floor + 17), `sea floor, ${h} m down${v > 1.05 ? `, drawn ${v.toFixed(v < 3 ? 1 : 0)}× too deep` : ''}`, { anchor: 'end', ...EDGE })
        : pale(388, 299, `sea floor ${h} m down, far below`, { anchor: 'end', ...EDGE }),
    );
    redraw(g, ...parts);
    const shallow = h < L / 20;
    const deep = h >= L / 2;
    f.readout.textContent = deep
      ? `Deep water for this wave (deeper than half its ${m1(L)} m wavelength). Each parcel goes round a circle and comes back; the circles shrink with depth, and the bottom water does not move. Speed ${m1(c)} m/s, set by the period alone.`
      : shallow
        ? `Shallow for this wave: ${h} m is under a twentieth of its ${m1(L)} m wavelength. The circles have flattened into strokes back and forth, right down to the bottom, and the speed, ${m1(c)} m/s, is set by the depth alone: √(g × depth) = ${m1(shallowSpeed(h))} m/s.`
        : `The wave feels the bottom: the circles flatten into ellipses and the water by the floor slides back and forth. It slows to ${m1(c)} m/s, from ${m1(deepSpeed(T))} m/s in deep water, and its wavelength shortens to ${m1(L)} m.`;
    if (t.goal === 'reach' && !deep) t.done();
    if (t.goal === 'shallow' && shallow) t.done();
  };
  // The wave runs while the reader is at it, and again at a tap on the water.
  const waves = stir(f.node, ctx, (dt) => { phase = (phase + (TAU * dt) / (1.6 + T * 0.18)) % TAU; paint(); }, 9);
  f.svg.addEventListener('pointerdown', () => waves.wake());
  const period = slider('Wave period', 2, 14, 1, T, (v) => `${v} s`, (v) => { T = v; paint(); waves.wake(); }, 'wind');
  const depth = slider('Water depth', { min: 1, max: 100, step: 1, scale: 'log', value: h, show: (v) => `${v} m`, onInput: (v) => { h = v; paint(); waves.wake(); }, color: 'sediment' });
  f.controls.append(period.node, depth.node);
  paint();
  return f.node;
});

// ---- What the wind can build ------------------------------------------------------------------

export type Limit = 'fetch' | 'duration' | 'full';

export interface Sea {
  /** Significant wave height, metres. */
  height: number;
  /** Period at the peak of the spectrum, seconds. */
  period: number;
  /** What capped it. */
  limit: Limit;
  /** The heights each limit alone would allow, metres. */
  allows: Record<Limit, number>;
}

/** Metres a second in a knot. */
export const KNOT = 0.5144;

/**
 * The waves a steady wind of `wind` m/s builds over `fetchKm` of open water in
 * `hours`: a simple fetch-limited growth law of the kind fitted to the North
 * Sea measurements (JONSWAP, 1973), as the US Army Corps of Engineers' manual
 * uses it. In units scaled by the wind (x = gF/U²): height 0.0016 √x U²/g,
 * period 0.286 x^⅓ U/g. A short blow reaches only the fetch x_t =
 * (g t / 68.8 U)^1.5. Neither can pass a fully developed sea, height 0.24 U²/g
 * and period 7.15 U/g.
 */
export function windSea(wind: number, fetchKm: number, hours: number): Sea {
  const U = Math.max(0.5, wind);
  const x = (G * fetchKm * 1000) / (U * U);
  const xt = Math.pow((G * hours * 3600) / (U * 68.8), 1.5);
  const hOf = (xx: number) => 0.0016 * Math.sqrt(xx) * (U * U) / G;
  const allows: Record<Limit, number> = { fetch: hOf(x), duration: hOf(xt), full: (0.24 * U * U) / G };
  const limit = (Object.keys(allows) as Limit[]).reduce((a, b) => (allows[b] < allows[a] ? b : a));
  const xe = Math.min(x, xt);
  const period = Math.min(0.286 * Math.cbrt(xe) * U / G, (7.15 * U) / G);
  return { height: allows[limit], period, limit, allows };
}

const ft = (m: number) => Math.round(m * 3.281);
const mft = (m: number) => `${m < 1 ? m.toFixed(2) : m.toFixed(1)} m (${m < 0.15 ? 'under 1' : ft(m)} ft)`;

const WHAT: Record<Limit, string> = {
  fetch: 'Fetch',
  duration: 'Duration',
  full: 'Wind speed',
};

export const fetchFigure = figure(['every'], (_ctx, t) => {
  const f = LOOK.frame(W, 296, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, cream, pale, deep } = LOOK;
  let kn = 30;
  let km = 40;
  let hours = 12;
  const seen = new Set<Limit>();
  const paint = () => {
    const sea1 = windSea(kn * KNOT, km, hours);
    const L = deepLength(sea1.period);
    // The waves to scale across (250 m wide), heights three times too big.
    const sx = W / 250;
    const sy = sx * 3;
    const [mid, base] = [96, 164];
    const surf: Pt[] = Array.from({ length: 201 }, (_, i) => [i * 2, mid - (sea1.height / 2) * sy * Math.cos((TAU * i * 2) / sx / L)]);
    // Three bars: the height each limit alone would allow, on a ratio scale from 0.1 m to 30 m.
    const [x0, x1] = [92, 388];
    const X = (m: number) => x0 + (Math.log(Math.max(0.1, Math.min(30, m)) / 0.1) / Math.log(300)) * (x1 - x0);
    const bars: SVGElement[] = [];
    (['full', 'fetch', 'duration'] as Limit[]).forEach((k, i) => {
      const y = 194 + i * 25;
      const on = k === sea1.limit;
      const col = k === 'full' ? COL.wind : k === 'fetch' ? COL.salt : COL.soft;
      const v = `${sea1.allows[k] < 1 ? sea1.allows[k].toFixed(2) : sea1.allows[k].toFixed(1)} m${on ? ', the limit' : ''}`;
      const inside = X(sea1.allows[k]) > 290;
      // A figure written inside its bar keeps clear of the dashed line at the limit.
      const right = !on && inside && X(sea1.allows[k]) - X(sea1.height) < 55 ? X(sea1.height) : X(sea1.allows[k]);
      bars.push(
        (on ? ink : soft)(x0 - 8, y + 13, WHAT[k], { anchor: 'end', color: deep(col) }),
        box(x0, y, Math.max(2, X(sea1.allows[k]) - x0), 18, col, { opacity: on ? 1 : 0.4 }),
        (on ? ink : soft)(right + (inside ? -7 : 7), y + 13, v, { anchor: inside ? 'end' : 'start', ...(inside && on ? { color: '#ffffff' } : inside ? { color: INK.ink } : {}) }),
      );
    });
    redraw(g,
      box(0, 0, W, base, LOOK.dusk[0]),
      ...sea(surf, base, [mid + 24, mid + 46]),
      cream(12, 21, `${mft(sea1.height)} high`, { as: 'title' }),
      pale(388, 21, `${sea1.period.toFixed(1)} s apart, ${Math.round(L)} m crest to crest`, { anchor: 'end' }),
      pale(12, 157, '250 m of sea. Heights are drawn three times too big.', EDGE),
      ...(open() ? [
        ...[0.1, 1, 10].flatMap((m) => [rule(X(m), 184, X(m), 270, INK.ink, 0.8, { opacity: 0.25 }), soft(X(m), 287, `${m} m`, { anchor: 'middle' })]),
        ...bars,
        rule(X(sea1.height), 182, X(sea1.height), 270, INK.ink, 1.6, { 'stroke-dasharray': '4 3' }),
        soft(12, 180, 'The waves each would allow by itself'),
      ] : [soft(W / 2, 226, 'What each of the three would allow alone', { anchor: 'middle' }), soft(W / 2, 242, 'shows here once you have guessed.', { anchor: 'middle' })]),
    );
    if (!open()) return;
    seen.add(sea1.limit);
    const which = sea1.limit === 'fetch'
      ? `The fetch: ${km.toLocaleString('en-US')} km of water is not enough room for this wind to build bigger waves, however long it blows.`
      : sea1.limit === 'duration'
        ? `The duration: in ${hours} ${hours === 1 ? 'hour' : 'hours'} the waves have not had time to grow across all ${km.toLocaleString('en-US')} km. They would keep growing if the wind held.`
        : `The wind speed: the sea is fully developed. The waves move about as fast as the wind and take no more from it, so more fetch or time adds nothing.`;
    const left = (['fetch', 'duration', 'full'] as Limit[]).filter((l) => !seen.has(l)).map((l) => WHAT[l].toLowerCase());
    f.readout.textContent = `${which}${left.length ? ` Still to find a setting where it is ${left.join(' or ')}.` : ''}`;
    if (seen.size === 3) t.done();
  };
  const wind = slider('Wind', 5, 60, 1, kn, (v) => `${v} kn (${Math.round(v * KNOT)} m/s)`, (v) => { kn = v; paint(); }, 'wind');
  const fetch = slider('Fetch', { min: 1, max: 2000, step: 1, scale: 'log', value: km, show: (v) => `${v.toLocaleString('en-US')} km`, onInput: (v) => { km = v; paint(); }, color: 'salt' });
  const dur = slider('Duration', { min: 1, max: 72, step: 1, scale: 'log', value: hours, show: (v) => `${v} h`, onInput: (v) => { hours = v; paint(); }, color: 'soft' });
  f.controls.append(wind.node, fetch.node, dur.node);
  const open = guessFirst(t, f, {
    ask: 'A 30-knot southerly has blown for 12 hours up the main basin of Puget Sound, about 40 km of open water. What sets the size of its waves?',
    options: ['The wind speed', 'The fetch', 'How long it has blown'],
    answer: 1,
    sliders: [wind, fetch, dur],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Against the current ----------------------------------------------------------------------

/** The wave in the ebb figure: a 4-second wind sea, 0.8 m high in still water. */
export const EBB_WAVE = { period: 4, height: 0.8 } as const;

/** Waves break when their height passes about a seventh of their length. */
export const BREAK_STEEPNESS = 1 / 7;

/**
 * A deep-water wave of period `T` meeting a current of `U` m/s (negative runs
 * against the waves). The wave keeps its period as seen from the shore, so it
 * shortens and, keeping its flow of energy, grows (Longuet-Higgins and
 * Stewart, 1961): c/c0 = (1 + √(1 + 4U/c0)) / 2 and H/H0 = c0 / √(c (c + 2U)).
 * `blocked` when the current is faster than the waves can carry energy upstream.
 */
export function onCurrent(T: number, U: number): { length: number; height: number; blocked: boolean } {
  const c0 = deepSpeed(T);
  const d = 1 + (4 * U) / c0;
  if (d <= 0) return { length: 0, height: Infinity, blocked: true };
  const c = (c0 / 2) * (1 + Math.sqrt(d));
  const q = c * (c + 2 * U);
  if (q <= 0) return { length: 0, height: Infinity, blocked: true };
  return { length: (c / c0) ** 2, height: c0 / Math.sqrt(q), blocked: false };
}

/** The steepness (height over length) of the ebb figure's wave on a current of `U` m/s. */
export function ebbSteepness(U: number): number {
  const r = onCurrent(EBB_WAVE.period, U);
  if (r.blocked) return Infinity;
  return (EBB_WAVE.height * r.height) / (deepLength(EBB_WAVE.period) * r.length);
}

/** The wind, on the dark ground. */
const WIND = '#cdebc2';

export const ebbFigure = figure(['break'], (ctx, t) => {
  const f = LOOK.frame(W, 292, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale } = LOOK;
  let ebb = 0;
  let phase = 0;
  const L0 = deepLength(EBB_WAVE.period);
  const paint = () => {
    const U = -ebb * KNOT;
    const r = onCurrent(EBB_WAVE.period, U);
    const steep = ebbSteepness(U);
    const breaking = steep >= BREAK_STEEPNESS;
    const L = L0 * Math.max(r.length, 0.2);
    // Breaking holds a wave to the steepest it can stand.
    const H = breaking ? L * BREAK_STEEPNESS : EBB_WAVE.height * r.height;
    // 400 px for 100 m across; up and down drawn four times true size.
    const sx = 4;
    const sy = sx * 4;
    const mid = 92;
    const base = 204;
    const pts: Pt[] = [];
    for (let x = 0; x <= W; x += 2) {
      const th = (TAU * x) / (L * sx) - phase;
      // A crest sharpens as the wave steepens (a second harmonic, as real crests do).
      const sharp = Math.min(0.45, steep * 3);
      pts.push([x, mid - (H / 2) * sy * (Math.cos(th) + sharp * Math.cos(2 * th))]);
    }
    const parts: SVGElement[] = [...sea(pts, base, [142, 174])];
    if (breaking) {
      // A crest past its limit topples forward.
      for (let n = Math.floor(-phase / TAU) - 1; n < 60; n++) {
        const x = ((phase + n * TAU) * L * sx) / TAU;
        if (x < -10 || x > W + 10) continue;
        const y = pts[Math.max(0, Math.min(200, Math.round(x / 2)))][1];
        parts.push(svg('path', { d: `M${x - 10},${y + 7}Q${x - 4},${y - 6} ${x + 7},${y - 2}Q${x + 13},${y + 2} ${x + 10},${y + 8}Q${x + 6},${y + 3} ${x},${y + 4}Z`, fill: '#ffffff', stroke: LOOK.dusk[0], 'stroke-width': 1 }));
      }
    }
    // The wind from the west, the ebb from the east: one arrow for every half knot.
    parts.push(cream(12, 24, 'wind and waves, east', { color: WIND }), arrow(152, 20, 212, 20, WIND, 2.8), pale(388, 24, '100 m of water', { anchor: 'end' }));
    const n = Math.round(ebb * 2);
    const long = 30 + ebb * 12;
    for (let i = 0; i < n; i++) {
      const [x, y] = [386 - Math.floor(i / 2) * 84 - (i % 2) * 30, 158 + (i % 2) * 17];
      parts.push(arrow(x, y, x - long, y, NIGHT.flow, 2.6));
    }
    parts.push(cream(12, 196, ebb === 0 ? 'slack water, no current' : `ebb, ${ebb.toFixed(1)} knots west`, { color: NIGHT.flow, ...EDGE }));
    // How steep the waves are, against the steepness at which they break.
    const [g0, g1] = [12, 388];
    const S = (v: number) => g0 + ((g1 - g0) * Math.min(v, 0.2)) / 0.2;
    parts.push(
      cream(12, 227, `${breaking ? 'breaking at ' : ''}${H.toFixed(1)} m high, ${Math.round(L)} m long`), pale(12, 285, 'flat'), pale(388, 285, 'steeper', { anchor: 'end' }),
      cream(388, 227, `${breaking ? 'would be' : 'steepness'} 1 in ${Math.round(1 / Math.min(steep, 1))}`, { anchor: 'end', color: breaking ? '#ffb199' : INK.cream }),
      box(g0, 238, g1 - g0, 16, '#000000', { opacity: 0.25 }), box(g0, 238, S(steep) - g0, 16, breaking ? NIGHT.flow : NIGHT.salt),
      ...(open() ? [rule(S(BREAK_STEEPNESS), 232, S(BREAK_STEEPNESS), 262, INK.cream, 1.8, { 'stroke-dasharray': '4 3' }), cream(S(BREAK_STEEPNESS), 276, '1 in 7: waves break', { anchor: 'middle' })] : []),
    );
    redraw(g, ...parts);
    if (!open()) return;
    f.readout.textContent = ebb === 0
      ? `Slack water: a 4-second sea ${EBB_WAVE.height} m high and ${Math.round(L0)} m long, one in ${Math.round(1 / steep)} steep. Run the ebb against it.`
      : breaking
        ? `Against ${ebb.toFixed(1)} knots of ebb the waves are ${Math.round(r.length * 100)}% as long and would grow ${r.height.toFixed(1)} times higher: steeper than about one in seven, so the crests topple first. The same wind on slack water made an easy sea.`
        : `Against ${ebb.toFixed(1)} knots of ebb the waves keep their period but shorten to ${Math.round(r.length * 100)}% of their length, and grow ${r.height.toFixed(1)} times higher to carry the same energy. One in ${Math.round(1 / steep)} steep.`;
    if (breaking) t.done();
  };
  const waves = stir(f.node, ctx, (dt) => { phase = (phase + (TAU * dt) / 2.8) % TAU; paint(); }, 9);
  f.svg.addEventListener('pointerdown', () => waves.wake());
  const cur = slider('Ebb current', 0, 3, 0.1, 0, (v) => `${v.toFixed(1)} kn`, (v) => { ebb = Math.round(v * 10) / 10; paint(); waves.wake(); }, 'flow');
  f.controls.append(cur.node);
  const open = guessFirst(t, f, {
    ask: 'A 4-second sea, 0.8 m high, runs into an ebb flowing against it. How fast must the ebb run before the waves begin to break?',
    options: ['Under half a knot', 'Two or three knots', 'About ten knots'],
    answer: 1,
    sliders: [cur],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures = {
  'waves-orbits': orbitsFigure,
  'waves-fetch': fetchFigure,
  'waves-ebb': ebbFigure,
};

