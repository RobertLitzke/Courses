// A message timeline: one lane per node, time running down the page, and
// each message an arrow from its sender's lane at the time it left to its
// receiver's lane at the time it arrived; while it is on its way a mark the
// size of a system diagram's runs at the head of its line. A message lost on the way stops
// half way with a cross. Marks note what a node did at a moment (became
// leader, wrote to disk, committed). Draw it up to a moment `now` to play a
// protocol out step by step (Lamport clocks, two-phase commit, Paxos, Raft,
// a quorum read). The course works out the messages; this only draws them.

import { svg } from 'didactics/dom';
import { readable } from '../../diagram-art/src/tone';
import { TRAIL, traffic, type Mover } from '../../diagram-art/src/traffic';
import { text } from './view';

export interface Lane {
  id: string;
  /** Its name; what follows a line break stands under it in the quiet voice. */
  label: string;
  /** Drawn faded from this time on: the node has failed. */
  downFrom?: number;
  downTo?: number;
}

export interface Message {
  from: string;
  to: string;
  send: number;
  arrive: number;
  label?: string;
  /** A colour from the course's palette; default ink. */
  color?: string;
  /** Where its label sits along it, 0 at the sender to 1; default half way. Move it off another line. */
  at?: number;
  /** Lost on the way: drawn to its middle, then a cross. */
  lost?: boolean;
  /** The width of its line. Default 2; less for what is only background. */
  wide?: number;
}

export interface Mark {
  lane: string;
  at: number;
  /** What it did; a line break starts another line. */
  text: string;
  color?: string;
  /** Which side of the lane its words stand on; default right, and left of the last lane. */
  side?: 'left' | 'right';
  /** How far its words stand below their line, units: about 10 clears a message arriving, -7 one leaving. Default 0, and 9 on the last lane. */
  drop?: number;
}

export interface SequenceColors {
  ink: string;
  soft: string;
  error: string;
  /** The ground it stands on: words keep a thin edge of it where a line runs under them. */
  paper: string;
  dark?: boolean;
}

export interface SequenceOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  lanes: Lane[];
  /** The time at the bottom of the drawing; the top is 0. */
  tMax: number;
  colors: SequenceColors;
  /** Room at the top for lane names. Default 30, or 44 when a name has a second line. */
  head?: number;
}

export interface SequenceView {
  node: SVGGElement;
  /** Redraw showing what has happened by `now`. */
  draw: (messages: readonly Message[], marks: readonly Mark[], now: number) => void;
  laneX: (id: string) => number;
  timeY: (t: number) => number;
}

/** Where a message is at time `now`: the fraction of its way it has gone (0 before it leaves, 1 once arrived; a lost one stops at a half). */
export function progress(m: Message, now: number): number {
  if (now <= m.send) return 0;
  const f = m.arrive > m.send ? (now - m.send) / (m.arrive - m.send) : 1;
  return Math.min(m.lost ? 0.5 : 1, f);
}

