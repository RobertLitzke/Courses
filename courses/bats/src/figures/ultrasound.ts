// Lesson 3, Why so high? Waves passing a small insect or bouncing off it as
// the pitch changes; the trade-off between finding small prey and reaching
// far, as the air soaks up high sound (guess first); and the two shapes of
// call, sweeps and steady tones, on a sonogram with slowed sound.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stir } from '../../../../models/diagram-art/src/stage';
import { span } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, named, pick, slider, type FigureFactory } from './kit';
import { LOOK, NIGHT } from './look';
import { callsFigure } from './calls';
import { arc, chart, glowDot, redrawInPlace } from './parts';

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

/** A midge from the side, 3 mm long at `px` units a millimeter. */
const midge = (x: number, y: number, px: number) => svg('g', { transform: `translate(${x} ${y}) scale(${px / 4})` },
  svg('path', { d: 'M-1,-2 Q-10,-13 -13,-9 Q-12,-4 -1,-1 Z M1,-2 Q-3,-15 -8,-15 Q-7,-7 0,-1 Z', fill: '#ffe9bd', opacity: 0.75 }),
  svg('path', { d: 'M-2,1 L-6,8 M0,1 L0,9 M2,1 L6,8 M4,-1 L9,-5 M4,-1 L10,-2', stroke: NIGHT.moth, 'stroke-width': 0.9, fill: 'none' }),
  svg('ellipse', { cx: 0, cy: 0, rx: 6, ry: 2, fill: NIGHT.moth }), svg('circle', { cx: 5, cy: -0.6, r: 2.1, fill: '#fff0cc' }));
/** A moth end on, wings 4 cm from tip to tip across the call's path. */
const wideMoth = (x: number, y: number, px: number) => svg('g', { transform: `translate(${x} ${y}) scale(${px / 4})` },
  ...[1, -1].map((s) => svg('g', { transform: `scale(1 ${s})` },
    svg('path', { d: 'M-3,4 Q-24,30 -17,72 Q-10,83 -3,76 Q9,58 8,30 Q7,10 3,4 Z', fill: NIGHT.moth }),
    svg('path', { d: 'M4,6 Q22,18 21,38 Q15,46 8,36 Z', fill: '#c98a3a' }),
    svg('path', { d: 'M-1,8 Q-12,38 -9,72 M1,8 Q3,40 -4,70', fill: 'none', stroke: '#8a5a22', 'stroke-width': 1.2, opacity: 0.7 }),
    svg('circle', { cx: -6, cy: 46, r: 4, fill: '#8a5a22', opacity: 0.7 }))),
  svg('ellipse', { cx: 2, cy: 0, rx: 14, ry: 6, fill: '#fff0cc' }));

