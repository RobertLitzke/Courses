// How a message timeline plays. Played at an even rate, a 10 ms hop shoots
// past, a 40 ms one crawls and a 200 ms wait stands still, all in one figure.
// Here the clock's rate follows what is on its way, so that messages cross at
// about the pace of every other mark in the course (PACE), and a wait with
// nothing on its way lasts at most QUIET seconds. The drawing stays to scale:
// only how fast time runs down it changes.

import { el } from 'didactics/dom';
import type { Message } from 'sysdiagram/sequence';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { player, type FigureContext, type Player, type Slider } from './kit';

/** The longest a wait lasts, s. */
export const QUIET = 0.7;

export interface Timeline {
  messages: readonly Message[];
  lanes: readonly { id: string }[];
  tMax: number;
  /** The drawing's width across all its lanes, and its height from the top of time to the bottom. */
  w: number;
  h: number;
}

/** When each moment of the timeline is played: [time in the drawing, seconds since Play], both rising. */
export function tempo(s: Timeline): [at: number, sec: number][] {
  const lane = (id: string) => s.lanes.findIndex((l) => l.id === id);
  const speed = (m: Message) => Math.hypot(((lane(m.to) - lane(m.from)) * s.w) / s.lanes.length, ((m.arrive - m.send) * s.h) / s.tMax) / Math.max(1e-6, m.arrive - m.send);
  const middle = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1] ?? 1;
  const all = s.messages.filter((m) => m.send < s.tMax);
  const usual = middle(all.map(speed));
  // Runs of messages that overlap in time share one rate, so no mark changes speed on its way. One that takes far longer than the rest (a long lag) does not hold a run together.
  const runs: { from: number; to: number; v: number[] }[] = [];
  for (const m of all.filter((x) => speed(x) > usual / 4).sort((a, b) => a.send - b.send)) {
    const to = Math.min(s.tMax, m.lost ? (m.send + m.arrive) / 2 : m.arrive);
    const last = runs[runs.length - 1];
    if (last && m.send < last.to) {
      last.to = Math.max(last.to, to);
      last.v.push(speed(m));
    } else runs.push({ from: m.send, to, v: [speed(m)] });
  }
  const out: [number, number][] = [[0, 0]];
  const on = (at: number, per: number, most = Infinity) => {
    const [a, sec] = out[out.length - 1];
    if (at > a) out.push([at, sec + Math.min(most, (at - a) * per)]);
  };
  const usually = usual / PACE;
  for (const r of runs) {
    on(r.from, usually, QUIET);
    // Messages that share the clock share the difference: the longest goes up to half as fast again as the pace, and the shortest is held back no more than it must be.
    const [slow, fast] = [Math.min(...r.v), Math.max(...r.v)];
    on(r.to, fast / Math.min(1.5, Math.sqrt(fast / slow)) / PACE);
  }
  on(s.tMax, usually, QUIET);
  return out;
}

/** The value at `x` of the line through `pts`, read from column `a` to column `b`. */
const read = (pts: readonly (readonly [number, number])[], x: number, a: 0 | 1): number => {
  const b = 1 - a as 0 | 1;
  const i = Math.max(1, pts.findIndex((p) => p[a] >= x));
  const [p, q] = [pts[i - 1], pts[Math.min(pts.length - 1, i)]];
  return q[a] === p[a] ? q[b] : p[b] + ((q[b] - p[b]) * Math.min(1, Math.max(0, (x - p[a]) / (q[a] - p[a]))));
};

/** A Play button for the time slider of a message timeline: `now()` is the timeline as it stands, asked again at every Play. Put `row` in the controls: the button and the slider, side by side. */
export function timelinePlayer(time: Slider, ctx: FigureContext, now: () => Timeline): Player & { row: HTMLElement } {
  // The kit's player walks an even slider of its own, in seconds; each step of it sets the time.
  const input = el('input', { type: 'range', min: 0, max: 1, step: 'any', value: 0 }) as HTMLInputElement;
  const o = { seconds: 1 };
  let pts: [number, number][] = [];
  let driving = false;
  const inner = player({ node: el('span'), input, value: () => Number(input.value), set: () => {} }, ctx, o);
  /** Stand where the time slider stands. */
  const stand = () => {
    pts = tempo(now());
    // In whole milliseconds: a slider hands back a long fraction slightly changed, and the end would never quite be reached.
    pts[pts.length - 1][1] = Math.round(pts[pts.length - 1][1] * 1000) / 1000;
    o.seconds = pts[pts.length - 1][1];
    input.max = String(o.seconds);
    const at = Number(time.input.value);
    input.value = String(at >= Number(time.input.max) ? o.seconds : read(pts, at, 0));
  };
  input.addEventListener('input', () => {
    if (driving) return;
    driving = true;
    time.input.value = Number(input.value) >= o.seconds ? time.input.max : String(read(pts, Number(input.value), 1));
    time.input.dispatchEvent(new Event('input'));
    driving = false;
  });
  // Moved by hand: stop there, and offer to go on from there.
  time.input.addEventListener('input', () => {
    if (driving) return;
    driving = true;
    stand();
    input.dispatchEvent(new Event('input'));
    driving = false;
  });
  inner.node.addEventListener('click', () => { if (!inner.playing()) stand(); }, true);
  const lock = () => { input.disabled = time.input.disabled; };
  new MutationObserver(lock).observe(time.input, { attributes: true, attributeFilter: ['disabled'] });
  lock();
  stand();
  driving = true;
  input.dispatchEvent(new Event('input'));
  driving = false;
  return { ...inner, play: () => { if (!inner.playing()) stand(); inner.play(); }, row: el('div.fig-run', {}, inner.node, time.node) };
}
