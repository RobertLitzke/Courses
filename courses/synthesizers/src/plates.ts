// The field guide's plates (Didactics field-guide.ts): a page of a synth
// player's reference card for each lesson, drawn in code in the course's look
// (figures/look.ts), so a plate costs no image file. Six kinds, each fed by
// the lesson's "plate" options:
//
// `spectra`: one to four rows, each a sound as a wave in its own small dark
//   scope (two cycles) and its harmonics as bars beside it. A row's sound is
//   a `shape` (saw, square, pulse with `width`, triangle, sine, clip with
//   `gain` and `lopsided`, fold with `gain`, morph), FM (`fm`: ratio and
//   index, from the sidebands figure), `noise`, a wavetable `frame` by name,
//   a supersaw (`cluster`: the detune), a Hammond registration (`drawbars`:
//   nine digits) or plain `bars` ([multiple, size]). A `filter` (lp, hp or bp,
//   its `cut` in harmonics, `q`) draws its curve in violet and leaves what it
//   takes away faint; the wave in the scope is what comes through.
// `time`: one to five rows, each a signal against time in a dark scope: a
//   shape (`fn`), points (`pts`), a sum of `tones`, an envelope 2 in a mode
//   (`env`), a pitch line of `notes` with glide, a falling `chirp` (a kick), a
//   `snare`, separate `hits` (a note and its echoes) and a reverb `tail`.
//   `gates` are keys held, drawn along the scope's foot; `spans` measure along
//   time under it; `levels` are dashed lines across it.
// `chain`: the signal chain as printed boxes with arrows, in rows (`rows`) or
//   one column (`vertical`, numbered for a walk along it). A box's `color` is
//   a COL key, `mark` rings it, `n` stacks copies; `loop` feeds a box back to
//   an earlier one; `links` join a box to one in the next row.
// `steps`: a step sequencer or a piano roll: notes by step on a dark grid,
//   with accents (orange), slides (pink), ties and a knob's `lane` (violet).
// `table`: a modulation matrix, sources by destinations, with an amount in
//   each square that has a route and a dot where there is none.
// `chart`: a true chart on the faceplate: axes (`log` for a log axis),
//   series as lines, shaded `bands` and dashed `marks`; with no y axis it is a
//   number line.
//
// Colors are COL's (figures/kit.ts) and LIT's on the dark, meaning what they
// mean in the lessons: teal the wave as heard (and a pitch line), orange
// harmonics, violet the filter (and what moves the cutoff), red clipping,
// pink a second tone, green time and echoes. Something taken away is the
// same color, faint.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { TABLE_FRAMES } from './core/tables';
import { clipCurve } from './figures/clip';
import { velocityOf } from './figures/curve';
import { barLevel, DRAWBARS } from './figures/drawbars';
import { SHAPES } from './figures/harmonics';
import { COL } from './figures/kit';
import { beamLine, LIT, LOOK, scope, TONE } from './figures/look';
import { ink as stroke, rule } from './figures/parts';
import { fmSpectrum } from './figures/sidebands';

/** About 360 wide, so the words read at 11 px and up at phone width. */
const W = 360;
const X0 = 14;
const X1 = W - 14;

type Hue = 'wave' | 'harmonic' | 'filter' | 'second' | 'time' | 'grit';
const HUES: readonly Hue[] = ['wave', 'harmonic', 'filter', 'second', 'time', 'grit'];
const hue = (v: unknown, fallback: Hue): Hue => (HUES.includes(v as Hue) ? (v as Hue) : fallback);

type Opt = Record<string, unknown>;
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const objs = (v: unknown): Opt[] => list(v).filter((x): x is Opt => !!x && typeof x === 'object' && !Array.isArray(x));
const pairs = (v: unknown): number[][] => list(v).filter(Array.isArray).map((p) => (p as unknown[]).map(Number));

const ground = (h: number) => sheet(W, h, ...LOOK.paper, LOOK.grain);
const name = (x: number, y: number, t: string, o: { anchor?: 'start' | 'middle' | 'end'; color?: string } = {}) => LOOK.ink(x, y, t, o);
const note = (x: number, y: number, t: string, o: { anchor?: 'start' | 'middle' | 'end'; color?: string } = {}) => LOOK.soft(x, y, t, o);

/** A small seeded random number source, so a plate draws the same both times. */
function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- spectra

interface Line { at: number; a: number; ph: number }

/** A repeating shape (x from 0 to 1 is one cycle) as its first `n` harmonics, with phases. */
function harmonicsOf(f: (x: number) => number, n: number): Line[] {
  const N = 1024;
  const out: Line[] = [];
  for (let k = 1; k <= n; k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < N; i++) {
      const x = i / N;
      const y = f(x);
      re += y * Math.cos(2 * Math.PI * k * x);
      im += y * Math.sin(2 * Math.PI * k * x);
    }
    out.push({ at: k, a: (2 * Math.hypot(re, im)) / N, ph: Math.atan2(re, im) });
  }
  return out;
}

/** A shape from the harmonics figure's own recipes, as one cycle. */
const fromRecipe = (amp: (n: number) => number) => (x: number) => {
  let y = 0;
  for (let n = 1; n <= 40; n++) y += amp(n) * Math.sin(2 * Math.PI * n * x);
  return y;
};

function fold(v: number): number {
  let y = v;
  for (let i = 0; i < 12 && Math.abs(y) > 1; i++) y = y > 1 ? 2 - y : -2 - y;
  return y;
}

