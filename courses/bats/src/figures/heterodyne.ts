// Lesson L1, Hearing the unhearable: how a heterodyne bat detector mixes a
// call down into hearing. A live detector (tune the dial; a Myotis call
// sweeps past; the beat comes out of the speaker), a guess first on what a
// call held on one note sounds like, and the detector as a
// block diagram (a still).

import { svg } from 'didactics/dom';
import { arrow, redraw, type P } from 'didactics/draw';
import { stir } from '../../../../models/diagram-art/src/stage';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { COL, figure, type FigureFactory, guessFirst, named, pick, slider } from './kit';
import { chirp, DEEP, LOOK } from './look';
import { para, redrawInPlace } from './parts';
import { playButton, type Call } from './sound';

const W = 400;

/**
 * A frequency-modulated call: it sweeps from `start` down to `end` (kHz)
 * in `dur` milliseconds. `bend` sets its shape: 1 is a straight line on the
 * sonogram, larger values a steep start and a long, nearly flat tail near
 * `end`, the call's characteristic frequency.
 */
export interface Sweep {
  start: number;
  end: number;
  dur: number;
  bend: number;
}

/** The frequency (kHz) a sweep has reached a fraction `u` (0 to 1) of the way through. */
export const freqAt = (s: Sweep, u: number): number => s.end + (s.start - s.end) * Math.pow(1 - Math.max(0, Math.min(1, u)), s.bend);

/** How far through the sweep (0 to 1) it passes frequency `f`. */
export function timeAt(s: Sweep, f: number): number {
  if (f >= s.start) return 0;
  if (f <= s.end) return 1;
  return 1 - Math.pow((f - s.end) / (s.start - s.end), 1 / s.bend);
}

/** How far either side of the dial a detector lets through, in kHz: its low-pass filter. */
export const BAND = 5;

/** What the speaker plays when a call at `f` meets a dial at `lo`: the difference, in kHz. */
export const beat = (f: number, lo: number): number => Math.abs(f - lo);

/** The two tones a mixer makes from a call at `f` and the dial at `lo`, in kHz. */
export const products = (f: number, lo: number) => ({ difference: beat(f, lo), sum: f + lo });

/** The share of a call (0 to 1) that falls inside the detector's window with the dial at `lo`. */
export function dwell(s: Sweep, lo: number, band = BAND): number {
  const hi = Math.min(s.start, lo + band);
  const low = Math.max(s.end, lo - band);
  if (hi <= low) return 0;
  return timeAt(s, low) - timeAt(s, hi);
}

/**
 * What a heterodyne detector plays for one call starting at `at` seconds:
 * the parts of the sweep inside the window, each as the falling or rising
 * difference tone, in real time (hertz, seconds), for sound.ts with no
 * slowing. A sweep falls through the dial, so the tone drops toward zero
 * and climbs again.
 */
export function heterodyned(s: Sweep, lo: number, at = 0, band = BAND): Call[] {
  const hi = Math.min(s.start, lo + band);
  const low = Math.max(s.end, lo - band);
  if (hi <= low) return [];
  const out: Call[] = [];
  const piece = (fa: number, fb: number) => {
    const ua = timeAt(s, fa);
    const ub = timeAt(s, fb);
    const dur = ((ub - ua) * s.dur) / 1000;
    if (dur <= 0) return;
    out.push({ at: at + (ua * s.dur) / 1000, dur, from: Math.max(0.1, beat(fa, lo)) * 1000, to: Math.max(0.1, beat(fb, lo)) * 1000 });
  };
  if (hi > lo) piece(hi, Math.max(lo, low));
  if (low < lo) piece(Math.min(lo, hi), low);
  return out;
}

/** The two bats the live detector can hear. Parameters are typical search calls, rounded. */
export const DETECTOR_BATS: readonly { name: string; sweep: Sweep; every: number }[] = [
  { name: 'Myotis, 45 kHz', sweep: { start: 90, end: 45, dur: 5, bend: 3 }, every: 0.1 },
  { name: 'Big brown bat', sweep: { start: 55, end: 27, dur: 9, bend: 3 }, every: 0.15 },
];

// ---- The detector, live ---------------------------------------------------------------------------

const AX = { x0: 18, x1: 384, f0: 10, f1: 110 };
const X = (f: number) => AX.x0 + ((f - AX.f0) / (AX.f1 - AX.f0)) * (AX.x1 - AX.x0);

/** The mixer's output on its own scale, from 0 kHz. */
const X2 = (f: number) => AX.x0 + (Math.max(0, f) / 100) * (AX.x1 - AX.x0);

