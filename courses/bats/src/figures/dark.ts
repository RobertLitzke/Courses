// Lesson 1, How does a bat fly in the dark? A room hung with wires, where the
// reader covers a bat's eyes, plugs its ears or ties its mouth shut and counts
// the wires it touches (painted in wire-room-art.ts); and a still of a call going out and its echo coming
// back. The clue board and the put-in-order timeline are live charts from the
// lesson's JSON.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, pills, player, slider, type FigureFactory } from './kit';
import { echoFlightFigure } from './echo-flight';
import { LOOK, NIGHT } from './look';
import { batAbove, front, glowDot } from './parts';
import { COLS, H, HALF, paintRecord, paintRoom, ROOM, W, WIRES, X0, X1 } from './wire-room-art';

const CREAM = '#f6eeff';
const PALE = '#cdbfe8';

/** What has been done to the bat: eyes covered, ears plugged, mouth tied shut. */
export interface Senses {
  eyes: boolean;
  ears: boolean;
  mouth: boolean;
}

/** How often a bat that hears its echoes still touches a wire, at each row. */
const SLIP = 0.04;

/** Whether the bat can echolocate: it needs to call and to hear. */
export const echoes = (s: Senses): boolean => !s.ears && !s.mouth;

export interface Flight {
  /** The bat's height in the room at the start, at each row of wires and at the end (units of wire-room-art). */
  path: number[];
  /** Whether it steers by what it hears. */
  steers: boolean;
  /** For each row of wires, the height of the wire the bat touched, or null. */
  hits: (number | null)[];
}

/**
 * `n` flights down the room, the same each time for the same senses. A bat
 * that hears its echoes makes for the nearest gap and seldom slips. One that
 * cannot flies straight, and touches any wire that lies within its wingspan:
 * wings 20 cm across meet wires 30 cm apart about two times in three. A model
 * with round numbers, not Griffin and Galambos's scores.
 */
export function flights(s: Senses, n = 20): Flight[] {
  const steers = echoes(s);
  const rng = makeRng(7 + (s.eyes ? 1 : 0) + (s.ears ? 2 : 0) + (s.mouth ? 4 : 0));
  const near = (ys: readonly number[], y: number) => ys.reduce((b, q) => (Math.abs(q - y) < Math.abs(b - y) ? q : b));
  return Array.from({ length: n }, (_, i) => {
    // The first flight, which the reader follows closely, keeps to the middle of the room.
    let y = i ? 26 + rng() * (ROOM - 52) : 98 + rng() * 34;
    if (!steers) {
      const end = Math.max(20, Math.min(ROOM - 20, y + (rng() - 0.5) * 110));
      const path = [X0, ...COLS, X1].map((x) => y + ((end - y) * (x - X0)) / (X1 - X0));
      return { path, steers, hits: WIRES.map((ys, i) => { const w = near(ys, path[i + 1]); return Math.abs(w - path[i + 1]) < HALF ? w : null; }) };
    }
    const path = [y];
    const hits = WIRES.map((ys, i) => {
      // The rows are staggered, so each row's gaps are where the next one's wires hang.
      const gaps = WIRES[(i + 1) % 2];
      const slip = rng() < SLIP;
      const w = near(ys, y);
      const gap = near(gaps, y);
      y = slip ? w + Math.sign(gap - w) * (HALF - 3) : gap + (rng() - 0.5) * 9;
      path.push(y);
      return slip ? w : null;
    });
    return { path: [...path, y + (rng() - 0.5) * 30], steers, hits };
  });
}

/** How many wires the bat touches in `n` flights. */
export const touches = (s: Senses, n = 20): number => flights(s, n).reduce((a, f) => a + f.hits.filter((h) => h !== null).length, 0);

const BATS: readonly { name: string; note: string; senses: Senses }[] = [
  { name: 'Nothing', note: 'as it is', senses: { eyes: false, ears: false, mouth: false } },
  { name: 'Eyes', note: 'eyes covered', senses: { eyes: true, ears: false, mouth: false } },
  { name: 'Ears', note: 'ears plugged', senses: { eyes: false, ears: true, mouth: false } },
  { name: 'Mouth', note: 'mouth tied', senses: { eyes: false, ears: false, mouth: true } },
];
/** The share of Play spent on the first flight, slowly enough to follow the sound. */
const SLOW = 0.45;

/**
 * What the reader should be able to work out: the bat needs both its voice and
 * its ears, and not its eyes, so it must be finding wires by the echoes of its
 * own calls. A marquee: a playground with no guess.
 */
