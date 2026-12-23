// Lesson 3, Why so high? Waves passing a small insect or bouncing off it as
// the pitch changes; the trade-off between finding small prey and reaching
// far, as the air soaks up high sound (guess first); and the two shapes of
// call, sweeps and steady tones, on a sonogram with slowed sound.

import { svg } from 'didactics/dom';
import { label, line, redraw, small } from 'didactics/draw';
import { COL, animate, axes, figure, frame, guessFirst, named, pick, pills, slider, tint, toggles, type FigureFactory } from './kit';
import { chirp, DEEP, LOOK, scales } from './look';
import { playButton, type Call } from './sound';

const W = 400;

/** The speed of sound in air at about 20 °C, metres a second. */
export const SPEED = 343;

/** Wavelength in millimetres of a sound of `khz` kilohertz. */
export const wavelength = (khz: number): number => SPEED / khz;

// How much air at 20 °C and middling humidity soaks up sound, in decibels a
// metre, by frequency in kilohertz (round values from ISO 9613-1).
const ABS: readonly (readonly [number, number])[] = [
  [10, 0.16], [20, 0.5], [30, 0.85], [40, 1.25], [50, 1.65], [60, 2.05], [80, 2.7], [100, 3.3], [120, 3.9], [150, 4.8],
];

/** Loss to the air, in decibels for each metre the sound travels. */
export function absorption(khz: number): number {
  if (khz <= ABS[0][0]) return ABS[0][1];
  for (let i = 1; i < ABS.length; i++) {
    const [f1, a1] = ABS[i];
    const [f0, a0] = ABS[i - 1];
    if (khz <= f1) return a0 + ((a1 - a0) * (khz - f0)) / (f1 - f0);
  }
  return ABS[ABS.length - 1][1];
}

export interface Target {
  name: string;
  /** Half its size in metres: the size that sets where its echo fades. */
  radius: number;
  /** How strongly it echoes when the waves are short beside it, in decibels (target strength at 1 m). */
  strength: number;
}

/** A midge 3 mm long, and a moth with wings 4 cm across. */
export const MIDGE: Target = { name: 'midge', radius: 0.001, strength: -66 };
export const MOTH: Target = { name: 'moth', radius: 0.02, strength: -30 };

/**
 * How strongly a target echoes at `khz`: its full strength once its size is
 * about the wavelength or more, falling with the fourth power of size over
 * wavelength below that (Rayleigh scattering).
 */
export function targetStrength(khz: number, tg: Target): number {
  const ka = ((2 * Math.PI * khz * 1000) / SPEED) * tg.radius;
  return tg.strength + (ka < 1 ? 40 * Math.log10(ka) : 0);
}

/** How loud a call is 10 cm from the bat's mouth, in decibels. */
export const CALL_DB = 130;

/** The faintest echo the bat picks out in this model, in decibels. */
export const THRESHOLD = 20;

/**
 * The echo's level at the bat, in decibels, from a target `r` metres away:
 * the call spreads out on the way there and the echo on the way back, and
 * the air takes its share both ways.
 */
export function echoLevel(khz: number, tg: Target, r: number): number {
  return CALL_DB - 20 * Math.log10(r / 0.1) - 20 * Math.log10(r) + targetStrength(khz, tg) - 2 * absorption(khz) * r;
}

export const heard = (khz: number, tg: Target, r: number): boolean => echoLevel(khz, tg, r) >= THRESHOLD;