function shapeOf(o: Opt): (x: number) => number {
  const s = str(o.shape, 'sine');
  const sine = (x: number) => Math.sin(2 * Math.PI * x);
  switch (s) {
    case 'saw': return fromRecipe(SHAPES.Saw);
    case 'square': return fromRecipe(SHAPES.Square);
    case 'triangle': return fromRecipe(SHAPES.Triangle);
    case 'pulse': { const w = num(o.width, 0.25); return (x) => (x % 1 < w ? 1 : -1); }
    case 'clip': return (x) => clipCurve(sine(x), num(o.gain, 4), o.lopsided === true);
    case 'fold': return (x) => fold(num(o.gain, 2.5) * sine(x) + num(o.bias, 0));
    case 'morph': { const saw = fromRecipe(SHAPES.Saw); const sq = fromRecipe(SHAPES.Square); return (x) => 0.5 * saw(x) + 0.5 * sq(x); }
    default: return sine;
  }
}

/** A row's sound as lines: where each sits, as a multiple of the note, and how big. */
function linesOf(o: Opt, count: number): { lines: Line[]; labels?: string[] } {
  if (o.fm && typeof o.fm === 'object') {
    const fm = o.fm as Opt;
    return { lines: fmSpectrum(num(fm.ratio, 1), num(fm.index, 1.5)).filter((l) => l.at <= count + 0.4).map((l) => ({ at: l.at, a: l.size, ph: 0 })) };
  }
  if (o.noise) {
    const r = seeded(7);
    const n = 64;
    return { lines: Array.from({ length: n }, (_, i) => ({ at: 0.6 + (i * (count - 0.2)) / n, a: 0.45 + 0.4 * r(), ph: r() * 6.283 })) };
  }
  if (typeof o.frame === 'string') {
    const f = TABLE_FRAMES.find((x) => x.name === o.frame) ?? TABLE_FRAMES[0];
    return { lines: f.amps.slice(0, count).map((a, i) => ({ at: i + 1, a, ph: 0 })) };
  }
  if (typeof o.cluster === 'number') {
    const r = seeded(11);
    const d = o.cluster;
    const out: Line[] = [];
    for (let n = 1; n <= count; n++) for (let k = -3; k <= 3; k++) out.push({ at: n * (1 + (d * k) / 3), a: (k ? 0.75 : 1) / n, ph: r() * 6.283 });
    return { lines: out };
  }
  if (typeof o.drawbars === 'string') {
    const digits = [...o.drawbars.replace(/\D/g, '')].map(Number);
    return {
      lines: DRAWBARS.map((b, i) => ({ at: b.h, a: barLevel(digits[i] ?? 0), ph: 0 })),
      labels: DRAWBARS.map((b) => b.name),
    };
  }
  if (Array.isArray(o.bars)) return { lines: pairs(o.bars).map(([at, a]) => ({ at, a, ph: 0 })) };
  return { lines: harmonicsOf(shapeOf(o), count) };
}

/** How much a filter passes at a multiple `at` of the note. */
function filterGain(f: Opt, at: number): number {
  const cut = num(f.cut, 4);
  const q = num(f.q, 0.707);
  const two = (r: number, qq: number) => 1 / Math.sqrt((1 - r * r) ** 2 + (r / qq) ** 2);
  const type = str(f.type, 'lp');
  if (type === 'hp') { const r = cut / at; return two(r, q) * (num(f.slope, 12) === 24 ? two(r, 0.54) : 1); }
  if (type === 'bp') { const r = at / cut; return (r / q) * two(r, q); }
  const r = at / cut;
  return two(r, q) * (num(f.slope, 24) === 24 ? two(r, 0.54) : 1);
}

const hasLabelsOf = (r: Opt) => typeof r.drawbars === 'string';

