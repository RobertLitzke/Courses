// Lesson 6, The moth that hears the bat: Roeder's two ear cells firing as a
// bat comes closer (guess first), and a game in which the reader is the moth.
// The sort of defences is a live chart from the lesson's JSON (groups).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { animate, button, COL, figure, frame, guessFirst, slider, toggles, type FigureFactory } from './kit';
import { interval } from './buzz';
import { LOOK, NIGHT } from './look';
import { GROUND, H as GAME_H, MOTH, paintGame, PER_M, ROWS, type Burst, type Ring } from './moth-game-art';
import { batSide, front, mothTop } from './parts';

const W = 400;

/** A hunting bat's call, dB at 10 cm (loud aerial hawkers reach 110 to 130). */
export const CALL_DB = 120;
/** What the air takes out of a 30 to 40 kHz call, dB a metre. */
export const ABSORB = 0.7;
/** How loud a bat's call is at the moth, `d` metres away, dB: spreading plus absorption. */
export const level = (d: number, source = CALL_DB) => source - 20 * Math.log10(d / 0.1) - ABSORB * d;
/** Where each cell first fires to a loud bat, metres (the model is set to these). */
export const A1_RANGE = 35;
export const A2_RANGE = 7;
export const A1_THRESHOLD = level(A1_RANGE);
export const A2_THRESHOLD = level(A2_RANGE);

/** Spikes a cell gives to one call: none below threshold, more the louder it is, up to `max`. */
export const spikes = (db: number, threshold: number, max: number) => (db < threshold ? 0 : Math.min(max, 1 + Math.floor((db - threshold) / 3)));

/** What a moth does on what its two cells report. */
export const response = (d: number): 'nothing' | 'turn' | 'dive' => (d <= A2_RANGE ? 'dive' : d <= A1_RANGE ? 'turn' : 'nothing');

