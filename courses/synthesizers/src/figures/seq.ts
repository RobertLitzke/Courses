// Lesson 20, The bass line nobody played: a sixteen-step sequencer driving
// the synth. Tap a square to put a note on that step (tap it again for a
// rest); the rows below mark a step as accented (struck harder, so brighter
// and louder through the patch's velocity routes), slid (held into the next
// note, which glides to it without a new pluck) or tied (the note before it
// carries on through it). Swing delays every second step. The pattern plays
// as it is edited, and four of the synth's knobs sit beside it.
//
// Lesson 21 adds two options. `lane` draws a row of bars under the steps: a
// recorded cutoff move, its value on each step in octaves. `dice` adds Spice
// (how often a step is varied) and Dice (a new set of variations): a varied
// step is dropped, jumps an octave, or has its accent flipped.
//
// For: seeing a line of notes as sixteen places to fill, and hearing what an
// accent, a slide or a tie does to the note it marks.
//
//   { "type": "interactive_diagram", "id": "seq", "goal": "seq-made",
//     "options": { "start": { "cutoff": 1 }, "knobs": ["cutoff", "res"], "lane": true } }

import { el, svg } from 'didactics/dom';
import { figure, type Options } from 'didactics/figure';
import type { Loop } from '../audio/engine';
import { LATEST_RULES } from '../core/gen';
import { PARAM_IDS, resolve, type ParamId, type Patch } from '../core/params';
import { riffById } from '../core/riffs';
import { midiOf } from '../core/riffs/notation';
import type { Knob } from '../game/components/knob';
import { createControl } from '../game/components/panel';
import { COL } from './kit';
import { LIT, LOOK, TONE } from './look';
import { rule } from './parts';
import { player } from './player';

export interface SeqOptions extends Options {
  /** The patch the pattern plays through, on top of the sequencer's own (legato, glide, accent routes). */
  start?: Partial<Patch>;
  /** Knobs beside the grid. */
  knobs?: ParamId[];
  /** A cutoff lane under the steps. */
  lane?: boolean;
  /** Spice and Dice. */
  dice?: boolean;
}

const STEPS = 16;
const BPM = 120;
/** The rows, low to high: A minor pentatonic over two octaves, a bass line's notes. */
const ROWS = ['A1', 'C2', 'D2', 'E2', 'G2', 'A2', 'C3', 'D3'].map((n) => midiOf(n)!);
const NAMES = ['A1', 'C2', 'D2', 'E2', 'G2', 'A2', 'C3', 'D3'];
/** How hard a plain and an accented step are struck. */
const PLAIN = 0.45;
const ACCENT = 1;
const SWINGS = [0, 0.33, 0.5];
const SPICES = [0, 0.25, 0.5, 1];
/** The lane's range, in octaves either way. */
const LANE_MAX = 2;

interface Step {
  /** A row, or null for a rest. */
  row: number | null;
  accent: boolean;
  slide: boolean;
  tie: boolean;
  /** The cutoff lane's value, in octaves. */
  lane: number;
}