const spectra: PlateDrawing = (o) => {
  const rows = objs(o.rows).slice(0, 4);
  const count = Math.max(4, Math.min(24, num(o.count, 12)));
  // Rows with drawbar names under the bars give the bars more room.
  const SW = rows.some(hasLabelsOf) ? 84 : 124;
  const SH = 58;
  const BX0 = X0 + SW + 18;
  const BW = X1 - BX0;
  const T = 44;
  const hasLabels = hasLabelsOf;
  const numbered = o.numbered === true;
  const RH = (r: Opt, last: boolean) => 92 + (hasLabels(r) || numbered || (last && (o.numbers !== false || !!o.axis)) ? 15 : 0);
  const h = rows.reduce((a, r, i) => a + RH(r, i === rows.length - 1), 0) + 10;
  const art = ground(h);
  let y = 6;
  rows.forEach((r, ri) => {
    const last = ri === rows.length - 1;
    const { lines, labels } = linesOf(r, count);
    const even = !!labels;
    const xOf = (l: Line, i: number) => (even ? BX0 + ((i + 0.5) / lines.length) * BW : BX0 + ((l.at - 0.5) / count) * BW);
    const filter = r.filter && typeof r.filter === 'object' ? (r.filter as Opt) : null;
    const g = (at: number) => (filter ? filterGain(filter, at) : 1);
    const top = Math.max(1e-9, ...lines.map((l) => l.a));
    const foot = y + 84;
    art.svg.append(name(X0, y + 14, str(r.name)), note(X1, y + 14, str(r.note), { anchor: 'end' }));
    // The bars, what the filter takes away left faint.
    const thin = r.noise || typeof r.cluster === 'number';
    const bw = thin ? 2.2 : Math.min(12, (BW / (even ? lines.length : count)) * 0.55);
    for (const [i, l] of lines.entries()) {
      const x = xOf(l, i);
      const full = (l.a / top) * T;
      const kept = Math.min(1.4, (l.a / top) * g(l.at)) * T;
      if (filter && full > 0.4) art.svg.append(svg('rect', { x: (x - bw / 2).toFixed(1), y: (foot - full).toFixed(1), width: bw.toFixed(1), height: full.toFixed(1), fill: COL.harmonic, opacity: 0.22 }));
      if (kept > 0.4) art.svg.append(svg('rect', { x: (x - bw / 2).toFixed(1), y: (foot - kept).toFixed(1), width: bw.toFixed(1), height: kept.toFixed(1), fill: COL.harmonic }));
    }
    art.svg.append(rule(BX0 - 4, foot, X1, foot, TONE.ink, 1.2));
    // The harmonics' places, so a line off the series shows as off it.
    if (!even && !r.noise) {
      for (let k = 1; k <= count; k++) {
        const x = BX0 + ((k - 0.5) / count) * BW;
        art.svg.append(rule(x, foot, x, foot + 4, TONE.soft, 1));
      }
    }
    if (filter) {
      const pts: string[] = [];
      for (let i = 0; i <= 120; i++) {
        const at = 0.5 + (i / 120) * count;
        const x = BX0 + ((at - 0.5) / count) * BW;
        pts.push(`${i ? 'L' : 'M'}${x.toFixed(1)},${(foot - Math.min(1.45, g(at)) * T).toFixed(1)}`);
      }
      art.svg.append(stroke(pts.join(''), COL.filter, 1.8));
    }
    const words = (k: number, t: string) => note(BX0 + ((k - 0.5) / count) * BW, foot + 15, t, { anchor: 'middle' });
    if (labels) labels.forEach((t, i) => art.svg.append(note(xOf(lines[i], i), foot + 15, t, { anchor: 'middle' })));
    else if (numbered) for (let k = 1; k <= count; k++) art.svg.append(words(k, String(k)));
    else if (last && o.numbers !== false) {
      art.svg.append(words(1, '1'), words(count, String(count)));
      if (o.axis !== '') art.svg.append(note(BX0 + BW / 2, foot + 15, str(o.axis, 'harmonics'), { anchor: 'middle' }));
    } else if (last && o.axis) art.svg.append(note(BX0 + BW / 2, foot + 15, str(o.axis), { anchor: 'middle' }));
    // The wave that comes through, two cycles of the note.
    const sy = y + 24;
    const wave = (x: number) => lines.reduce((s, l) => s + l.a * g(l.at) * Math.sin(2 * Math.PI * l.at * 2 * x + l.ph), 0);
    let peak = 1e-9;
    for (let i = 0; i <= 400; i++) peak = Math.max(peak, Math.abs(wave(i / 400)));
    const pts: string[] = [];
    for (let i = 0; i <= 480; i++) {
      const x = i / 480;
      pts.push(`${i ? 'L' : 'M'}${(X0 + 4 + x * (SW - 8)).toFixed(1)},${(sy + SH / 2 - (wave(x) / peak) * (SH / 2 - 7)).toFixed(1)}`);
    }
    art.svg.append(scope(X0, sy, SW, SH, [beamLine(pts.join(''), LIT.wave, 1.8)]));
    y += RH(r, last);
  });
  art.svg.setAttribute('aria-label', rows.map((r) => `${str(r.name)}: ${str(r.note)}`).join('; '));
  return art.node;
};

// ---------------------------------------------------------------- time

/** Envelope 2 over the notes: once a note, looping from each note, or running free. */
function envAt(e: Opt, t: number): number {
  const rise = Math.max(0.005, num(e.rise, 0.1));
  const fall = Math.max(0.005, num(e.fall, 0.2));
  const mode = str(e.mode, 'once');
  const ons = pairs(e.notes).map((n) => n[0]);
  const cyc = rise + fall;
  const shape = (u: number) => (u < rise ? u / rise : Math.max(0, 1 - (u - rise) / fall));
  if (mode === 'run') return shape(((t - num(e.phase, 0)) % cyc + cyc) % cyc);
  const from = ons.filter((s) => s <= t).pop();
  if (from == null) return 0;
  const u = t - from;
  if (mode === 'loop') return shape(u % cyc);
  return u < cyc ? shape(u) : 0;
}

/** A pitch line of notes [on, off, pitch], with glide: every jump in retrig, only joined notes in legato. */
function pitchAt(o: Opt, t: number): number {
  const ns = pairs(o.notes);
  const g = Math.max(0.001, num(o.glide, 0.06));
  const legato = str(o.mode) === 'legato';
  let p = ns[0]?.[2] ?? 0;
  for (let i = 0; i < ns.length; i++) {
    const [on, , to] = ns[i];
    if (t < on) break;
    const prev = ns[i - 1];
    const slides = i > 0 && (!legato || prev[1] > on);
    if (!slides) { p = to; continue; }
    const k = Math.min(1, (t - on) / g);
    const from = prev[2];
    p = from + (to - from) * (1 - (1 - k) ** 2);
  }
  return p;
}

