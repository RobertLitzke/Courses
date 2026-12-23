// A message timeline that a reader plays: a time slider, a Play button and a
// line of story for each moment. The script (who sends what, and when) is
// worked out again whenever a choice changes. It opens at `start`, by default
// the end, so the whole exchange can be read before it is played.

import { svg } from 'didactics/dom';
import { sequenceView, type Lane, type Mark, type Message } from 'sysdiagram/sequence';
import { SEQUENCE } from './diagram';
import { LOOK } from './look';
import { COL, player, slider, type FigureContext, type Player, type Slider } from './kit';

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
  /** Seconds for Play to run from top to bottom: a message should cross in half a second to a second. Default 10. */
  seconds?: number;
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
  const time = slider('Time', 0, s.tMax, s.tMax > 250 ? 0.5 : 0.05, now, (v) => `${Math.round(v)} ms`, (v) => {
    now = v;
    paint();
  }, 'clock');
  const play = player(time, ctx, { seconds: o.seconds ?? 10 });
  f.controls.append(play.node, time.node);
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

/** A message from `from` to `to`, leaving at `send` and taking `ms`. `at` moves its words along it. */
export const msg = (from: string, to: string, send: number, ms: number, text: string, color: string = COL.ink, lost = false, at?: number): Message =>
  ({ from, to, send, arrive: send + ms, label: text, color, lost, ...(at === undefined ? {} : { at }) });