/** The farthest a target can be and still be heard, in metres (0 if not even at 10 cm). */
export function reach(khz: number, tg: Target): number {
  let lo = 0.1;
  let hi = 60;
  if (!heard(khz, tg, lo)) return 0;
  if (heard(khz, tg, hi)) return hi;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (heard(khz, tg, mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The share of a big target's echo that a target sends back at `khz`, from 0 to 1 (as power). */
export const echoShare = (khz: number, tg: Target): number => Math.min(1, Math.pow(((2 * Math.PI * khz * 1000) / SPEED) * tg.radius, 4));

// ---- Waves past a small insect ---------------------------------------------------------------------

export const wavesFigure = figure(['bounce'], (ctx, t) => {
  const f = frame(W, 200, 4);
  const g = svg('g');
  f.svg.append(g);
  let khz = 20;
  let target = MIDGE;
  let phase = 0;
  let sawWeak = false;
  let sawStrong = false;
  const px = 4; // drawing units a millimetre
  const tx = 240;
  const ty = 96;

  const paint = () => {
    const lam = wavelength(khz) * px;
    const share = echoShare(khz, target);
    const parts: SVGElement[] = [];
    // Incoming crests, moving right; they carry on past the insect.
    for (let x = 20 + (phase % 1) * lam; x < 392; x += lam) {
      parts.push(line(x, 16, x, 176, COL.call, 1.6, { opacity: x > tx ? 0.55 : 0.9 }));
    }
    // The echo: rings spreading back from the insect, as strong as its share.
    for (let k = 1; k * lam < 240; k++) {
      const r = (k - (phase % 1)) * lam;
      if (r <= 2) continue;
      const fade = Math.max(0, 1 - r / 230);
      parts.push(svg('path', { d: `M${tx - r * 0.5},${ty - r * 0.86} A${r},${r} 0 0 0 ${tx - r * 0.5},${ty + r * 0.86}`, fill: 'none', stroke: COL.echo, 'stroke-width': 2.2, opacity: Math.min(1, share * 1.2) * fade }));
    }
    if (target === MIDGE) {
      parts.push(svg('ellipse', { cx: tx, cy: ty, rx: 1.5 * px, ry: 0.5 * px, fill: COL.moth }), line(tx - 2, ty - 2, tx + 4, ty - 7, COL.moth, 1), line(tx - 2, ty + 2, tx + 4, ty + 7, COL.moth, 1));
    } else {
      const s = 20 * px;
      parts.push(
        svg('ellipse', { cx: tx, cy: ty - s / 2, rx: 14, ry: s / 2 - 6, fill: tint(COL.moth, 0.8) }),
        svg('ellipse', { cx: tx, cy: ty + s / 2, rx: 14, ry: s / 2 - 6, fill: tint(COL.moth, 0.8) }),
        svg('ellipse', { cx: tx, cy: ty, rx: 5, ry: 14, fill: COL.moth }),
      );
    }
    parts.push(
      svg('rect', { x: 0, y: 178, width: W, height: 22, fill: COL.paper }),
      line(24, 186, 24 + lam, 186, COL.ink, 1.2),
      line(24, 182, 24, 190, COL.ink, 1.2),
      line(24 + lam, 182, 24 + lam, 190, COL.ink, 1.2),
      small(30 + lam, 190, `one wavelength, ${wavelength(khz).toFixed(1)} mm`, {}),
      small(392, 190, target === MIDGE ? 'midge 3 mm long' : 'moth, wings 4 cm across', { anchor: 'end', soft: true }),
      label(14, 12, 'call →', { size: 'small', bold: true, fill: COL.call }),
      label(110, 12, `← echo, ${share >= 0.995 ? 'full strength' : `${share < 0.01 ? (share * 100).toFixed(1) : Math.round(share * 100)}% of full strength`}`, { size: 'small', bold: true, fill: COL.echo }),
    );
    redraw(g, ...parts);
  };

  const describe = () => {
    const share = echoShare(khz, target);
    if (target === MOTH) return `At ${khz} kHz the waves are ${wavelength(khz).toFixed(0)} mm long, shorter than the moth's 4 cm wings, so it sends back a full echo. Big insects echo at any pitch a bat uses.`;
    if (share < 0.05) return `At ${khz} kHz each wave is ${wavelength(khz).toFixed(0)} mm long, several times the midge. The waves wash past it almost untouched, and its echo is ${(share * 100).toFixed(1)}% of full strength.`;
    if (share < 0.5) return `At ${khz} kHz the waves are ${wavelength(khz).toFixed(1)} mm long, closer to the midge's size; its echo has grown to ${Math.round(share * 100)}% of full strength.`;
    return `At ${khz} kHz the waves are ${wavelength(khz).toFixed(1)} mm long, about the midge's size or less, and it bounces back a strong echo, ${share >= 0.995 ? 'full strength' : `${Math.round(share * 100)}%`}.`;
  };

  const update = () => {
    const share = echoShare(khz, target);
    if (target === MIDGE && share < 0.05) sawWeak = true;
    if (target === MIDGE && share >= 0.5) sawStrong = true;
    paint();
    const next = target !== MIDGE || (sawWeak && sawStrong) ? ''
      : !sawStrong ? ' Raise the pitch until the midge echoes strongly.'
        : ' Now lower the pitch until the echo almost vanishes.';
    f.readout.textContent = describe() + next;
    if (sawWeak && sawStrong) t.done();
  };

  const fs = slider('Pitch of the call', 10, 120, 1, khz, (v) => `${v} kHz`, (v) => { khz = v; update(); }, 'call');
  const which = named(pick(['Midge', 'Moth'], 0, (i) => { target = i === 0 ? MIDGE : MOTH; update(); }), 'Insect:');
  f.controls.append(fs.node, which.node);
  update();
  animate(f.node, ctx, (dt) => {
    phase += dt * 0.8;
    paint();
  });
  return f.node;
});

// ---- The trade-off: small prey against long range (guess first) ------------------------------------

export const tradeoffFigure = figure(['both'], (_ctx, t) => {
  const f = frame(W, 236, 3);
  const g = svg('g');
  f.svg.append(g);
  // It starts where neither insect is heard, so both have to be found.
  let khz = 100;
  let midgeAt: number | null = null;
  let mothAt: number | null = null;
  const ax = axes({
    x: 44, y: 22, w: 330, h: 150, xmin: 10, xmax: 120, ymin: 0.5, ymax: 40, ylog: true,
    xlabel: 'pitch of the call, kHz', ylabel: 'farthest it is heard, m',
    xticks: [20, 40, 60, 80, 100, 120], yticks: [0.5, 1, 2, 5, 10, 20, 40], ink: COL.ink, grid: COL.grid,
  });
  const freqs = Array.from({ length: 111 }, (_, i) => 10 + i);
  const curve = (tg: Target) => freqs.map((q) => [q, Math.max(0.3, reach(q, tg))] as [number, number]);

  const paint = () => {
    const parts: SVGElement[] = [
      ...ax.parts,
      ax.path(curve(MOTH), COL.moth, 2.2),
      ax.path(curve(MIDGE), COL.moth, 2.2, { 'stroke-dasharray': '5 3' }),
      small(ax.X(14), ax.Y(reach(14, MOTH)) - 6, 'moth', { fill: COL.moth, bold: true }),
      small(ax.X(66), ax.Y(reach(66, MIDGE)) - 6, 'midge', { fill: COL.moth, bold: true }),
      svg('circle', { cx: ax.X(khz), cy: ax.Y(2), r: 4, fill: heard(khz, MIDGE, 2) ? COL.good : COL.paper, stroke: COL.ink, 'stroke-width': 1 }),
      svg('circle', { cx: ax.X(khz), cy: ax.Y(10), r: 4, fill: heard(khz, MOTH, 10) ? COL.good : COL.paper, stroke: COL.ink, 'stroke-width': 1 }),
      line(ax.X(khz), ax.Y(40), ax.X(khz), ax.Y(0.5), COL.call, 1.6),
      small(ax.X(khz) + 6, ax.Y(2) + 3, 'midge at 2 m', {}),
      small(ax.X(khz) + 6, ax.Y(10) + 3, 'moth at 10 m', {}),
    ];
    parts.push(
      small(10, 222, midgeAt === null ? '○ midge at 2 m: not found yet' : `✓ midge at 2 m found at ${midgeAt} kHz`, { bold: midgeAt !== null, fill: midgeAt === null ? COL.soft : COL.good }),
      small(210, 222, mothAt === null ? '○ moth at 10 m: not found yet' : `✓ moth at 10 m found at ${mothAt} kHz`, { bold: mothAt !== null, fill: mothAt === null ? COL.soft : COL.good }),
    );
    redraw(g, ...parts);
    if (!open()) return;
    const m = echoLevel(khz, MIDGE, 2);
    const o = echoLevel(khz, MOTH, 10);
    const say = (lv: number) => (lv >= THRESHOLD ? `heard (${Math.round(lv)} dB)` : `too faint (${Math.round(lv)} dB)`);
    f.readout.textContent = `${khz} kHz: waves ${wavelength(khz).toFixed(1)} mm long; the air takes ${absorption(khz).toFixed(1)} dB a metre. Midge at 2 m ${say(m)}; moth at 10 m ${say(o)}. The bat needs ${THRESHOLD} dB.`;
  };
  const update = () => {
    if (heard(khz, MIDGE, 2) && midgeAt === null) midgeAt = khz;
    if (heard(khz, MOTH, 10) && mothAt === null) mothAt = khz;
    paint();
    if (midgeAt !== null && mothAt !== null) t.done();
  };
  const fs = slider('Pitch of the call', 10, 120, 1, khz, (v) => `${v} kHz`, (v) => { khz = v; if (open()) update(); }, 'call');
  f.controls.append(fs.node);
  const open = guessFirst(t, f, {
    ask: 'A midge 3 mm long hangs 2 m ahead of a bat. Which call is most likely to find it?',
    options: ['20 kHz: low sounds carry farthest', 'About 50 kHz', '120 kHz: the shortest waves'],
    answer: 1,
    sliders: [fs],
    reveal: 'done',
    after: () => update(),
  });
  paint();
  return f.node;
});

// ---- Sweeps and steady tones: a sonogram -------------------------------------------------------------

export interface BatCall {
  name: string;
  kind: 'FM' | 'CF';
  /** How long each call lasts and how often one starts, in seconds. */
  length: number;
  every: number;
  /** The calls in a fifth of a second, real time. */
  calls: Call[];
}

/** A steady tone with a short rise at the start and a sweep down at the end, as a horseshoe bat calls. */
const cf = (at: number): Call[] => [
  { at, dur: 0.002, from: 76000, to: 83000 },
  { at: at + 0.002, dur: 0.045, from: 83000, to: 83000 },
  { at: at + 0.047, dur: 0.003, from: 83000, to: 68000 },
];

/** Search calls, from published ranges: start, end and length are typical, not one bat's. */
export const CALLS: BatCall[] = [
  { name: 'Big brown bat', kind: 'FM', length: 0.008, every: 0.12, calls: [0.01, 0.13].map((at) => ({ at, dur: 0.008, from: 55000, to: 25000 })) },
  { name: 'Yuma myotis', kind: 'FM', length: 0.004, every: 0.08, calls: [0.01, 0.09, 0.17].map((at) => ({ at, dur: 0.004, from: 90000, to: 48000 })) },
  { name: 'Greater horseshoe bat', kind: 'CF', length: 0.05, every: 0.08, calls: [0.01, 0.09, 0.17].flatMap(cf) },
];

/** The share of the time a bat is calling: low for sweeps, high for steady tones. */
export const dutyCycle = (b: BatCall): number => b.length / b.every;

/** How many bright glints a moth beating its wings `hz` times a second puts in an echo `dur` seconds long (one a beat, as the wings face the bat). */
export const glints = (dur: number, hz = 40): number => Math.floor(dur * hz);

/** Wingbeats a second of the moth in the sonogram. */
const BEAT = 40;
/** When its wings face the bat, in milliseconds, over the fifth of a second shown. */
const FLASHES = Array.from({ length: BEAT / 5 }, (_, i) => ((i + 0.5) * 1000) / BEAT);
/** The echo of a moth 1 m away, in seconds after the call. */
const DELAY = 0.006;

/** Each echo in the fifth of a second shown: when it starts and ends, in milliseconds. */
export function echoSpans(b: BatCall): [number, number][] {
  const out: [number, number][] = [];
  for (const c of b.calls) {
    const at = (c.at + DELAY) * 1000;
    const last = out[out.length - 1];
    if (last && Math.abs(last[1] - at) < 1e-6) last[1] = at + c.dur * 1000;
    else out.push([at, at + c.dur * 1000]);
  }
  return out.map(([s, e]) => [s, Math.min(200, e)]);
}

/** Which flashes of the wings an echo is there to catch. */
export const flashesCaught = (b: BatCall): number[] => FLASHES.filter((ms) => echoSpans(b).some(([s, e]) => ms >= s && ms <= e));

// What the reader should be able to work out: a long steady call is out there
// when the moth's wings flash, again and again, so its echo carries the
// wingbeat; a short sweep is over between flashes and mostly misses them.
export const callsFigure = figure(['compare'], (_ctx, t) => {
  const [top, tall, lane, floor] = [52, 118, 211, 284];
  const f = LOOK.frame(W, 326, 4);
  const g = svg('g');
  f.svg.append(g);
  let which = 0;
  let echo = false;
  const seen = { FM: false, CF: false };
  const ax = scales({
    x: 40, y: top, w: 340, h: tall, xmax: 200, ymax: 120, drop: floor - top - tall,
    xticks: [0, 50, 100, 150, 200], yticks: [0, 20, 40, 60, 80, 100, 120], xname: 'time, ms', yname: 'kHz',
  });
  // A moth end on: wings spread to face the bat, or edge on to it.
  const moth = (x: number, facing: boolean, on: boolean) => svg('g', { transform: `translate(${x} ${lane})`, opacity: on ? 1 : facing ? 0.6 : 0.4 },
    svg('path', { d: facing ? 'M0,1 C-3,-9 -12,-9 -11,-3 C-10,1 -5,3 0,2 C5,3 10,1 11,-3 C12,-9 3,-9 0,1 Z' : 'M0,1 C-2,-1 -8,-1 -10,0.4 C-6,2 -3,2 0,1.6 C3,2 6,2 10,0.4 C8,-1 2,-1 0,1 Z', fill: COL.moth }),
    svg('ellipse', { cx: 0, cy: 1, rx: 1.7, ry: 3.8, fill: COL.bat }));

  const paint = () => {
    const b = CALLS[which];
    const hits = echo ? flashesCaught(b) : [];
    const parts: SVGElement[] = [
      svg('rect', { x: 40, y: ax.Y(20), width: 340, height: ax.Y(0) - ax.Y(20), fill: COL.bat, opacity: 0.07 }),
      ...ax.parts,
      LOOK.ink(40, 21, b.name, { as: 'title' }),
      LOOK.soft(386, 21, `calling ${Math.round(dutyCycle(b) * 100)}% of the time`, { anchor: 'end' }),
      LOOK.soft(45, ax.Y(20) + 14, 'people hear up to here'),
    ];
    if (echo) {
      parts.push(LOOK.soft(45, lane - 15, 'the moth’s wings, 40 beats a second'));
      for (const ms of FLASHES) {
        const on = hits.includes(ms);
        parts.push(svg('rect', { x: ax.X(ms) - 3, y: lane + 31, width: 6, height: floor - lane - 31, fill: COL.moth, opacity: on ? 0.42 : 0.16 }), moth(ax.X(ms), true, on));
      }
      for (let i = 1; i < FLASHES.length; i++) parts.push(moth(ax.X((FLASHES[i - 1] + FLASHES[i]) / 2), false, false));
      for (const [s, e] of echoSpans(b)) {
        const pts: [number, number][] = [[ax.X(s), floor]];
        for (let ms = s; ms <= e; ms += 0.25) {
          const near = Math.min(...FLASHES.map((q) => Math.abs(q - ms)));
          pts.push([ax.X(ms), floor - 9 - 27 * Math.exp(-((near / 0.75) ** 2))]);
        }
        pts.push([ax.X(e), floor]);
        parts.push(svg('path', { d: `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' L')} Z`, fill: COL.echo, 'fill-opacity': 0.55, stroke: COL.echo, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
      }
      parts.push(LOOK.soft(380, lane + 24, 'loudness of its echo', { anchor: 'end' }));
    } else parts.push(LOOK.soft(210, 232, 'Tap Moth echo to put a moth a meter ahead', { anchor: 'middle' }));
    // Echoes first, the calls over them, each through every part of its sweep.
    const strokes = (late: number, down: number) => echoSpans(b).map(([s, e]) => {
      const from = (s / 1000 - DELAY + late) * 1000;
      const cs = b.calls.filter((c) => c.at * 1000 >= s - DELAY * 1000 - 0.01 && c.at * 1000 < e - DELAY * 1000);
      return [[from, cs[0].from], ...cs.map((c) => [(c.at + c.dur + late) * 1000, c.to])].filter(([ms]) => ms <= 200.1).map(([ms, hz]) => [ax.X(ms), ax.Y(hz / 1000) + down] as const);
    });
    if (echo) parts.push(...strokes(DELAY, b.kind === 'CF' ? 7 : 0).map((q) => chirp(q, COL.echo, 2.2)));
    parts.push(...strokes(0, 0).map((q) => chirp(q, COL.call, 3.4)));
    const first = b.calls[0];
    parts.push(LOOK.ink(ax.X(first.at * 1000) + (b.kind === 'CF' ? 14 : echo ? 26 : 14), ax.Y(first.from / 1000) + (b.kind === 'CF' ? -18 : 6), 'call', { color: DEEP.call }));
    if (echo) parts.push(LOOK.ink(ax.X(first.at * 1000) + (b.kind === 'CF' ? 22 : 30), ax.Y(first.to / 1000) + (b.kind === 'CF' ? 25 : 2), 'echo', { color: DEEP.echo }));
    redraw(g, ...parts);

    const callMs = b.length * 1000;
    const shape = b.kind === 'FM'
      ? `Each call sweeps from ${first.from / 1000} down to ${b.calls[0].to / 1000} kHz in ${callMs}\u00a0ms, then the bat is silent.`
      : `Each call holds 83 kHz for most of ${callMs} ms, with little silence between.`;
    const met = `The moth’s wings face the bat eight times here, and the echoes catch ${['none', 'one', 'two', 'three', 'four', 'five'][hits.length]}.`;
    if (echo) seen[b.kind] = true;
    const next = !echo ? '' : !seen.CF ? ' Now try the horseshoe bat.' : !seen.FM ? ' Now try a bat that sweeps.' : b.kind === 'CF' ? ' Evenly spaced, they give the wingbeat.' : ' Too few to show a wingbeat.';
    f.readout.textContent = echo ? `${shape} ${met}${next}` : shape;
    if (seen.FM && seen.CF) t.done();
  };
  const bats = pills('Bat', { options: ['Big brown', 'Yuma', 'Horseshoe'], value: 0, color: COL.call, onInput: (i) => { which = i; paint(); } });
  const tg = toggles(['Moth echo'], [false], (on) => { echo = on[0]; paint(); });
  const play = playButton('Play slowed ten times', () => CALLS[which].calls);
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(...tg.buttons, play);
  f.controls.append(bats.node, row);
  paint();
  return f.node;
});

export const FIGS: Record<string, FigureFactory> = {
  'ultra-waves': wavesFigure,
  'ultra-tradeoff': tradeoffFigure,
  'ultra-calls': callsFigure,
};