// What the reader should be able to work out: two cells are enough to tell
// far from near. The keen one firing alone means there is still time to turn
// away; both firing means the bat is on you, so drop.
export const cellsFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let d = 50;
  let sawTurn = false;
  let sawDive = false;
  const WINDOW = 0.3; // seconds of nerve recording shown
  const [L, R] = [68, 388];
  const ROW = { call: 34, a1: 76, a2: 112 };
  const TX = (s: number) => L + (s / WINDOW) * (R - L);
  /** The squeezed scale of distance: equal steps are equal times over. */
  const D = (m: number) => 262 - (Math.log10(m) / Math.log10(50)) * 214;
  const FLY = 208;
  const paint = () => {
    const db = level(d);
    const every = interval(d);
    let calls = '';
    let one = '';
    let two = '';
    let k = 0;
    for (let c = 0.01; c < WINDOW; c += every, k++) {
      const w = Math.max(1.8, TX(c + 0.006) - TX(c));
      calls += `M${TX(c).toFixed(1)},${ROW.call - 12} L${(TX(c) + w).toFixed(1)},${ROW.call}`;
      const n1 = spikes(db, A1_THRESHOLD, 8);
      const n2 = spikes(db, A2_THRESHOLD, 5);
      // Louder sound: sooner and closer-packed spikes.
      const gap1 = Math.max(0.0015, 0.005 - (db - A1_THRESHOLD) * 0.0001);
      const spike = (s: number, y: number) => (s < WINDOW ? `M${TX(s).toFixed(1)},${y} v-17` : '');
      for (let i = 0; i < n1; i++) one += spike(c + 0.003 + i * gap1 + ((k * 7 + i * 3) % 5) * 0.0002, ROW.a1);
      for (let i = 0; i < n2; i++) two += spike(c + 0.004 + i * 0.003 + ((k * 5 + i) % 3) * 0.0003, ROW.a2);
    }
    const what = response(d);
    // The moth's path, seen from the side: on, away, or down in loops.
    const path = what === 'nothing'
      ? `M276,${FLY} H384`
      : what === 'turn'
        ? `M276,${FLY} Q318,${FLY} 344,${FLY - 22} T388,${FLY - 54}`
        : `M276,${FLY + 2} Q296,${FLY - 2} 302,${FLY + 12} Q306,${FLY + 28} 316,${FLY + 14} Q326,${FLY + 2} 332,${FLY + 28} Q338,${FLY + 46} 350,${FLY + 34} Q362,${FLY + 28} 360,${FLY + 58}`;
    const rest = (y: number) => svg('path', { d: `M${L},${y} H${R}`, stroke: LOOK.color.pale, 'stroke-width': 0.8, opacity: 0.45 });
    const lines = (d2: string, color: string, w: number) => (d2 ? [svg('path', { d: d2, stroke: color, 'stroke-width': w * 2.6, opacity: 0.2, 'stroke-linecap': 'round' }), svg('path', { d: d2, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' })] : []);
    const db0 = `call at the moth: ${Math.round(db)} dB`;
    redraw(g,
      svg('rect', { x: 0, y: 0, width: W, height: 142, fill: '#0c0720', opacity: 0.3 }),
      LOOK.cream(12, ROW.call - 1, 'calls', { color: NIGHT.call }),
      LOOK.cream(12, ROW.a1 - 4, 'cell A1', { color: NIGHT.moth }),
      LOOK.cream(12, ROW.a2 - 4, 'cell A2', { color: NIGHT.moth }),
      rest(ROW.a1), rest(ROW.a2),
      ...lines(calls, NIGHT.call, 2), ...lines(one, NIGHT.moth, 1.5), ...lines(two, NIGHT.moth, 1.5),
      LOOK.pale(R, 134, `${Math.round(WINDOW * 1000)} ms of recording`, { anchor: 'end' }), LOOK.pale(12, 134, db0),
      // The bat, its distance on the scale below, and what the moth does about it.
      svg('path', { d: `M${D(50) - 10},244 H262`, stroke: LOOK.color.pale, 'stroke-width': 1.2 }),
      ...[1, 2, 5, 10, 20, 50].flatMap((m) => [svg('path', { d: `M${D(m)},244 v6`, stroke: LOOK.color.pale, 'stroke-width': 1.2 }), LOOK.pale(D(m), 265, `${m} m`, { anchor: 'middle' })]),
      LOOK.pale(12, 285, 'from the moth, squeezed at the far end'),
      ...[10, 20].map((r, i) => front(D(d) + 2, FLY, r + 6, NIGHT.call, 1.2 - i * 0.4, 0, 0.6, 0)),
      batSide(D(d), FLY, 0.84, { dusk: true }),
      open() ? svg('path', { d: path, fill: 'none', stroke: NIGHT.moth, 'stroke-width': 2, 'stroke-dasharray': '1 6', 'stroke-linecap': 'round' }) : null,
      mothTop(278, FLY, 0.95, true),
      open() ? LOOK.cream(388, 168 - (what === 'turn' ? 22 : 0) + (what === 'turn' ? 0 : 10), { nothing: 'flies on', turn: '', dive: 'dives and loops' }[what], { anchor: 'end' }) : null,
      open() && what === 'turn' ? LOOK.cream(330, 172, 'turns away', { anchor: 'end' }) : null,
    );
    if (!open()) return;
    if (what === 'turn') sawTurn = true;
    if (what === 'dive') sawDive = true;
    f.readout.textContent = what === 'nothing'
      ? `At ${d} m the call has spread and faded below what even A1 can hear. The moth flies on, unaware; the bat cannot detect it either.${sawTurn ? '' : ' Drag the slider to bring the bat closer.'}`
      : what === 'turn'
        ? `At ${d} m A1 fires a few spikes per call and A2 is silent. The moth turns away from the side whose ear fires more, while the bat is still too far off to have found it.${sawDive ? '' : ' Bring the bat closer still.'}`
        : `At ${d} m A1 fires all it can and A2 has joined in. The bat may already have found the moth, and turning cannot outrun it; the moth folds its wings and drops in loops.`;
    if (sawTurn && sawDive) t.done();
  };
  const s = slider('Bat distance', 1, 50, 0.5, d, (v) => `${v} m`, (v) => { d = v; paint(); }, 'bat');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'A moth\'s ear has two cells: A1 answers to faint sounds, A2 only to loud ones. A bat 20 m away sets off A1 alone. What should the moth do?',
    options: ['Turn away from the sound', 'Dive and loop at once', 'Fly on and ignore it'],
    answer: 0,
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The moth game ------------------------------------------------------------------

export interface Bat {
  name: string;
  /** Where the moth first hears it, metres. */
  heard: number;
  /** Where A2 joins in. */
  loud: number;
  /** Where it finds the moth. */
  finds: number;
  about: string;
}

/** The bats that come for the moth, round by round, in order. */
export const BATS: readonly Bat[] = [
  { name: 'A big brown bat', heard: A1_RANGE, loud: A2_RANGE, finds: 7, about: 'loud, from far off' },
  { name: 'A bat that swings your way', heard: 9, loud: A2_RANGE, finds: 7, about: 'it was calling the other way until now' },
  { name: 'A barbastelle', heard: 4, loud: 1.5, finds: 5, about: 'it whispers' },
  { name: 'A hoary bat', heard: A1_RANGE, loud: A2_RANGE, finds: 8, about: 'big and loud' },
];

export type Move = 'turn' | 'dive' | 'click';

/** What happens when the moth makes `move` with bat `b` at `d` metres. 'none' means nothing changed. */
export function outcome(move: Move, d: number, b: Bat, tiger: boolean): { result: 'escaped' | 'caught' | 'none'; why: string } {
  const found = d <= b.finds;
  if (move === 'turn') return found
    ? { result: 'caught', why: 'Too late to turn. The bat had already found you, and it flies faster than you.' }
    : { result: 'escaped', why: 'It never found you. You turned away while you were still beyond the reach of its sonar.' };
  if (move === 'dive') {
    if (d < 1) return { result: 'caught', why: 'Too late: the bat was in its buzz, under a metre away, when you folded your wings.' };
    return found
      ? { result: 'escaped', why: 'Your dive and loops took you out of its path. A bat cannot follow a moth dropping like that.' }
      : { result: 'escaped', why: 'Safe, at a price: the bat had not found you yet, and you dropped out of the air for nothing.' };
  }
  if (!tiger) return { result: 'none', why: 'An ordinary moth has no way to click.' };
  return found
    ? { result: 'escaped', why: 'Your clicks landed in its buzz and jammed it. It missed you by a few centimetres.' }
    : { result: 'none', why: 'Too early: clicks jam only a bat that is closing in. Keep listening.' };
}

/** Spikes the moth's two cells give to one call of bat `b` at `d` meters, for the recording under the game. */
export const cellsAt = (d: number, b: Bat): [number, number] => [
  d <= b.heard ? Math.min(8, 1 + Math.round(8 * (1 - d / b.heard))) : 0,
  d <= b.loud ? Math.min(5, 1 + Math.round(5 * (1 - d / b.loud))) : 0,
];

// What the reader should be able to work out: whether to turn or to dive
// depends on whether the bat has found you yet, and the ear's two cells are
// all you have to judge it by. A marquee: a playground with no guess.
export const gameFigure = figure(['escape'], (ctx, t) => {
  let round = 0;
  let d = BATS[0].heard;
  let state: 'waiting' | 'flying' | 'escaped' | 'caught' = 'waiting';
  let tiger = false;
  let note = '';
  const results: boolean[] = [];
  const SLOW = 0.5; // game time runs at half speed
  const SPEED = 5;
  const bat = () => BATS[round % BATS.length];
  const clock = { now: 0, over: 0, nextRing: 0, nextCall: 0 };
  let last: Move | 'none' = 'none';
  let rings: Ring[] = [];
  let bursts: Burst[] = [];
  const art: Stage = stage(W, GAME_H, (c) => paintGame(c, art, {
    d, finds: bat().finds, state, move: last, over: clock.over, now: clock.now, rings, bursts, k: 1 + 0.12 * (round % BATS.length === 3 ? 2 : round % BATS.length === 2 ? -1 : 0),
  }));
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  const paint = () => {
    const b = bat();
    const wins = results.filter(Boolean).length;
    const flying = state === 'flying';
    redraw(g,
      words(12, 25, b.name, { as: 'title' }),
      words(12, 43, b.about, { as: 'note', color: LOOK.color.pale }),
      ...(flying ? [words(388, 25, `${d >= 10 ? Math.round(d) : d.toFixed(1)} m away`, { as: 'title', anchor: 'end' })] : []),
      ...[0, 10, 20, 30, 40].map((m) => words(MOTH - m * PER_M, GROUND + 19, m ? `${m} m` : 'you', { as: 'note', anchor: 'middle', color: LOOK.color.cream })),
      words(MOTH - b.finds * PER_M + 4, 72, 'it can', { as: 'note', color: NIGHT.call }), words(MOTH - b.finds * PER_M + 4, 86, 'find you', { as: 'note', color: NIGHT.call }),
      words(12, ROWS[0] + 1, 'A1', { edge: 'none', color: NIGHT.moth }), words(12, ROWS[1] + 1, 'A2', { edge: 'none', color: NIGHT.moth }),
      ...[0, 1].map((i) => {
        const on = flying && d <= [b.heard, b.loud][i];
        return svg('circle', { cx: 43, cy: ROWS[i] - 4, r: 6.5, fill: on ? NIGHT.moth : 'none', stroke: NIGHT.moth, 'stroke-width': 1.6 });
      }),
      ...results.slice(-7).flatMap((ok, i) => [
        svg('circle', { cx: 20 + i * 21, cy: 284, r: 8.5, fill: ok ? LOOK.lit(COL.good) : LOOK.lit(COL.bad) }),
        words(20 + i * 21, 288.4, ok ? '✓' : '✕', { anchor: 'middle', edge: 'none', color: '#1a1136' }),
      ]),
      words(388, 288, results.length ? `${wins} of 3 escapes, ${results.length} round${results.length === 1 ? '' : 's'}` : '3 escapes needed', { as: 'note', anchor: 'end', edge: 'none', color: LOOK.color.pale }),
    );
    art.paint();
    f.readout.textContent = state === 'waiting'
      ? `You are the moth. ${b.name} is coming. Press Start: your A1 cell hears it at ${b.heard} m. Then tap Turn away or Dive in time.`
      : state === 'flying'
        ? note || (d > b.finds ? 'A1 is firing: a bat is out there, but it has not found you yet.' : 'It has found you and is closing in.')
        : `${note}${results.filter(Boolean).length >= 3 ? '' : ' Press Next bat.'}`;
    for (const m of [turnB, diveB, clickB]) m.disabled = state !== 'flying';
    next.disabled = state === 'flying';
  };
  const end = (escaped: boolean, why: string, move: Move | 'none') => {
    state = escaped ? 'escaped' : 'caught';
    last = move;
    clock.over = 0;
    note = (escaped ? 'Escaped. ' : 'Caught. ') + why;
    results.push(escaped);
    if (results.filter(Boolean).length >= 3) t.done();
    next.textContent = 'Next bat';
    paint();
  };
  const act = (m: Move) => {
    if (state !== 'flying') return;
    const o = outcome(m, d, bat(), tiger);
    if (o.result === 'none') {
      note = o.why;
      paint();
    } else end(o.result === 'escaped', o.why, m);
  };
  const next = button('Start', () => {
    if (state === 'flying') return;
    if (state !== 'waiting') round++;
    d = bat().heard;
    note = '';
    last = 'none';
    state = 'flying';
    rings = [];
    bursts = [];
    clock.nextRing = clock.nextCall = clock.now;
    paint();
  }, false);
  const moves = document.createElement('div');
  moves.className = 'chips';
  const turnB = button('Turn away', () => act('turn'));
  const diveB = button('Dive', () => act('dive'));
  const clickB = button('Click', () => act('click'));
  clickB.style.display = 'none';
  moves.append(next, turnB, diveB, clickB);
  const tig = toggles(['Tiger moth: can click'], [false], (on) => {
    tiger = on[0];
    clickB.style.display = tiger ? '' : 'none';
  });
  f.controls.append(moves, tig.node);
  animate(art.node, ctx, (dt) => {
    if (state !== 'flying') {
      // The end of a round plays out, then the picture rests.
      if (state === 'waiting' || clock.over >= 1.8) return;
      clock.now += dt;
      clock.over += dt;
      art.flow();
      return;
    }
    clock.now += dt;
    d -= SPEED * SLOW * dt;
    // Sound is drawn far slower than it flies: a ring takes about two seconds to cross.
    if (clock.now >= clock.nextRing) {
      rings.push({ from: d, born: clock.now });
      clock.nextRing = clock.now + (d > bat().finds ? 0.8 : d > 2 ? 0.42 : 0.2);
    }
    rings = rings.filter((r) => clock.now - r.born < 4);
    while (clock.now >= clock.nextCall) {
      const [a1, a2] = cellsAt(d, bat());
      bursts.push({ at: clock.nextCall, a1, a2 });
      clock.nextCall += Math.max(0.05, interval(d) / SLOW);
    }
    bursts = bursts.filter((b) => clock.now - b.at < 4.2);
    if (d <= 0.1) {
      d = 0.1;
      end(false, 'The bat scooped you up at the end of its buzz.', 'none');
      return;
    }
    paint();
  });
  paint();
  return f.node;
});

export const FIGS: Record<string, FigureFactory> = {
  'moths-cells': cellsFigure,
  'moths-game': gameFigure,
};