const time: PlateDrawing = (o) => {
  const rows = objs(o.rows).slice(0, 5);
  const SW = X1 - X0;
  const spanRows = (r: Opt) => {
    const s = list(r.spans).filter(Array.isArray) as unknown[][];
    if (!s.length) return 0;
    return s.some((x) => x[3] === 1) ? 2 : 1;
  };
  const RH = (r: Opt) => 22 + num(r.h, 60) + (spanRows(r) ? 14 + spanRows(r) * 15 : 8);
  const h = rows.reduce((a, r) => a + RH(r), 0) + 8;
  const art = ground(h);
  let y = 4;
  for (const r of rows) {
    const SH = num(r.h, 60);
    const sy = y + 22;
    const tx = (t: number) => X0 + 8 + t * (SW - 16);
    const mid = r.base === 'mid' || (r.base == null && !!(r.fn || r.tones || r.chirp || r.snare || r.hits || r.tail));
    const vy = (v: number) => (mid ? sy + SH / 2 - v * (SH / 2 - 7) : sy + SH - 12 - v * (SH - 21));
    const color = LIT[hue(r.color, 'time')];
    art.svg.append(name(X0, y + 15, str(r.name)), note(X1, y + 15, str(r.note), { anchor: 'end' }));
    const traces: SVGElement[] = [];
    // The keys held, along the foot of the scope, in two lanes where they overlap.
    pairs(r.gates).forEach(([on, off], i) => traces.push(svg('rect', { x: tx(on).toFixed(1), y: (sy + SH - 5 - (i % 2) * 5).toFixed(1), width: Math.max(1, tx(off) - tx(on)).toFixed(1), height: 3.2, rx: 1.6, fill: TONE.pale, opacity: 0.55 })));
    for (const lv of list(r.levels).filter(Array.isArray) as unknown[][]) {
      const ly = vy(Number(lv[0]));
      traces.push(svg('path', { d: `M${X0},${ly.toFixed(1)}H${X1}`, stroke: TONE.pale, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.55 }));
      // Above the line, or under it where `below` or the top of the scope asks.
      const down = lv[3] === 'below' || ly - 14 < sy;
      if (lv[1]) traces.push(LOOK.pale(lv[2] === 'left' ? X0 + 8 : X1 - 8, down ? ly + 13 : ly - 4, String(lv[1]), { anchor: lv[2] === 'left' ? 'start' : 'end' }));
    }
    for (const t of list(r.marks).map(Number)) traces.push(svg('path', { d: `M${tx(t).toFixed(1)},${sy}v${SH}`, stroke: TONE.pale, 'stroke-width': 0.8, 'stroke-dasharray': '2 3', opacity: 0.45 }));
    const n = 900;
    const path = (f: (t: number) => number | null) => {
      let d = '';
      let pen = false;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const v = f(t);
        if (v == null) { pen = false; continue; }
        d += `${pen ? 'L' : 'M'}${tx(t).toFixed(1)},${vy(v).toFixed(1)}`;
        pen = true;
      }
      return d;
    };
    const rnd = seeded(num(r.seed, 5));
    const am = pairs([r.am])[0];
    const amOf = (t: number) => (am ? 1 - am[1] * (0.5 + 0.5 * Math.cos(2 * Math.PI * am[0] * t)) : 1);
    const amp = num(r.amp, 1);
    if (r.fn) {
      const c = num(r.cycles, 2);
      const kind = str(r.fn);
      const steps = Array.from({ length: Math.ceil(c) + 1 }, () => rnd() * 2 - 1);
      const f = (t: number) => {
        const u = (t * c) % 1;
        const v = kind === 'triangle' ? 1 - 4 * Math.abs(u - 0.5) : kind === 'saw' ? 2 * u - 1 : kind === 'square' ? (u < 0.5 ? 1 : -1) : kind === 'sh' ? steps[Math.floor(t * c)] : kind === 'noise' ? rnd() * 2 - 1 : Math.sin(2 * Math.PI * c * t);
        return v * amp * amOf(t);
      };
      // Square and S&H jump: draw their risers as straight lines, not slopes.
      if (kind === 'square' || kind === 'sh') {
        let d = '';
        const k = kind === 'square' ? c * 2 : c;
        for (let i = 0; i < k; i++) {
          const [a, b] = [i / k, (i + 1) / k];
          const v = f(a + 1e-6);
          d += `${i ? 'L' : 'M'}${tx(a).toFixed(1)},${vy(v).toFixed(1)}L${tx(b).toFixed(1)},${vy(v).toFixed(1)}`;
        }
        traces.push(beamLine(d, color, 2));
      } else traces.push(beamLine(path(f), color, kind === 'noise' ? 1 : 2));
    }
    if (r.tones) {
      const ts = pairs(r.tones);
      const sum = ts.reduce((a, x) => a + Math.abs(x[1]), 0) || 1;
      traces.push(beamLine(path((t) => (ts.reduce((a, [c, k]) => a + k * Math.sin(2 * Math.PI * c * t), 0) / sum) * amp * amOf(t)), color, 1.6));
    }
    if (r.pts) {
      const ps = pairs(r.pts);
      traces.push(beamLine(ps.map(([t, v], i) => `${i ? 'L' : 'M'}${tx(t).toFixed(1)},${vy(v).toFixed(1)}`).join(''), color, 2.2));
    }
    if (r.env && typeof r.env === 'object') traces.push(beamLine(path((t) => envAt(r.env as Opt, t)), color, 2.2));
    if (r.notes) traces.push(beamLine(path((t) => pitchAt(r, t)), color, 2.2));
    if (r.chirp && typeof r.chirp === 'object') {
      const c = r.chirp as Opt;
      const [s, e, fall, decay] = [num(c.start, 30), num(c.end, 4), num(c.fall, 0.05), num(c.decay, 0.5)];
      let ph = 0;
      const vals: number[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        vals.push(Math.sin(ph) * Math.exp(-t / decay));
        ph += (2 * Math.PI * (e + (s - e) * Math.exp(-t / fall))) / n;
      }
      traces.push(beamLine(path((t) => vals[Math.round(t * n)]), color, 1.6));
    }
    if (r.snare) {
      const tone = (t: number) => 0.45 * Math.sin(2 * Math.PI * 22 * t) * Math.exp(-t / 0.14);
      const hiss = Array.from({ length: n + 1 }, () => rnd() * 2 - 1);
      traces.push(beamLine(path((t) => tone(t) + 0.55 * hiss[Math.round(t * n)] * Math.exp(-t / 0.09)), color, 1.1));
    }
    // A note and its echoes: short plucks, the echoes in green, quieter and duller.
    for (const hit of objs(r.hits)) {
      const [t0, a] = [num(hit.t, 0), num(hit.a, 1)];
      const freq = 150 * (1 - 0.55 * num(hit.dull, 0));
      const len = num(hit.len, 0.07);
      const d = path((t) => (t < t0 || t > t0 + len ? null : a * Math.exp(-(t - t0) / (len / 3.5)) * Math.sin(2 * Math.PI * freq * (t - t0))));
      traces.push(beamLine(d, hit.echo ? LIT.time : LIT[hue(hit.color, 'wave')], 1.3));
    }
    if (Array.isArray(r.tail)) {
      const [t0, t1, a] = r.tail.map(Number);
      const hiss = Array.from({ length: n + 1 }, () => rnd() * 2 - 1);
      traces.push(beamLine(path((t) => (t < t0 || t > t1 ? null : a * hiss[Math.round(t * n)] * Math.exp(-(t - t0) / ((t1 - t0) / 4)))), LIT.time, 0.9));
    }
    art.svg.append(scope(X0, sy, SW, SH, traces));
    // Measures along time, under the scope.
    const sp = sy + SH + 10;
    for (const s of list(r.spans).filter(Array.isArray) as unknown[][]) {
      const [a, b, label, lane] = [Number(s[0]), Number(s[1]), String(s[2] ?? ''), Number(s[3] ?? 0)];
      const ly = sp + lane * 15;
      const [xa, xb] = [tx(a), tx(b)];
      art.svg.append(svg('path', { d: `M${xa.toFixed(1)},${ly - 4}v8M${xa.toFixed(1)},${ly}H${xb.toFixed(1)}M${xb.toFixed(1)},${ly - 4}v8`, stroke: TONE.ink, 'stroke-width': 1.2, fill: 'none' }));
      const anchor = s[4] === 'start' ? 'start' : s[4] === 'end' ? 'end' : 'middle';
      const lx = anchor === 'start' ? xa : anchor === 'end' ? xb : (xa + xb) / 2;
      art.svg.append(note(lx, ly + 13, label, { anchor }));
    }
    y += RH(r);
  }
  art.svg.setAttribute('aria-label', rows.map((r) => `${str(r.name)}: ${str(r.note)}`).join('; '));
  return art.node;
};