const freqAxis = (y: number, ticks: readonly number[], at: (f: number) => number = X): SVGElement[] => [
  svg('path', { d: `M${AX.x0},${y} H${AX.x1}${ticks.map((v) => `M${at(v)},${y} v5`).join('')}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
  ...ticks.map((v) => LOOK.soft(at(v), y + 19, `${v}`, { anchor: 'middle' })),
];

/** A short trace of the speaker's output, a sine at `khz` across 2 ms, `amp` 0 to 1. */
function scope(x0: number, x1: number, y: number, khz: number, amp: number, color: string): SVGElement {
  const pts: P[] = [];
  const n = 200;
  for (let i = 0; i <= n; i++) {
    const tms = (i / n) * 2;
    pts.push([x0 + ((x1 - x0) * i) / n, y - amp * 14 * Math.sin(2 * Math.PI * khz * tms)]);
  }
  return svg('path', { d: pathOf(pts), fill: 'none', stroke: color, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
}

// What the reader should be able to work out: a detector plays the difference
// between the call and its dial, and only a small difference gets through. So
// the place to tune is where the call spends longest, near its end.
export const detectorFigure = figure(['myotis'], (ctx, t) => {
  const f = LOOK.frame(W, 306, 4);
  const base = svg('g');
  const live = svg('g');
  f.svg.append(base, live);
  let bat = 0;
  let lo = 30;
  let clock = 0.5;
  const good = LOOK.deep(COL.good);
  const sweepOf = () => DETECTOR_BATS[bat].sweep;
  const [ROW1, ROW2, WAVE] = [92, 196, 272];

  const paintBase = () => {
    const s = sweepOf();
    // The call's path along the scale, thicker where it lingers.
    const linger = Array.from({ length: 41 }, (_, i) => X(freqAt(s, i / 40)));
    redraw(base,
      LOOK.ink(12, 22, 'Into the microphone: the call, kHz'),
      svg('rect', { x: X(lo - BAND), y: 44, width: X(lo + BAND) - X(lo - BAND), height: ROW1 - 44, fill: COL.good, opacity: 0.24 }),
      svg('path', { d: `M${X(s.end)},70 H${X(s.start)}`, stroke: COL.call, 'stroke-width': 7, opacity: 0.22, 'stroke-linecap': 'round' }),
      ...linger.map((x) => svg('path', { d: `M${x.toFixed(1)},64 v12`, stroke: COL.call, 'stroke-width': 1.2, opacity: 0.55 })),
      svg('path', { d: `M${X(lo)},44 V${ROW1}`, stroke: LOOK.color.ink, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }),
      LOOK.ink(X(lo), 39, `dial ${lo}`, { anchor: lo > 98 ? 'end' : lo < 20 ? 'start' : 'middle' }),
      ...freqAxis(ROW1, [20, 40, 60, 80, 100]),
      LOOK.ink(12, 134, 'Out of the mixer, kHz'),
      LOOK.soft(388, 134, 'the filter lets through 0 to 5', { anchor: 'end', color: good }),
      svg('rect', { x: X2(0), y: 160, width: X2(BAND) - X2(0), height: ROW2 - 160, fill: COL.good, opacity: 0.32 }),
      ...freqAxis(ROW2, [0, 20, 40, 60, 80, 100], X2),
      LOOK.ink(12, 240, 'To the speaker'),
      LOOK.soft(388, 240, '2 ms of sound', { anchor: 'end' }),
      svg('path', { d: `M${AX.x0},${WAVE} H${AX.x1}`, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.35 }),
    );
  };

  const paintLive = () => {
    const s = sweepOf();
    // One call drawn slowed right down: 2.2 s of sweep, then 0.5 s quiet.
    const ph = clock % 2.7;
    const calling = ph < 2.2;
    const fNow = calling ? freqAt(s, ph / 2.2) : NaN;
    const inside = calling && Math.abs(fNow - lo) <= BAND;
    const quiet = (text: string) => LOOK.soft(W / 2, WAVE - 9, text, { anchor: 'middle', edge: LOOK.paper[1] });
    const parts: SVGElement[] = [];
    if (calling) {
      const { difference, sum } = products(fNow, lo);
      const color = inside ? good : LOOK.color.soft;
      const bar = (x: number, c: string, w: number) => svg('path', { d: `M${x},162 V${ROW2 - 1}`, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
      const word = `difference ${difference.toFixed(0)}`;
      parts.push(
        svg('circle', { cx: X(fNow), cy: 70, r: 9, fill: COL.call, stroke: inside ? LOOK.color.ink : '#ffffff', 'stroke-width': 2 }),
        bar(X2(difference), color, 5),
        LOOK.ink(Math.max(AX.x0 - 4 + word.length * 3.4, X2(difference)), 154, word, { anchor: 'middle', color }),
      );
      if (sum <= 100) parts.push(bar(X2(sum), LOOK.color.soft, 3.4), LOOK.soft(Math.min(X2(sum), 366), 154, `sum ${sum.toFixed(0)}`, { anchor: 'middle' }));
      else parts.push(arrow(AX.x1 - 34, 178, AX.x1, 178, LOOK.color.soft, 2), LOOK.soft(388, 154, `sum ${sum.toFixed(0)}`, { anchor: 'end' }));
      parts.push(inside ? scope(AX.x0, AX.x1, WAVE, difference, 1, good) : quiet('silence: too high for the filter'));
    } else parts.push(quiet('silence between calls'));
    redrawInPlace(live, ...parts);
  };

  const say = () => {
    const s = sweepOf();
    const d = dwell(s, lo);
    if (d === 0) {
      f.readout.textContent = `Dial at ${lo} kHz. The call runs from ${s.start} down to ${s.end} kHz and never comes within ${BAND} kHz of the dial, so the speaker stays silent. Drag the dial into the call's range.`;
    } else {
      const ms = d * s.dur;
      const sound = d >= 0.45 ? 'a full, wet "tock"' : d >= 0.2 ? 'a short "chip"' : 'a dry tick';
      f.readout.textContent = `Dial at ${lo} kHz. ${ms.toFixed(1)} ms of the ${s.dur} ms call falls inside the window: ${sound} on each call.${d >= 0.45 ? ' The call lingers near its end frequency, so this is where it sounds loudest.' : ' Keep tuning: find where the call lingers longest in the green window.'}`;
    }
    if (bat === 0 && d >= 0.45) t.done();
  };

  const run = stir(f.node, ctx, (dt) => { clock += dt; paintLive(); }, 9);
  const tune = () => { paintBase(); paintLive(); say(); run.wake(); };
  const species = named(pick(DETECTOR_BATS.map((b) => b.name), 0, (i) => { bat = i; tune(); }), 'Bat:');
  const dial = slider('Dial', 15, 100, 1, lo, (v) => `${v} kHz`, (v) => { lo = v; tune(); }, 'ink');
  const listen = playButton('Listen, real time', () => {
    const b = DETECTOR_BATS[bat];
    return Array.from({ length: 10 }, (_, k) => heterodyned(b.sweep, lo, k * b.every)).flat();
  }, 1);
  f.controls.append(species.node, dial.node, listen);
  paintBase();
  paintLive();
  say();
  return f.node;
});

