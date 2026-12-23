// The system diagrams (models/sysdiagram) in this course's colours, and the
// pieces most figures share: a live diagram in a figure frame, running in
// slow motion so the requests can be followed, with a readout of how the
// requests are doing.

import { svg } from 'didactics/dom';
import type { FigureContext } from 'didactics/figure';
import { System, type Stats, type SystemSpec } from 'sysdiagram/model';
import { systemView, type DiagramColors, type Group, type SystemView, type ViewOptions } from 'sysdiagram/view';
import type { SequenceColors } from 'sysdiagram/sequence';
import { duration, round } from 'sysdiagram/numbers';
import { animate, COL } from './kit';
import { LIT, LOOK, TONE } from './look';

export { System } from 'sysdiagram/model';
export type { PartSpec, LinkSpec, Part, Policy, Stats } from 'sysdiagram/model';

/** What each kind of machine is made of: stored data, a cache, a leader. The rest are slate. */
const MADE_OF = { data: '#8b7cc4', cache: '#4fb0b6', leader: '#b568a2', queue: '#8d8a7c' } as const;
const FILL = { cache: MADE_OF.cache, master: MADE_OF.leader, db: MADE_OF.data, replica: MADE_OF.data, shard: MADE_OF.data, store: MADE_OF.data, queue: MADE_OF.queue };

/** Diagrams on paper: blue requests, green answers, red failures, amber load. */
export const DIAGRAM: DiagramColors = {
  ink: TONE.ink, soft: TONE.soft, paper: '#dfe8ef',
  request: COL.request, answer: COL.answer, error: COL.error, busy: COL.busy, fill: FILL,
};

/** The same at night, for a system that is running. */
export const NIGHT: DiagramColors = {
  dark: true, ink: TONE.cream, soft: TONE.pale, paper: '#22324c',
  request: LIT.request, answer: LIT.answer, error: LIT.error, busy: LIT.busy, fill: FILL,
};

/** Message timelines, on paper. */
export const SEQUENCE: SequenceColors = { ink: TONE.ink, soft: TONE.soft, error: COL.error, paper: '#dfe8ef' };

export interface LiveDiagram {
  f: ReturnType<typeof LOOK.frame>;
  sys: System;
  view: SystemView;
  /** Build the system again from a new spec (a slider that changes its shape), keeping the frame. */
  rebuild: (spec: SystemSpec) => void;
  /** Run the clock on `ms` unseen, so the queues and the numbers settle after a slider moves. */
  skip: (ms: number) => void;
}

export interface LiveOptions extends Omit<ViewOptions, 'colors'> {
  /** Drawing size. Draw 400 wide: wider makes the words too small on a phone. */
  w: number;
  h: number;
  /** Lines of readout. Default 3. */
  lines?: number;
  /** Milliseconds of the system's clock per second on screen. Leave it out: the view works out the pace at which requests read as moving. */
  speed?: number;
  /** Keep each link's own delay. Left out, delays are shared out by the length of the roads, their mean unchanged, so every request travels at one speed. */
  exact?: boolean;
  /** Milliseconds run before the first drawing and after each rebuild, so the numbers start settled. Default 0. */
  warm?: number;
  /** Called with each new system before it runs: hang its hooks here. */
  onBuild?: (sys: System) => void;
  /** Called each frame, after the step; write the readout here. */
  onFrame?: (sys: System) => void;
  /** Groups behind the parts. */
  groups?: Group[];
  /** Draw it on the light ground. A running system stands on the dark one. */
  day?: boolean;
}

/** A live system diagram in a figure frame, stepping while on screen. */
export function liveDiagram(ctx: FigureContext, spec: SystemSpec, o: LiveOptions): LiveDiagram {
  const f = LOOK.frame(o.w, o.h, o.lines ?? 3, o.day ? LOOK.paper : LOOK.dusk);
  const layer = svg('g', {});
  f.svg.append(layer);
  const make = (s: SystemSpec) => {
    layer.replaceChildren();
    const sys = new System(s);
    o.onBuild?.(sys);
    const view = systemView(sys, layer, { ...o, colors: o.day ? DIAGRAM : NIGHT });
    if (!o.exact) view.level();
    if (o.warm) sys.run(o.warm);
    view.draw();
    return { sys, view };
  };
  const out: LiveDiagram = {
    f, ...make(spec),
    rebuild: (s) => void Object.assign(out, make(s)),
    skip: (ms) => { out.sys.run(ms); out.view.draw(); },
  };
  // One loop for the figure's life, stepping whichever system it holds now.
  animate(f.svg, ctx, (dt) => {
    out.sys.run(dt * (o.speed ?? out.view.pace));
    out.view.draw();
    o.onFrame?.(out.sys);
  });
  return out;
}

/** "120 a second answered, median 24 ms, 99th 180 ms, 3% failed." */
export function statsLine(s: Stats): string {
  if (!s.count) return 'Waiting for the first answers.';
  const parts = [`${round(s.goodput, 2)} answered a second`];
  if (Number.isFinite(s.p50)) parts.push(`median ${duration(s.p50)}`, `99th percentile ${duration(s.p99)}`);
  parts.push(s.errors > 0 ? `${Math.round(s.errors * 100)}% failed` : 'none failed');
  return `${parts.join(', ')}.`;
}