// ---------------------------------------------------------------- chain

const BOX_FILL = '#f6f7f9';

function box(x: number, y: number, w: number, h: number, b: Opt): SVGElement[] {
  const out: SVGElement[] = [];
  const copies = Math.max(1, Math.min(4, num(b.n, 1)));
  for (let i = copies - 1; i > 0; i--) out.push(svg('rect', { x: x + i * 4, y: y + i * 4, width: w, height: h, rx: 5, fill: BOX_FILL, stroke: TONE.soft, 'stroke-width': 1 }));
  const off = b.off === true;
  out.push(svg('rect', { x, y, width: w, height: h, rx: 5, fill: BOX_FILL, stroke: b.mark ? COL.grit : TONE.soft, 'stroke-width': b.mark ? 2.4 : 1.2, ...(off ? { 'stroke-dasharray': '4 3', opacity: 0.55 } : {}) }));
  if (b.color) out.push(svg('rect', { x: x + 1, y: y + 1, width: w - 2, height: 4, rx: 2, fill: COL[hue(b.color, 'wave')], opacity: off ? 0.4 : 1 }));
  const sub = str(b.note);
  const color = b.mark ? LOOK.deep(COL.grit) : undefined;
  out.push(name(x + w / 2, y + (sub ? h / 2 : h / 2 + 5), str(b.name), { anchor: 'middle', ...(color ? { color } : {}) }));
  if (sub) out.push(note(x + w / 2, y + h / 2 + 14, sub, { anchor: 'middle' }));
  return out;
}