export function sequenceView(into: SVGElement, o: SequenceOptions): SequenceView {
  const head = o.head ?? (o.lanes.some((l) => l.label.includes('\n')) ? 44 : 30);
  const C = o.colors;
  /** A colour dark (or light) enough for words here. */
  const word = (c: string) => readable(c, [C.paper], C.ink);
  const node = svg('g', { class: 'sequence' }) as SVGGElement;
  into.append(node);
  const n = o.lanes.length;
  const laneX = (id: string) => {
    const i = o.lanes.findIndex((l) => l.id === id);
    return o.x + ((i + 0.5) * o.w) / n;
  };
  const timeY = (t: number) => o.y + head + (Math.max(0, Math.min(t, o.tMax)) / o.tMax) * (o.h - head - 4);
  const lanesG = svg('g', {});
  for (const l of o.lanes) {
    const x = laneX(l.id);
    const [name, under] = l.label.split('\n');
    lanesG.append(text(x, o.y + 14, name, { anchor: 'middle', fill: C.ink, bold: true }));
    if (under) lanesG.append(text(x, o.y + 28, under, { anchor: 'middle', fill: C.soft }));
    lanesG.append(svg('path', { d: `M${x - 9},${o.y + head - 3}h18 M${x},${o.y + head - 3}V${o.y + o.h}`, stroke: C.ink, 'stroke-opacity': 0.55, 'stroke-width': 1.3 }));
  }
  const live = svg('g', {});
  const over = svg('g', {});
  // What is on its way keeps its element from frame to frame, so it glides.
  const moving = traffic({ edge: C.dark ? '#0f1830' : '#ffffff', glow: C.dark });
  node.append(lanesG, live, moving.node, over);

  function draw(messages: readonly Message[], marks: readonly Mark[], now: number) {
    const names: SVGElement[] = [];
    const heads: SVGElement[] = [];
    const going: Mover[] = [];
    live.replaceChildren(svg('line', { x1: o.x, y1: timeY(now), x2: o.x + o.w, y2: timeY(now), stroke: C.soft, 'stroke-width': 1, 'stroke-dasharray': '3 4' }));
    // A node that is down, as far as time has come.
    for (const l of o.lanes) {
      if (l.downFrom === undefined || l.downFrom > now) continue;
      const [x, y1, y2] = [laneX(l.id), timeY(l.downFrom), timeY(Math.min(now, l.downTo ?? o.tMax))];
      live.append(svg('rect', { x: x - 6, y: y1, width: 12, height: Math.max(0, y2 - y1), fill: C.error, opacity: 0.28 }), svg('path', { d: `M${x - 5},${y1 - 5}l10,10m0,-10l-10,10`, stroke: C.error, 'stroke-width': 2.4 }));
    }
    for (const m of messages) {
      const f = progress(m, now);
      if (f <= 0) continue;
      const [x0, y0, x1, y1] = [laneX(m.from), timeY(m.send), laneX(m.to), timeY(m.arrive)];
      const [x, y] = [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
      const col = m.color ?? C.ink;
      const a = Math.atan2(y1 - y0, x1 - x0);
      live.append(svg('line', { x1: x0, y1: y0, x2: x, y2: y, stroke: col, 'stroke-width': m.wide ?? 2 }));
      if (f >= 1) {
        const k = (m.wide ?? 2) < 1.6 ? 7 : 9;
        heads.push(svg('path', { d: `M${x1},${y1} L${x1 - k * Math.cos(a - 0.42)},${y1 - k * Math.sin(a - 0.42)} L${x1 - k * Math.cos(a + 0.42)},${y1 - k * Math.sin(a + 0.42)} Z`, fill: col }));
      } else if (m.lost && f >= 0.5) heads.push(svg('path', { d: `M${x - 5},${y - 5} l10,10 m0,-10 l-10,10`, stroke: C.error, 'stroke-width': 2.6 }));
      else going.push({ key: `${m.from} ${m.to} ${m.send}`, x, y, angle: (a * 180) / Math.PI, color: col, trail: Math.min(TRAIL, Math.hypot(x - x0, y - y0)) });
      const at = m.at ?? (m.lost ? 0.25 : 0.5);
      if (m.label && f > 0.3) names.push(text(x0 + (x1 - x0) * at, y0 + (y1 - y0) * at - 5, m.label, { anchor: 'middle', fill: word(col), edge: C.paper }));
    }
    for (const k of marks) {
      if (k.at > now) continue;
      const [x, y, col] = [laneX(k.lane), timeY(k.at), k.color ?? C.ink];
      // The last lane has no room to its right.
      const last = k.lane === o.lanes[n - 1].id && n > 1;
      const left = k.side ? k.side === 'left' : last;
      heads.push(svg('circle', { cx: x, cy: y, r: 4.4, fill: col, stroke: C.dark ? '#0f1830' : '#ffffff', 'stroke-width': 1.3 }));
      k.text.split('\n').forEach((s, i) => names.push(text(x + (left ? -8 : 8), y + 4 + (k.drop ?? (last ? 9 : 0)) + i * 14, s, { anchor: left ? 'end' : 'start', fill: word(col), bold: true, edge: C.paper })));
    }
    moving.draw(going);
    // Lines run under the words: a band of the ground parts them.
    for (const t of names) t.setAttribute('stroke-width', '4.5');
    over.replaceChildren(...heads, ...names);
  }

  return { node, draw, laneX, timeY };
}