export const wireRoomFigure = figure(['senses'], (ctx, t) => {
  const runs = BATS.map((b) => flights(b.senses));
  /** How far each bat has got: 0 to 1 over its 20 flights, the first of them slow. */
  const best = [0, 0, 0, 0];
  let who = 0;
  let at = 0.17;
  const flown = (p: number) => (p >= 1 ? 20 : p < SLOW ? 0 : Math.min(19, 1 + Math.floor(((p - SLOW) / (1 - SLOW)) * 19)));
  const along = (p: number) => (p < SLOW ? p / SLOW : (((p - SLOW) / (1 - SLOW)) * 19) % 1);
  const counts = () => runs.map((flights, i) => ({ flights, flown: i === who ? flown(at) : best[i] >= 1 ? 20 : 0 }));

  const art: Stage = stage(W, H, (c) => {
    const s = BATS[who].senses;
    paintRoom(c, art, { flights: runs[who], k: flown(at), x: X0 + along(at) * (X1 - X0), calls: !s.mouth, hears: !s.ears, who });
    paintRecord(c, art, counts(), who);
  });
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  const say = () => {
    if (at < SLOW) {
      return [
        'Each call (violet) meets the wires, and each wire it meets sends back an echo (teal). The bat hears them and steers for a gap.',
        'Nothing has changed. The calls go out, the echoes come back, and the bat steers by them, eyes covered.',
        'The bat still calls and the echoes still come back, but it cannot hear them. It flies straight on.',
        'No calls, so no echoes. The bat’s ears are open, but they tell it nothing about the wires, and it flies straight on.',
      ][who];
    }
    const { flights: fl, flown: k } = counts()[who];
    const n = fl.slice(0, k).reduce((a, q) => a + q.hits.filter((h) => h !== null).length, 0);
    if (at < 1) return `${n} wire${n === 1 ? '' : 's'} touched in ${k} flight${k === 1 ? '' : 's'} so far.`;
    const left = BATS.filter((_, i) => i && best[i] < 1).map((b) => b.note);
    return `${BATS[who].note[0].toUpperCase()}${BATS[who].note.slice(1)}: ${n} wires touched in 20 flights through three rows. ${left.length
      ? `Next, try ${left.join(' or ')}.`
      : 'Only the bats that can both call and hear get through, so they must be hearing echoes of their own calls.'}`;
  };

  /** A head in the record can be tapped as well as its pill. */
  const tap = (i: number) => {
    const r = svg('rect', { x: i * 98 + 6, y: ROOM + 4, width: 94, height: H - ROOM - 8, fill: 'transparent', style: 'cursor:pointer' });
    r.addEventListener('click', () => { if (i !== who) bats.set(i); });
    return r;
  };

  const paint = () => {
    const k = flown(at);
    redraw(g,
      words(12, 24, k >= 20 ? 'All 20 flights' : `Flight ${k + 1} of 20`, { as: 'title' }),
      span(338, 150, 338, 210, PALE),
      words(345, 184, '30 cm', { as: 'note', color: PALE }),
      ...counts().flatMap((c, i) => {
        const x = 53 + i * 98;
        const n = c.flights.slice(0, c.flown).reduce((a, q) => a + q.hits.filter((h) => h !== null).length, 0);
        return [
          words(x, ROOM + 74, BATS[i].note, { as: i === who ? 'name' : 'note', anchor: 'middle', edge: 'none', color: i === who ? CREAM : PALE }),
          words(x, ROOM + 111, c.flown ? `${n} touched` : 'not flown', { as: c.flown ? 'name' : 'note', anchor: 'middle', edge: 'none', color: !c.flown ? PALE : n ? NIGHT.hit : CREAM }),
          tap(i),
        ];
      }),
    );
    art.paint();
    f.readout.textContent = say();
  };

  const run = slider('Flights', 0, 1, 0.001, at, (v) => (flown(v) >= 20 ? 'all 20' : `${flown(v) + 1} of 20`), (v) => {
    at = v;
    best[who] = Math.max(best[who], v);
    paint();
    if (best.slice(1).every((b) => b >= 1)) t.done();
  }, 'call');
  const play = player(run, ctx, { seconds: 15 });
  const bats = pills('Take away', { options: BATS.map((b) => b.name), value: 0, color: COL.call, onInput: (i) => {
    who = i;
    play.pause();
    run.set(0);
    play.play();
  } });
  f.controls.append(bats.node, play.node, run.node);
  paint();
  return f.node;
});

// ---- A call and its echo (still) ------------------------------------------------------------------

/**
 * What the reader should be able to work out: an echo is faint because nearly
 * all of the call goes past the wire, and the little that bounces spreads out
 * again on its way back.
 */
export const darkEchoStill = () => {
  const s = LOOK.still(W, 222, LOOK.dusk);
  const [bx, wx, y] = [62, 292, 104];
  s.svg.append(
    // The call: one wavefront, drawn at five moments, wider and weaker each time, and on past the wire.
    ...[34, 82, 134, 186].map((r, i) => front(bx, y, r, NIGHT.call, 1.5 - i * 0.22, 0, 0.66 - i * 0.1, 1)),
    ...[286, 322].map((r, i) => front(bx, y, r, NIGHT.call, 0.75 - i * 0.2, 0, 0.23, 1)),
    // What comes back, from the wire alone.
    ...[24, 56, 92, 132].map((r, i) => front(wx, y, r, NIGHT.echo, 1.05 - i * 0.24, Math.PI, 0.5, 0)),
    glowDot(wx, y, 3.4, NIGHT.echo),
    batAbove(bx - 14, y, 1.05),
    LOOK.cream(58, 27, 'the call goes out', { color: NIGHT.call }),
    ...LOOK.tag([wx, y - 6], [wx + 8, 27], 'a wire', ['about 1 mm thick'], { dusk: true, anchor: 'middle' }).slice(3),
    svg('path', { d: `M${wx},${y - 10} V48`, stroke: LOOK.color.cream, 'stroke-width': 1.3, opacity: 0.8 }),
    LOOK.cream(wx - 100, 184, 'a faint echo comes back', { color: NIGHT.echo, anchor: 'middle' }),
    LOOK.pale(200, 208, 'Most of the call passes the wire by.', { anchor: 'middle' }),
  );
  return { node: s.node };
};

export const FIGS: Record<string, FigureFactory> = {
  'wire-room': wireRoomFigure,
  'dark-echo': darkEchoStill,
  'echo-flight': echoFlightFigure,
};
