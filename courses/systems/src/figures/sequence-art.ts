// A message timeline that a reader plays: a time slider, a Play button and a
// line of story for each moment (how fast it plays: tempo-art.ts). The script (who sends what, and when) is
// worked out again whenever a choice changes. It opens at `start`, by default
// the end, so the whole exchange can be read before it is played.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { sequenceView, type Lane, type Mark, type Message } from 'sysdiagram/sequence';
import { SEQUENCE } from './diagram';
import { deep, LOOK } from './look';
import { timelinePlayer } from './tempo-art';
import { COL, slider, type FigureContext, type Player, type Slider } from './kit';

export interface Script {
  lanes: Lane[];
  messages: Message[];
  marks: Mark[];
  /** The time at the bottom of the drawing. */
  tMax: number;
  /** What the readout says from each moment on (the first from 0). */
  story: { at: number; text: string }[];
}

/** The story line in force at `now`. */
export function narration(story: Script['story'], now: number): string {
  let out = story[0]?.text ?? '';
  for (const s of story) if (s.at <= now) out = s.text;
  return out;
}

export interface SeqFigure {
  f: ReturnType<typeof LOOK.frame>;
  time: Slider;
  play: Player;
  /** Work the script out again (after a choice changed) and redraw. At the end of the old one it stays at the end of the new. */
  redo: () => void;
  now: () => number;
  script: () => Script;
}

export interface SeqOptions {
  /** Height, units; it is 400 wide. */
  h: number;
  lines?: number;
  script: () => Script;
  /** The moment it opens at. Default the end. */
  start?: number;
  /** Called after every redraw. */
  onTime?: (now: number, s: Script) => void;
  /** Drawn over the timeline: a line where the network splits, say. */
  over?: (now: number, view: ReturnType<typeof sequenceView>, s: Script) => SVGElement[];
}

export function seqFigure(ctx: FigureContext, o: SeqOptions): SeqFigure {
  const f = LOOK.frame(400, o.h, o.lines ?? 3);
  const layer = svg('g');
  const top = svg('g');
  f.svg.append(layer, top);
  // Words on a message that crosses a lane stand between two lanes, not on one.
  const script = (): Script => {
    const r = o.script();
    const place = (id: string) => r.lanes.findIndex((l) => l.id === id);
    return { ...r, messages: r.messages.map((m) => {
      const span = Math.abs(place(m.from) - place(m.to));
      return m.at !== undefined || m.lost || span % 2 ? m : { ...m, at: 0.5 - 0.5 / span };
    }) };
  };
  let s = script();
  let now = o.start ?? s.tMax;
  const build = () => {
    layer.replaceChildren();
    return sequenceView(layer, { x: 2, y: 4, w: 396, h: o.h - 8, lanes: s.lanes, tMax: s.tMax, colors: SEQUENCE });
  };
  let view = build();
  const paint = () => {
    view.draw(s.messages, s.marks, now);
    if (o.over) top.replaceChildren(...o.over(now, view, s));
    f.readout.textContent = narration(s.story, now);
    o.onTime?.(now, s);
  };
  // Fine steps, so that what moves glides.
  const time = slider('Time', 0, s.tMax, s.tMax > 250 ? 0.1 : 0.05, now, (v) => `${Math.round(v)} ms`, (v) => {
    now = v;
    paint();
  }, 'clock');
  const play = timelinePlayer(time, ctx, () => ({ ...s, w: 396, h: o.h - 42 }));
  f.controls.append(play.row);
  paint();
  return {
    f, time, play,
    redo: () => {
      const end = now >= s.tMax;
      s = script();
      view = build();
      time.input.max = String(s.tMax);
      time.set(end ? s.tMax : Math.min(now, s.tMax));
    },
    now: () => now,
    script: () => s,
  };
}

/** Something standing in line at a lane until its turn, in the color of waiting, as far as `now`: a delay drawn as a wait, not as a message that crawls. */
export function waits(view: ReturnType<typeof sequenceView>, lane: string, from: number, to: number, now: number, words: string, side: 'left' | 'right'): SVGElement[] {
  if (now <= from || to <= from) return [];
  const [x, y0, y1] = [view.laneX(lane), view.timeY(from), view.timeY(Math.min(now, to))];
  const left = side === 'left';
  return [
    line(x, y0, x, now < to ? y1 : y1 - 4, COL.busy, 7),
    ...(y1 - y0 > 34 ? [LOOK.ink(x + (left ? -10 : 10), y0 + 22, words, { anchor: left ? 'end' : 'start', color: deep('busy'), edge: SEQUENCE.paper })] : []),
  ];
}

/** A message from `from` to `to`, leaving at `send` and taking `ms`. `at` moves its words along it. */
export const msg = (from: string, to: string, send: number, ms: number, text: string, color: string = COL.ink, lost = false, at?: number): Message =>
  ({ from, to, send, arrive: send + ms, label: text, color, lost, ...(at === undefined ? {} : { at }) });