// What the reader should be able to work out: a small insect takes a high
// pitch to find. Waves longer than the insect wash past it; waves about its
// own size bounce.
export const wavesFigure = figure(['bounce'], (ctx, t) => {
  const H = 236;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let khz = 20;
  let target = MIDGE;
  let phase = 0.35;
  let sawWeak = false;
  let sawStrong = false;
  const px = 4; // drawing units a millimeter
  const [tx, ty, top, foot] = [240, 114, 34, 190];

  const paint = () => {
    const lam = wavelength(khz) * px;
    const share = echoShare(khz, target);
    const parts: SVGElement[] = [];
    // Crests of the call, moving right; they carry on past the insect.
    let past = '';
    let ahead = '';
    for (let x = (phase % 1) * lam - lam; x < W + 4; x += lam) if (x > 0) { if (x > tx) past += `M${x.toFixed(2)},${top}V${foot}`; else ahead += `M${x.toFixed(2)},${top}V${foot}`; }
    const crest = (d: string, a: number) => [svg('path', { d, stroke: NIGHT.call, 'stroke-width': Math.min(9, lam * 0.4), opacity: 0.2 * a }), svg('path', { d, stroke: NIGHT.call, 'stroke-width': 1.7, opacity: a })];
    if (ahead) parts.push(...crest(ahead, 0.95));
    if (past) parts.push(...crest(past, 0.5));
    // The echo: rings spreading back from the insect, as strong as its share.
    for (let k = 1; k * lam < 250; k++) {
      const r = (k - 1 + (phase % 1)) * lam;
      const a = Math.min(1, 0.12 + share) * Math.max(0, 1 - r / 235);
      if (r <= 4 || share < 0.004 || a < 0.03) continue;
      const half = Math.min(0.85, Math.asin(Math.min(1, 74 / r)));
      parts.push(svg('path', { d: arc(tx, ty, r, Math.PI, half), fill: 'none', stroke: NIGHT.echo, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: a.toFixed(2) }));
    }
    parts.push(
      glowDot(tx, ty, 5, NIGHT.echo, 0.75 * share),
      target === MIDGE ? midge(tx, ty, px) : wideMoth(tx, ty, px),
      span(14, 205, 14 + lam, 205, LOOK.color.cream),
      LOOK.cream(14, 226, `one wavelength, ${wavelength(khz).toFixed(1)} mm`),
      target === MIDGE ? span(tx - 6, 205, tx + 6, 205, NIGHT.moth) : svg('g'),
      LOOK.pale(388, 226, target === MIDGE ? 'midge 3 mm long' : 'moth, wings 4 cm across', { anchor: 'end' }),
      LOOK.cream(14, 23, 'call →', { color: NIGHT.call }),
      LOOK.cream(388, 23, `← echo, ${share >= 0.995 ? 'full strength' : `${share < 0.01 ? (share * 100).toFixed(1) : Math.round(share * 100)}% of full strength`}`, { color: NIGHT.echo, anchor: 'end' }),
    );
    redrawInPlace(g, ...parts);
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

  // A crest crosses the drawing in under three seconds, whatever its wavelength.
  const sound = stir(f.node, ctx, (dt) => {
    phase += (dt * 150) / (wavelength(khz) * px);
    paint();
  }, 4);
  const fs = slider('Pitch of the call', 10, 120, 1, khz, (v) => `${v} kHz`, (v) => { khz = v; update(); sound.wake(); }, 'call');
  const which = named(pick(['Midge', 'Moth'], 0, (i) => { target = i === 0 ? MIDGE : MOTH; update(); sound.wake(); }), 'Insect:');
  f.controls.append(fs.node, which.node);
  update();
  return f.node;
});

// ---- The trade-off: small prey against long range (guess first) ------------------------------------

// What the reader should be able to work out: pitch is a trade. Low calls miss
// small prey, high calls are soaked up by the air, so each insect at its
// distance has only a band of pitches that finds it.
export const tradeoffFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 282, 3);
  const g = svg('g');
  f.svg.append(g);
  // It starts where neither insect is heard, so both have to be found.
  let khz = 100;
  let midgeAt: number | null = null;
  let mothAt: number | null = null;
  const ax = chart({
    x: 40, y: 32, w: 346, h: 172,
    across: { from: 10, to: 120, marks: [20, 40, 60, 80, 100, 120], name: 'pitch of the call, kHz' },
    up: { from: 0.5, to: 40, marks: [0.5, 1, 2, 5, 10, 20, 40], name: 'farthest it is heard, m', log: true },
  });
  const freqs = Array.from({ length: 111 }, (_, i) => 10 + i);
  const curve = (tg: Target) => freqs.map((q) => [q, Math.max(0.5, reach(q, tg))] as [number, number]);
  const amber = LOOK.deep(COL.moth);
  const good = LOOK.deep(COL.good);

  const paint = () => {
    /** An insect at its distance, on the line of the pitch in use: filled where the bat hears it. */
    const goal = (tg: Target, d: number, name: string) => {
      const on = open() && heard(khz, tg, d);
      // Its name stands clear of the pitch in use and of both curves.
      const [end, below] = [khz < 46, khz >= 46 && tg === MOTH];
      return [
        svg('path', { d: `M40,${ax.Y(d)} H386`, stroke: amber, 'stroke-width': 1.3, 'stroke-dasharray': '2 5', opacity: 0.9 }),
        svg('circle', { cx: ax.X(khz), cy: ax.Y(d), r: 6.5, fill: on ? COL.good : LOOK.paper[0], stroke: on ? '#ffffff' : LOOK.color.ink, 'stroke-width': 1.6 }),
        LOOK.ink(end ? 382 : 46, ax.Y(d) + (below ? 16 : -7), `${name} at ${d} m`, { anchor: end ? 'end' : 'start', edge: LOOK.paper[0] }),
      ];
    };
    redraw(g,
      ...ax.ground,
      ...(open() ? [
        ax.curve(curve(MOTH), COL.moth, 2.8),
        ax.curve(curve(MIDGE), COL.moth, 2.6, '6 5'),
        LOOK.ink(ax.X(khz < 46 ? 62 : 17), ax.Y(reach(khz < 46 ? 62 : 17, MOTH)) - 9, 'moth', { color: amber, edge: LOOK.paper[0] }),
        LOOK.ink(ax.X(khz < 46 ? 62 : 29), ax.Y(reach(khz < 46 ? 62 : 29, MIDGE)) + 17, 'midge', { color: amber }),
      ] : [LOOK.soft(118, ax.Y(4.2), 'curves drawn once you guess')]),
      svg('path', { d: `M${ax.X(khz)},${ax.Y(40)} V${ax.Y(0.5)}`, stroke: COL.call, 'stroke-width': 2.4 }),
      ...goal(MIDGE, 2, 'midge'),
      ...goal(MOTH, 10, 'moth'),
      LOOK.ink(12, 270, midgeAt === null ? '○ midge at 2 m' : `✓ midge at 2 m: ${midgeAt} kHz`, { color: midgeAt === null ? LOOK.color.soft : good }),
      LOOK.ink(212, 270, mothAt === null ? '○ moth at 10 m' : `✓ moth at 10 m: ${mothAt} kHz`, { color: mothAt === null ? LOOK.color.soft : good }),
    );
    if (!open()) return;
    const m = echoLevel(khz, MIDGE, 2);
    const o = echoLevel(khz, MOTH, 10);
    const say = (lv: number) => (lv >= THRESHOLD ? `heard (${Math.round(lv)} dB)` : `too faint (${Math.round(lv)} dB)`);
    f.readout.textContent = `${khz} kHz: waves ${wavelength(khz).toFixed(1)} mm long; the air takes ${absorption(khz).toFixed(1)} dB a meter. Midge at 2 m ${say(m)}; moth at 10 m ${say(o)}. The bat needs ${THRESHOLD} dB.`;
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

export { CALLS, dutyCycle, flashesCaught, glints } from './calls';

export const FIGS: Record<string, FigureFactory> = {
  'ultra-waves': wavesFigure,
  'ultra-tradeoff': tradeoffFigure,
  'ultra-calls': callsFigure,
};