function arrow(x1: number, y1: number, x2: number, y2: number, color: string = TONE.ink): SVGElement {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const head = (k: number) => `${(x2 - 6 * Math.cos(a + k)).toFixed(1)},${(y2 - 6 * Math.sin(a + k)).toFixed(1)}`;
  return svg('g', {},
    rule(x1, y1, x2, y2, color, 1.4),
    svg('path', { d: `M${head(0.45)}L${x2.toFixed(1)},${y2.toFixed(1)}L${head(-0.45)}`, fill: 'none', stroke: color, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
}

const chain: PlateDrawing = (o) => {
  if (o.vertical) {
    const boxes = objs(o.boxes);
    const numbered = o.numbered === true;
    const [bx, bw, bh, gap] = [X0 + (numbered ? 26 : 0), 118, 34, 14];
    const h = 12 + boxes.length * (bh + gap);
    const art = ground(h);
    boxes.forEach((b, i) => {
      const y = 10 + i * (bh + gap);
      if (numbered) art.svg.append(svg('circle', { cx: X0 + 9, cy: y + bh / 2, r: 9, fill: TONE.ink }), LOOK.cream(X0 + 9, y + bh / 2 + 4.5, String(i + 1), { anchor: 'middle' }));
      art.svg.append(...box(bx, y, bw, bh, { ...b, note: undefined }));
      const lines = Array.isArray(b.note) ? b.note.map(String) : [str(b.note)];
      lines.forEach((t, k) => art.svg.append(note(bx + bw + 12, y + bh / 2 + 4.5 + (k - (lines.length - 1) / 2) * 15, t)));
      if (i < boxes.length - 1) art.svg.append(arrow(bx + bw / 2, y + bh + 1, bx + bw / 2, y + bh + gap - 1));
    });
    art.svg.setAttribute('aria-label', boxes.map((b) => str(b.name)).join(', then '));
    return art.node;
  }
  const rows = objs(o.rows);
  const bh = 42;
  const gap = 18;
  const RH = (r: Opt) => 24 + bh + (r.loop ? 40 : 0) + 16;
  const h = rows.reduce((a, r) => a + RH(r), 0) + 4;
  const art = ground(h);
  const at: { x: number; y: number; w: number }[][] = [];
  let y = 4;
  for (const r of rows) {
    const boxes = objs(r.boxes);
    const k = boxes.length;
    const bw = (X1 - X0 - (k - 1) * gap - (boxes.some((b) => num(b.n, 1) > 1) ? 10 : 0)) / k;
    const by = y + 26;
    if (r.name) art.svg.append(name(X0, y + 15, str(r.name)));
    if (r.note) art.svg.append(note(X1, y + 15, str(r.note), { anchor: 'end' }));
    const placed = boxes.map((b, i) => {
      const x = X0 + i * (bw + gap);
      art.svg.append(...box(x, by, bw, bh, b));
      if (i < k - 1) art.svg.append(arrow(x + bw + 2 + (num(b.n, 1) > 1 ? 8 : 0), by + bh / 2, x + bw + gap - 2, by + bh / 2));
      return { x, y: by, w: bw };
    });
    at.push(placed);
    if (r.loop && typeof r.loop === 'object') {
      const lp = r.loop as Opt;
      const [a, b] = [placed[num(lp.from, k - 1)], placed[num(lp.to, 0)]];
      if (a && b) {
        const [xa, xb, ly] = [a.x + a.w / 2, b.x + b.w / 2, by + bh + 16];
        art.svg.append(svg('path', { d: `M${xa},${by + bh}V${ly}H${xb}`, fill: 'none', stroke: COL[hue(lp.color, 'time')], 'stroke-width': 1.4 }),
          arrow(xb, ly, xb, by + bh + 1, COL[hue(lp.color, 'time')]),
          note((xa + xb) / 2, ly + 15, str(lp.label), { anchor: 'middle' }));
      }
    }
    y += RH(r);
  }
  for (const l of objs(o.links)) {
    const [fr, fb] = pairs([l.from])[0] ?? [];
    const [tr, tb] = pairs([l.to])[0] ?? [];
    const a = at[fr]?.[fb];
    const b = at[tr]?.[tb];
    if (!a || !b) continue;
    const [xa, xb] = [a.x + a.w / 2, b.x + b.w / 2];
    art.svg.append(arrow(xa, a.y + bh + 1, xb, b.y - 2, COL[hue(l.color, 'filter')]));
    if (l.label) art.svg.append(note(Math.max(xa, xb) + 6, (a.y + bh + b.y) / 2 + 4, str(l.label), { color: LOOK.deep(COL[hue(l.color, 'filter')]) }));
  }
  art.svg.setAttribute('aria-label', rows.map((r) => `${str(r.name)}: ${objs(r.boxes).map((b) => str(b.name)).join(', ')}`).join('; '));
  return art.node;
};

// ---------------------------------------------------------------- steps

const steps: PlateDrawing = (o) => {
  const rolls = objs(o.rolls);
  const LW = 38;
  const GX0 = X0 + LW;
  const RH = 15;
  const heightOf = (r: Opt) => 22 + list(r.rows).length * RH + 6 + (r.accent ? 16 : 0) + (r.lane ? 62 : 0) + 10;
  const h = rolls.reduce((a, r) => a + heightOf(r), 0) + 6;
  const art = ground(h);
  let y = 4;
  for (const r of rolls) {
    const rows = list(r.rows).map(String);
    const notes = list(r.notes).map((v) => (v == null ? null : Number(v)));
    const n = Math.max(1, notes.length);
    const cw = (X1 - GX0) / n;
    const top = y + 24;
    const gh = rows.length * RH;
    const xs = (i: number) => GX0 + i * cw;
    const ys = (row: number) => top + row * RH;
    art.svg.append(name(X0, y + 15, str(r.name)), note(X1, y + 15, str(r.note), { anchor: 'end' }));
    const cells: SVGElement[] = [];
    for (let i = 0; i <= n; i++) cells.push(svg('path', { d: `M${xs(i).toFixed(1)},${top}v${gh}`, stroke: TONE.pale, 'stroke-width': i % 4 ? 0.5 : 1.1, opacity: i % 4 ? 0.18 : 0.42 }));
    for (let k = 1; k < rows.length; k++) cells.push(svg('path', { d: `M${GX0},${ys(k)}H${X1}`, stroke: TONE.pale, 'stroke-width': 0.5, opacity: 0.14 }));
    const tie = new Set(list(r.tie).map(Number));
    const slide = new Set(list(r.slide).map(Number));
    const accent = new Set(list(r.accent).map(Number));
    notes.forEach((row, i) => {
      if (row == null) return;
      const joined = tie.has(i);
      const x = xs(i) + (joined ? -1 : 1.5);
      const w = cw - (joined ? 2.5 : 3);
      cells.push(svg('rect', { x: x.toFixed(1), y: ys(row) + 2, width: w.toFixed(1), height: RH - 4, rx: 2, fill: accent.has(i) ? '#dffaff' : LIT.wave }));
      const next = notes[i + 1];
      if (slide.has(i) && next != null) {
        const [ya, yb] = [ys(row) + RH / 2, ys(next) + RH / 2];
        cells.push(svg('path', { d: `M${(xs(i) + cw / 2).toFixed(1)},${ya}C${xs(i + 1).toFixed(1)},${ya} ${xs(i + 1).toFixed(1)},${yb} ${(xs(i + 1) + cw / 2).toFixed(1)},${yb}`, fill: 'none', stroke: LIT.second, 'stroke-width': 2.6 }));
      }
    });
    art.svg.append(svg('rect', { x: GX0 - 2.5, y: top - 2.5, width: X1 - GX0 + 5, height: gh + 5, rx: 6, fill: '#b9bec8' }),
      svg('rect', { x: GX0, y: top, width: X1 - GX0, height: gh, rx: 4, fill: '#15132a' }), ...cells);
    rows.forEach((t, k) => art.svg.append(note(GX0 - 6, ys(k) + RH / 2 + 4, t, { anchor: 'end' })));
    let fy = top + gh + 6;
    if (r.accent) {
      art.svg.append(note(GX0 - 6, fy + 10, 'accent', { anchor: 'end' }));
      for (const i of accent) {
        const cx = xs(i) + cw / 2;
        art.svg.append(svg('path', { d: `M${cx - 4},${fy + 2}L${cx + 4},${fy + 6}L${cx - 4},${fy + 10}`, fill: 'none', stroke: COL.harmonic, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      }
      fy += 16;
    }
    if (Array.isArray(r.lane)) {
      const vals = r.lane.map(Number);
      const [ly, lh] = [fy + 18, 40];
      const lm = ly + lh / 2;
      art.svg.append(name(GX0, fy + 12, str(r.laneName, 'Cutoff lane'), { color: LOOK.deep(COL.filter) }),
        svg('rect', { x: GX0, y: ly, width: X1 - GX0, height: lh, rx: 4, fill: '#15132a' }),
        svg('path', { d: `M${GX0},${lm}H${X1}`, stroke: TONE.pale, 'stroke-width': 0.7, opacity: 0.4 }));
      vals.forEach((v, i) => {
        const hh = Math.abs(v) * (lh / 2 - 3);
        if (hh > 0.3) art.svg.append(svg('rect', { x: (xs(i) + 2).toFixed(1), y: (v >= 0 ? lm - hh : lm).toFixed(1), width: (cw - 4).toFixed(1), height: hh.toFixed(1), fill: LIT.filter }));
      });
      art.svg.append(note(GX0 - 6, ly + 12, 'up', { anchor: 'end' }), note(GX0 - 6, ly + lh - 3, 'down', { anchor: 'end' }));
    }
    y += heightOf(r);
  }
  art.svg.setAttribute('aria-label', rolls.map((r) => `${str(r.name)}: ${str(r.note)}`).join('; '));
  return art.node;
};

// ---------------------------------------------------------------- table

const table: PlateDrawing = (o) => {
  const cols = list(o.cols).filter(Array.isArray).map((c) => (c as unknown[]).map(String));
  const rows = objs(o.rows);
  const LW = 74;
  const cw = (X1 - X0 - LW) / Math.max(1, cols.length);
  const [HY, RH] = [44, 36];
  const h = HY + rows.length * RH + (o.note ? 30 : 12);
  const art = ground(h);
  cols.forEach(([head, unit], c) => {
    const cx = X0 + LW + (c + 0.5) * cw;
    art.svg.append(name(cx, 18, head, { anchor: 'middle' }), note(cx, 33, unit ?? '', { anchor: 'middle' }));
  });
  rows.forEach((r, ri) => {
    const y = HY + ri * RH;
    art.svg.append(rule(X0, y, X1, y, TONE.soft, 0.7, '', 0.5), name(X0, y + RH / 2 + 4.5, str(r.name)));
    list(r.cells).forEach((cell, c) => {
      const cx = X0 + LW + (c + 0.5) * cw;
      if (cell == null || cell === '') { art.svg.append(svg('circle', { cx, cy: y + RH / 2, r: 2, fill: TONE.soft, opacity: 0.6 })); return; }
      const [t, key] = Array.isArray(cell) ? [String(cell[0]), cell[1]] : [String(cell), undefined];
      const c0 = COL[hue(key, 'filter')];
      art.svg.append(svg('rect', { x: cx - cw / 2 + 5, y: y + 5, width: cw - 10, height: RH - 10, rx: 5, fill: c0, opacity: 0.14 }),
        svg('rect', { x: cx - cw / 2 + 5, y: y + 5, width: cw - 10, height: RH - 10, rx: 5, fill: 'none', stroke: c0, 'stroke-width': 1.4 }),
        name(cx, y + RH / 2 + 4.5, t, { anchor: 'middle', color: LOOK.deep(c0) }));
    });
  });
  const end = HY + rows.length * RH;
  art.svg.append(rule(X0, end, X1, end, TONE.soft, 0.7, '', 0.5));
  if (o.note) art.svg.append(note(X0, end + 20, str(o.note)));
  art.svg.setAttribute('aria-label', rows.map((r) => `${str(r.name)}: ${list(r.cells).map((c, i) => (c == null ? '' : `${cols[i]?.[0]} ${Array.isArray(c) ? c[0] : c}`)).filter(Boolean).join(', ')}`).join('; '));
  return art.node;
};

// ---------------------------------------------------------------- chart

interface Axis { min: number; max: number; log: boolean; ticks: [number, string][]; label: string }
function axisOf(v: unknown): Axis | null {
  if (!v || typeof v !== 'object') return null;
  const a = v as Opt;
  const ticks = list(a.ticks).map((t) => (Array.isArray(t) ? [Number(t[0]), String(t[1])] : [Number(t), Number(t).toLocaleString('en-US')])) as [number, string][];
  return { min: num(a.min, 0), max: num(a.max, 1), log: a.log === true, ticks, label: str(a.label) };
}

const chart: PlateDrawing = (o) => {
  const xa = axisOf(o.x)!;
  const ya = axisOf(o.y);
  const L = ya ? X0 + 34 : X0 + 6;
  const R = X1 - 6;
  const T = 26;
  const B = ya ? num(o.h, 220) - 42 : 64;
  const h = B + 42;
  const art = ground(h);
  const pos = (a: Axis, v: number) => (a.log ? (Math.log10(v) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) : (v - a.min) / (a.max - a.min));
  const px = (v: number) => L + pos(xa, v) * (R - L);
  const py = (v: number) => (ya ? B - pos(ya, v) * (B - T) : B);
  for (const b of list(o.bands).filter(Array.isArray) as unknown[][]) {
    const [a, z] = [px(Number(b[0])), px(Number(b[1]))];
    const c = COL[hue(b[3], 'filter')];
    art.svg.append(svg('rect', { x: a, y: T, width: z - a, height: B - T, fill: c, opacity: 0.12 }));
    const words = Array.isArray(b[2]) ? b[2].map(String) : [String(b[2] ?? '')];
    words.forEach((t, k) => art.svg.append(name((a + z) / 2, (ya ? T + 16 : (T + B) / 2 + 4 - (words.length - 1) * 7.5) + k * 15, t, { anchor: 'middle', color: LOOK.deep(c) })));
  }
  if (ya) for (const [v, t] of ya.ticks) art.svg.append(rule(L, py(v), R, py(v), TONE.soft, 0.6, '', 0.35), note(L - 6, py(v) + 4, t, { anchor: 'end' }));
  art.svg.append(rule(L, B, R, B, TONE.ink, 1.4));
  if (ya) art.svg.append(rule(L, T - 6, L, B, TONE.ink, 1.4));
  for (const [v, t] of xa.ticks) art.svg.append(rule(px(v), B, px(v), B + 5, TONE.ink, 1.2), note(px(v), B + 18, t, { anchor: v === xa.max ? 'end' : v === xa.min ? 'start' : 'middle' }));
  art.svg.append(note((L + R) / 2, B + 34, xa.label, { anchor: 'middle' }));
  if (ya) art.svg.append(note(L - 30, T - 12, ya.label));
  for (const m of list(o.marks).filter(Array.isArray) as unknown[][]) {
    const x = px(Number(m[0]));
    art.svg.append(rule(x, T - 4, x, B, TONE.ink, 1.1, '4 3'), note(m[2] === 'left' ? x - 5 : x + 5, T + 6, String(m[1] ?? ''), { anchor: m[2] === 'left' ? 'end' : 'start' }));
  }
  for (const s of objs(o.series)) {
    let ps = pairs(s.pts);
    if (s.pow != null && ya) ps = Array.from({ length: 41 }, (_, i) => { const x = i / 40; return [xa.min + x * (xa.max - xa.min), ya.min + velocityOf(x, num(s.pow, 1)) * (ya.max - ya.min)]; });
    const c = COL[hue(s.color, 'wave')];
    art.svg.append(stroke(ps.map(([x, v], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)},${py(v).toFixed(1)}`).join(''), c, num(s.width, 2.4), s.dash ? '5 4' : ''));
    const lab = pairs([s.at])[0];
    if (lab && s.label) art.svg.append(name(px(lab[0]), py(lab[1]), str(s.label), { anchor: s.anchor === 'end' ? 'end' : s.anchor === 'middle' ? 'middle' : 'start', color: LOOK.deep(c) }));
  }
  art.svg.setAttribute('aria-label', str(o.label, `${xa.label}${ya ? ` against ${ya.label}` : ''}`));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { spectra, time, chain, steps, table, chart };