// ---- A steady call, guessed first -----------------------------------------------------------------

/** A greater horseshoe bat's call, rounded: a short rise, a long steady tone, a short fall. */
export const HORSESHOE = { cf: 83, dur: 50, tailTo: 68, tail: 3 } as const;

/** What a detector set to `lo` plays for a steady call at `cf`: a tone of the difference, or nothing outside the window. */
export const cfTone = (cf: number, lo: number, band = BAND): number | null => (beat(cf, lo) <= band ? beat(cf, lo) : null);

// What the reader should be able to judge: the speaker plays the gap between
// the call and the dial. A call that holds one note keeps one gap, so it comes
// out as one even whistle, and closing the gap lowers it to nothing. The gap is
// drawn before the guess, the same width all along the call.
export const steadyFigure = figure(['zero'], (_ctx, t) => {
  const f = LOOK.frame(W, 282, 4);
  const g = svg('g');
  f.svg.append(g);
  let lo = 80;
  const [T0, T1, top, h] = [40, 372, 40, 126];
  const [LOW, HIGH] = [73, 93]; // the slice of pitches shown, kHz
  const tx = (ms: number) => T0 + (ms / 60) * (T1 - T0);
  const fy = (k: number) => top + h - ((k - LOW) / (HIGH - LOW)) * h;
  const good = LOOK.deep(COL.good);
  const rule = (d: string, a: number, w = 0.8) => svg('path', { d, stroke: LOOK.color.ink, 'stroke-width': w, opacity: a });
  const paint = () => {
    const tone = cfTone(HORSESHOE.cf, lo);
    const call: P[] = [[tx(2), fy(78)], [tx(4), fy(HORSESHOE.cf)], [tx(4 + HORSESHOE.dur), fy(HORSESHOE.cf)], [tx(4 + HORSESHOE.dur + HORSESHOE.tail * ((HORSESHOE.cf - LOW) / (HORSESHOE.cf - HORSESHOE.tailTo))), fy(LOW)]];
    const [hi, low] = [fy(Math.min(HIGH, lo + BAND)), fy(Math.max(LOW, lo - BAND))];
    const WAVE = 238;
    const under = Math.abs(lo - HORSESHOE.cf) < 4 ? lo < HORSESHOE.cf : lo < 88;
    const say = (text: string, color = LOOK.color.soft) => LOOK.ink(206, WAVE - 9, text, { anchor: 'middle', color });
    redraw(g,
      LOOK.ink(12, 26, 'The call on a sonogram, kHz'),
      svg('rect', { x: T0, y: top, width: T1 - T0, height: h, fill: '#ffffff', opacity: 0.4 }),
      svg('rect', { x: T0, y: hi, width: T1 - T0, height: low - hi, fill: COL.good, opacity: 0.24 }),
      rule(`M${T0},${top + h} H${T1}`, 0.8, 1.3),
      ...[75, 80, 85, 90].flatMap((k) => [rule(`M${T0},${fy(k)} H${T1}`, 0.16), LOOK.soft(T0 - 6, fy(k) + 4, `${k}`, { anchor: 'end' })]),
      ...[0, 20, 40, 60].flatMap((ms) => [rule(`M${tx(ms)},${top + h} v5`, 0.8, 1.2), LOOK.soft(tx(ms), top + h + 19, ms === 60 ? '60 ms' : `${ms}`, { anchor: 'middle' })]),
      svg('path', { d: `M${T0},${fy(lo)} H${T1}`, stroke: LOOK.color.ink, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }),
      chirp(call, COL.call, 4),
      // The gap between the two, measured four times along the call.
      ...(Math.abs(HORSESHOE.cf - lo) >= 1.5 ? [14, 25, 36, 47].map((ms) => {
        const [x, y1, y2, way] = [tx(ms), fy(HORSESHOE.cf), fy(lo), lo < HORSESHOE.cf ? 1 : -1];
        return svg('path', { d: `M${x},${y1 + 5 * way} V${y2 - 1.5 * way} m-4,${-4 * way} l4,${4 * way} l4,${-4 * way}`, fill: 'none', stroke: good, 'stroke-width': 2.2 });
      }) : []),
      LOOK.ink(tx(55), fy(HORSESHOE.cf) - 6, 'call', { color: DEEP.call, edge: LOOK.paper[0] }),
      LOOK.ink(T0 + 34, fy(lo) + (under ? 16 : -6), `dial ${lo}`, { edge: LOOK.paper[0] }),
      LOOK.ink(12, 208, 'Out of the speaker'), LOOK.soft(388, 208, '2 ms of it', { anchor: 'end' }),
      svg('path', { d: `M${T0},${WAVE} H${T1}`, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.3 }),
      ...(!open() ? [say('? it plays the gap between call and dial')]
        : tone === null ? [say('silence: the call is outside the window')]
          : tone < 0.25 ? [say('almost nothing: zero beat', good)]
            : [scope(T0, T1, WAVE, tone, 1, good), LOOK.ink(T1, 272, `a steady whistle at ${tone.toFixed(1)} kHz`, { anchor: 'end', color: good })]),
    );
    if (!open()) return;
    f.readout.textContent = tone === null
      ? `With the dial at ${lo} kHz, the steady part of the call is more than ${BAND} kHz away. Only the brief falling tail might flick through the window.`
      : tone < 0.25
        ? 'Dial and call agree: the difference is close to zero, the whistle sinks to a flutter and stops. This "zero beat" is how a listener reads a constant-frequency call to a fraction of a kilohertz.'
        : `The gap is ${tone.toFixed(1)} kHz, a note you can hear: an even whistle for the ${HORSESHOE.dur} ms of the call, with a quick chirp at the end as the tail falls through the window. Turn the dial toward the call and the whistle drops.`;
    if (tone !== null && tone < 0.25) t.done();
  };
  const dial = slider('Dial', 74, 92, 0.5, lo, (v) => `${v} kHz`, (v) => { lo = v; paint(); }, 'ink');
  const listen = playButton('Listen, real time', () => {
    const tone = cfTone(HORSESHOE.cf, lo);
    const tail: Sweep = { start: HORSESHOE.cf, end: HORSESHOE.tailTo, dur: HORSESHOE.tail, bend: 1 };
    return Array.from({ length: 8 }, (_, k): Call[] => {
      const at = k * 0.1;
      const steady: Call[] = tone === null ? [] : [{ at, dur: HORSESHOE.dur / 1000, from: Math.max(20, tone * 1000), to: Math.max(20, tone * 1000), gain: tone < 0.25 ? 0 : 1 }];
      return [...steady, ...heterodyned(tail, lo, at + HORSESHOE.dur / 1000)];
    }).flat();
  }, 1);
  listen.disabled = true;
  f.controls.append(dial.node, listen);
  const open = guessFirst(t, f, {
    ask: `The bat holds one note, and the dial is set a little below it. The speaker plays the gap between the two (green arrows). What do you hear on each call?`,
    version: 2,
    options: ['One even whistle', 'A dry click', 'Silence', 'A whistle that slides down'],
    answer: 0,
    why: [
      'The gap is the same width from one end of the call to the other, so the note it makes stays the same too.',
      'A click comes from a call that sweeps past the dial and is gone. This one stays beside it.',
      'The call itself is far too high to hear, but the gap is small, and a small gap is a low note.',
      'To slide, the gap would have to narrow as the call goes on. It keeps the same width.',
    ],
    sliders: [dial],
    buttons: [listen],
    hidden: [listen],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The detector, block by block (still) ---------------------------------------------------------

/**
 * What the reader should be able to work out: where in the box a call nobody
 * can hear becomes a sound. Each part is a box, and between the boxes runs the
 * signal as it is there, drawn as a wave.
 */
export const blocksStill = () => {
  const s = LOOK.still(W, 316);
  const good = LOOK.deep(COL.good);
  const call = LOOK.deep(COL.call);
  const BW = 118;
  const box = (x: number, y: number, title: string, part: string, color: string): SVGElement[] => [
    svg('rect', { x, y, width: BW, height: 44, rx: 7, fill: '#ffffff', 'fill-opacity': 0.75, stroke: color, 'stroke-width': 1.8 }),
    LOOK.ink(x + BW / 2, y + 19, title, { anchor: 'middle' }),
    LOOK.soft(x + BW / 2, y + 35, part, { anchor: 'middle' }),
  ];
  /** `n` waves `amp` high over `w` units: the signal at a step. */
  const sig = (x: number, y: number, w: number, n: number, amp: number, color: string) =>
    svg('path', { d: pathOf(Array.from({ length: n * 10 + 1 }, (_, i) => [x + (w * i) / (n * 10), y - amp * Math.sin((i / 10) * 2 * Math.PI)] as const)), fill: 'none', stroke: color, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
  const [A, B, C] = [6, 141, 276];
  s.svg.append(
    // Along the top: the call comes in, is made louder, and meets the mixer.
    LOOK.ink(12, 22, '45 kHz call, faint', { color: call }), sig(A + 6, 38, 100, 14, 2, call),
    LOOK.ink(B + 4, 22, 'the same, louder', { color: call }), sig(B + 6, 38, 100, 14, 7, call),
    ...box(A, 54, 'Microphone', 'MEMS or electret', COL.call), arrow(A + BW, 76, B - 3, 76, call, 2.4),
    ...box(B, 54, 'Preamp', 'op-amp, ×100', COL.call), arrow(B + BW, 76, C - 3, 76, call, 2.4),
    ...box(C, 54, 'Mixer', 'NE602 or CD4066', LOOK.color.ink),
    // The local oscillator under the mixer.
    arrow(C + 82, 168, C + 82, 101, LOOK.color.ink, 2.4),
    ...box(C, 168, 'Oscillator', '555 or CD4046', LOOK.color.ink),
    LOOK.ink(C + BW, 230, 'the dial sets it:', { anchor: 'end' }), LOOK.ink(C + BW, 246, '48 kHz', { anchor: 'end' }),
    // Back along the middle: only the low tone gets through the filter.
    arrow(C + 26, 98, B + 72, 165, good, 2.4),
    LOOK.ink(B + 84, 122, '3 kHz and 93 kHz', { anchor: 'end', color: good }), sig(B - 18, 138, 100, 2, 6, good), sig(B - 18, 138, 100, 20, 3.4, good),
    ...box(B, 168, 'Low-pass filter', 'resistor, capacitor', COL.good), arrow(B, 190, A + BW + 3, 190, good, 2.4),
    ...box(A, 168, 'Amplifier', 'LM386', COL.good),
    LOOK.ink(12, 158, '3 kHz only', { color: good }),
    arrow(A + 56, 212, A + 56, 249, good, 2.4),
    sig(A + 70, 231, 100, 2, 7, good),
    ...box(A, 252, 'Speaker', 'or headphones', COL.good),
    ...para(B, 270, 'Out comes a 3 kHz tone that starts and stops with each call.', 38, { step: 16 }),
  );
  return { node: s.node };
};

export const FIGS: Record<string, FigureFactory> = {
  'het-detector': detectorFigure,
  'het-steady': steadyFigure,
  'het-blocks': blocksStill,
};