/** A number from 0 to 1 for step `i` of variation set `seed`, and which way it varies. */
function roll(seed: number, i: number): { chance: number; kind: number } {
  let h = (Math.imul(seed + 1, 2654435761) ^ Math.imul(i + 7, 40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  h ^= h >>> 13;
  return { chance: (h % 1000) / 1000, kind: (h >>> 10) % 3 };
}

/** The sequencer's own settings: legato so slides glide without a new pluck, and accents through velocity. */
const BASE: Partial<Patch> = { legato: 1, glide: 1, mxVelCutoff: 8, mxVelLevel: 5 };

/** The pattern as notes: ties lengthen the note before, slides hold a note into the next. */
export function seqLoop(steps: readonly Step[], swing: number, spice = 0, seed = 0): Loop {
  const six = 60 / BPM / 4;
  const at = (i: number) => (i + (i % 2 === 1 ? swing : 0)) * six;
  const notes: Loop['notes'][number][] = [];
  let slidIn = false;
  for (let i = 0; i < STEPS; i++) {
    const s = steps[i];
    if (s.row == null || (s.tie && i > 0 && notes.length > 0 && steps[i - 1].row != null)) continue;
    let end = i + 1;
    while (end < STEPS && steps[end].tie && steps[end].row != null) end++;
    const held = s.slide && end < STEPS && steps[end].row != null;
    // Spice: some steps are varied, the same way until the dice are rolled again.
    const { chance, kind } = roll(seed, i);
    const varied = chance < spice;
    if (varied && kind === 0) {
      slidIn = false;
      continue;
    }
    const accent = varied && kind === 2 ? !s.accent : s.accent;
    notes.push({
      on: at(i),
      off: held ? at(end) : at(i) + (at(end) - at(i)) * 0.75,
      midi: ROWS[s.row] + (varied && kind === 1 ? 12 : 0),
      vel: accent ? ACCENT : PLAIN,
      legato: slidIn,
      lane: s.lane,
    });
    slidIn = held;
  }
  return { notes, duration: STEPS * six, barSeconds: 16 * six, sixSeconds: six };
}

const START: Step[] = Array.from({ length: STEPS }, (_, i) => ({
  row: [0, null, 0, 5, null, 0, 2, null, 0, null, 0, 3, 4, null, 1, 0][i],
  accent: i === 0 || i === 6 || i === 12,
  slide: i === 3 || i === 11,
  tie: false,
  lane: 0,
}));

export const seqFigure = figure<SeqOptions>(['seq-made', 'lane-made', 'lane-rise', 'dice-rolled'], (ctx, t, options) => {
  const o = options ?? {};
  const rules = LATEST_RULES;
  let patch: Patch = { ...rules.defaults, ...BASE, ...o.start };
  const steps: Step[] = START.map((s) => ({ ...s }));
  let swing = 0;
  let edits = 0;
  let spice = 0;
  let seed = 0;
  let rolls = 0;
  const sound = player(ctx.closed, riffById(101)!, 20);
  const loop = () => seqLoop(steps, SWINGS[swing], SPICES[spice], seed);
  sound.setLoop(loop());

  const play = el('button.btn.play.btn-primary', { type: 'button', 'aria-label': 'Play' }, '▶') as HTMLButtonElement;
  const paintPlay = () => {
    play.textContent = sound.playing() ? '■' : '▶';
    play.setAttribute('aria-label', sound.playing() ? 'Stop' : 'Play');
  };
  sound.onChange = () => {
    paintPlay();
    if (sound.playing()) follow();
  };
  play.addEventListener('click', () => (sound.playing() ? sound.stop() : sound.play(resolve(patch, rules.steps))));

  // --- the grid ----------------------------------------------------------------------
  const W = 400;
  const X0 = 50;
  const cw = (W - 4 - X0) / STEPS;
  const ch = 19;
  /** Room over the steps for the four beats. */
  const TOP = 20;
  const GRID_H = ROWS.length * ch;
  const FLAG = 21;
  const FLAGS = TOP + GRID_H + 9;
  const LANE_H = o.lane ? 56 : 0;
  const LANE_TOP = FLAGS + 3 * FLAG + 24;
  const H = FLAGS + 3 * FLAG + (o.lane ? LANE_H + 30 : 2);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'seq-grid', role: 'group', 'aria-label': 'Step sequencer' });
  const g = svg('g');
  // The step being heard, a light that moves over the grid while it plays.
  const now = svg('rect', { y: TOP - 2, width: cw.toFixed(1), height: FLAGS + 3 * FLAG - TOP, fill: LIT.wave, opacity: 0.2, 'pointer-events': 'none' });
  now.style.display = 'none';
  root.append(g, now);
  const flags = ['accent', 'slide', 'tie'] as const;
  const flagNames = { accent: 'Accent', slide: 'Slide', tie: 'Tie' };
  const flagInk = { accent: COL.harmonic, slide: COL.second, tie: TONE.soft };
  /** What each mark looks like as well as its color: a wedge for a hard strike, a curve into the next step, a bar across. */
  const flagSign = { accent: 'M-4,-4L4,0L-4,4', slide: 'M-5,3Q0,-6 5,3', tie: 'M-5,0H5' };

  const changed = () => {
    edits++;
    sound.setLoop(loop());
    paint();
    const notes = steps.filter((s) => s.row != null).length;
    const goal = t.goal ?? 'seq-made';
    if (goal === 'seq-made' && edits >= 3 && notes >= 6 && steps.some((s) => s.accent && s.row != null) && steps.some((s) => s.slide && s.row != null)) t.done();
    if (goal === 'lane-made' && steps.filter((s) => s.lane !== 0).length >= 4) t.done();
    if (goal === 'lane-rise' && [0, 4, 8, 12].every((i, k, a) => k === 0 || steps[i].lane > steps[a[k - 1]].lane) && steps[12].lane >= 1) t.done();
    if (goal === 'dice-rolled' && rolls >= 2 && spice > 0) t.done();
  };
  /** A lane bar's value from where it was touched. */
  const laneAt = (y: number) => {
    const v = ((LANE_TOP + LANE_H / 2 - y) / (LANE_H / 2)) * LANE_MAX;
    return Math.max(-LANE_MAX, Math.min(LANE_MAX, Math.round(v * 2) / 2));
  };
  let drawing = false;
  const toSvgY = (e: PointerEvent) => {
    const r = root.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const drawLane = (e: PointerEvent) => {
    const { x, y } = toSvgY(e);
    const i = Math.floor((x - X0) / cw);
    if (i < 0 || i >= STEPS) return;
    const v = laneAt(y);
    if (steps[i].lane !== v) {
      steps[i].lane = v;
      changed();
    }
  };
  if (o.lane) {
    root.addEventListener('pointerdown', (e) => {
      const { y } = toSvgY(e);
      if (y < LANE_TOP - 4) return;
      drawing = true;
      root.setPointerCapture(e.pointerId);
      drawLane(e);
    });
    root.addEventListener('pointermove', (e) => drawing && drawLane(e));
    root.addEventListener('pointerup', () => (drawing = false));
    root.addEventListener('pointercancel', () => (drawing = false));
  }
  /** Which row sounds at each step: a tied step carries on the note before it. */
  const sounding = () => {
    const rows: (number | null)[] = [];
    steps.forEach((s, i) => rows.push(s.row != null && s.tie && i > 0 && steps[i - 1].row != null ? rows[i - 1] : s.row));
    return rows;
  };
  const follow = () => {
    const t = sound.place();
    now.style.display = t == null ? 'none' : '';
    if (t == null) return;
    const six = 60 / BPM / 4;
    let i = Math.min(STEPS - 1, Math.floor(t / six));
    if (i % 2 === 1 && t < (i + SWINGS[swing]) * six) i--;
    now.setAttribute('x', (X0 + i * cw).toFixed(1));
    requestAnimationFrame(follow);
  };
  const paint = () => {
    const { ink, soft } = LOOK;
    const x = (i: number) => X0 + i * cw;
    const y = (r: number) => TOP + GRID_H - (r + 1) * ch;
    const plate = (top: number, h: number) => svg('rect', { x: X0 - 2.5, y: top - 2.5, width: STEPS * cw + 5, height: h + 5, rx: 7, fill: '#15132a', stroke: '#b9bec8', 'stroke-width': 2.5 });
    const box = (left: number, top: number, w: number, h: number, more: Record<string, string | number>) => svg('rect', { x: left.toFixed(1), y: top.toFixed(1), width: w.toFixed(1), height: h.toFixed(1), ...more });
    const nodes: SVGElement[] = [plate(TOP, GRID_H)];
    for (let b = 0; b < 4; b++) nodes.push(ink(x(b * 4) + 3, 13, b ? String(b + 1) : 'beat 1'));
    ROWS.forEach((_, r) => nodes.push((NAMES[r][0] === 'A' ? ink : soft)(X0 - 9, y(r) + 14, NAMES[r], { anchor: 'end' })));
    for (let i = 0; i < STEPS; i++) for (let r = 0; r < ROWS.length; r++) {
      const cell = box(x(i) + 0.8, y(r) + 0.8, cw - 1.6, ch - 1.6, { rx: 2, fill: TONE.pale, 'fill-opacity': i % 4 === 0 ? 0.24 : 0.12, 'data-tap': '' });
      cell.addEventListener('click', () => {
        steps[i].row = steps[i].row === r ? null : r;
        changed();
      });
      nodes.push(cell);
    }
    // The notes, over the grid and out of the way of taps. A tie draws the note before it on, and leaves its own faint.
    const rows = sounding();
    const quiet = { 'pointer-events': 'none' };
    steps.forEach((s, i) => {
      const r = rows[i];
      if (s.row == null || r == null) return;
      const tied = s.tie && i > 0 && steps[i - 1].row != null;
      if (tied) nodes.push(box(x(i) - 2, y(r) + 4, cw - 1, ch - 8, { fill: LIT.wave, ...quiet }));
      if (tied && s.row !== r) nodes.push(box(x(i) + 1.5, y(s.row) + 1.5, cw - 3, ch - 3, { fill: 'none', stroke: LIT.wave, 'stroke-width': 1.2, 'stroke-dasharray': '3 2', ...quiet }));
      if (!tied) nodes.push(
        box(x(i) - 1.5, y(r) - 1.5, cw + 3, ch + 3, { rx: 4, fill: LIT.wave, opacity: s.accent ? 0.4 : 0.16, ...quiet }),
        box(x(i) + 1, y(r) + 1, cw - 2, ch - 2, { rx: 1.5, fill: s.accent ? '#dffaff' : LIT.wave, ...quiet }));
      const next = steps[i + 1];
      if (s.slide && next?.row != null && !next.tie) nodes.push(svg('path', { d: `M${(x(i) + cw / 2).toFixed(1)},${y(r) + ch / 2}C${x(i + 1).toFixed(1)},${y(r) + ch / 2} ${x(i + 1).toFixed(1)},${y(next.row) + ch / 2} ${(x(i + 1) + cw / 2).toFixed(1)},${y(next.row) + ch / 2}`, fill: 'none', stroke: LIT.second, 'stroke-width': 3, ...quiet }));
    });
    flags.forEach((flag, k) => {
      const top = FLAGS + k * FLAG;
      nodes.push(ink(X0 - 5, top + 13.5, flagNames[flag], { anchor: 'end', as: 'note' }));
      for (let i = 0; i < STEPS; i++) {
        const lit = steps[i][flag];
        const key = box(x(i) + 1.2, top, cw - 2.4, FLAG - 3, { rx: 2, fill: lit ? flagInk[flag] : '#ffffff', 'fill-opacity': lit ? 1 : i % 4 === 0 ? 0.75 : 0.45, stroke: lit ? flagInk[flag] : TONE.soft, 'stroke-width': 1, 'stroke-opacity': lit ? 1 : 0.5, 'data-tap': '' });
        key.addEventListener('click', () => {
          steps[i][flag] = !steps[i][flag];
          changed();
        });
        nodes.push(key);
        if (lit) nodes.push(svg('path', { d: flagSign[flag], transform: `translate(${(x(i) + cw / 2).toFixed(1)} ${top + (FLAG - 3) / 2})`, fill: 'none', stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...quiet }));
      }
    });
    if (o.lane) {
      const mid = LANE_TOP + LANE_H / 2;
      nodes.push(
        ink(X0, LANE_TOP - 8, 'Cutoff lane: drag to draw', { color: LOOK.deep(COL.filter) }),
        plate(LANE_TOP, LANE_H),
        ...Array.from({ length: STEPS }, (_, i) => box(x(i) + 0.8, LANE_TOP, cw - 1.6, LANE_H, { fill: TONE.pale, 'fill-opacity': i % 4 === 0 ? 0.17 : 0.08 })),
        rule(X0, mid, X0 + STEPS * cw, mid, TONE.pale, 1.2),
        soft(X0 - 7, LANE_TOP + 9, '+2', { anchor: 'end' }), soft(X0 - 7, mid + 4, '0 oct', { anchor: 'end' }), soft(X0 - 7, LANE_TOP + LANE_H + 1, '−2', { anchor: 'end' }));
      steps.forEach((s, i) => {
        const h = (Math.abs(s.lane) / LANE_MAX) * (LANE_H / 2);
        if (h) nodes.push(box(x(i) + 2, s.lane >= 0 ? mid - h : mid, cw - 4, h, { fill: LIT.filter }));
      });
      nodes.push(box(X0, LANE_TOP - 4, STEPS * cw, LANE_H + 8, { fill: '#000000', 'fill-opacity': 0, class: 'seq-lane' }));
    }
    g.replaceChildren(...nodes);
  };
  paint();

  // --- swing and the knobs -------------------------------------------------------------
  const swingBtns = SWINGS.map((_, i) =>
    el('button.btn.btn-small', { type: 'button', onclick: () => { swing = i; changed(); paintSwing(); } }, ['Straight', 'Swing', 'Heavy swing'][i]) as HTMLButtonElement);
  const paintSwing = () => swingBtns.forEach((b, i) => b.classList.toggle('on', i === swing));
  paintSwing();
  const spiceBtns = SPICES.map((x, i) =>
    el('button.btn.btn-small', { type: 'button', onclick: () => { spice = i; changed(); paintSpice(); } }, x === 0 ? 'None' : `${Math.round(x * 100)}%`) as HTMLButtonElement);
  const paintSpice = () => spiceBtns.forEach((b, i) => b.classList.toggle('on', i === spice));
  paintSpice();
  const dice = el('button.btn.btn-small', { type: 'button', onclick: () => { seed++; rolls++; changed(); } }, '⚂ Dice');
  const knobs: { id: ParamId; knob: Knob }[] = (o.knobs ?? []).filter((id) => (PARAM_IDS as readonly string[]).includes(id)).map((id) => {
    const knob = createControl(id, rules, false, () => patch[id], (pos) => {
      patch = { ...patch, [id]: Math.min(rules.steps[id].length - 1, Math.max(0, Math.round(pos))) };
      knob.set(patch[id]);
      if (sound.playing()) sound.update(resolve(patch, rules.steps));
    });
    knob.set(patch[id]);
    return { id, knob };
  });

  return el(
    'div.synth-fig.pm.seq-fig',
    {},
    el('div.synth-head', {}, play, el('p.note', {}, 'Tap a square for a note, again for a rest. The rows below mark accents, slides and ties. It plays as you change it.')),
    sound.scope.el,
    root,
    el('div.examples', {}, el('span.caps', {}, 'Feel'), swingBtns),
    o.dice ? el('div.examples', {}, el('span.caps', {}, 'Spice'), spiceBtns, dice) : null,
    knobs.length ? el('div.part-controls', {}, knobs.map((k) => k.knob.el)) : null,
  );
});
