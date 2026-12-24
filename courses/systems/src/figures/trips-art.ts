// Things sent along roads by a figure's own story, where there is no System
// (diagram.ts) to send them: a message leaves, travels at the pace of every
// other mark in the course, and does something when it lands. Also the dark
// roads and machines of the night drawings, for those figures.

import { svg } from 'didactics/dom';
import { block, type Block } from 'sysdiagram/block';
import type { Kind } from 'sysdiagram/model';
import { along, length, type Pt } from 'sysdiagram/route';
import { PACE, traffic, TRAIL } from '../../../../models/diagram-art/src/traffic';
import { stir } from '../../../../models/diagram-art/src/stage';
import type { FigureContext } from './kit';
import { NIGHT } from './diagram';
import { LIT } from './look';

interface Trip { road: readonly Pt[]; gone: number; long: number; color: string; cross: boolean; then?: () => void }

export interface Trips {
  node: SVGGElement;
  /** Set something off along `road`. */
  send: (road: readonly Pt[], color: string, then?: () => void, o?: { cross?: boolean }) => void;
  /** Move everything on by `dt` seconds. What lands calls its `then`. With `draw` false, unseen. */
  step: (dt: number, draw?: boolean) => void;
  clear: () => void;
  /** How many are on the road. */
  count: () => number;
}

/** A layer of messages that travel at the course's one speed. `day` for the light ground. */
export function trips(o: { day?: boolean; k?: number; pace?: number } = {}): Trips {
  const marks = traffic({ edge: o.day ? '#ffffff' : '#0f1830', glow: !o.day });
  let all: Trip[] = [];
  const paint = () => marks.draw(all.map((t) => {
    const p = along(t.road, t.gone / t.long);
    return { key: t, x: p.x, y: p.y, angle: p.angle, color: t.color, trail: Math.min(TRAIL, p.run), cross: t.cross, k: o.k };
  }));
  return {
    node: marks.node,
    send: (road, color, then, s = {}) => { all.push({ road, gone: 0, long: length(road), color, cross: !!s.cross, then }); },
    step: (dt, draw = true) => {
      for (const t of all) t.gone += dt * (o.pace ?? PACE);
      const landed = all.filter((t) => t.gone >= t.long);
      all = all.filter((t) => t.gone < t.long);
      for (const t of landed) t.then?.();
      if (draw) paint();
    },
    clear: () => { all = []; paint(); },
    count: () => all.length,
  };
}

/** `stir`, but at full speed until its last half second: `stir` alone slows down over more than half its time, and slow marks do not read as motion. */
export function drive(node: Element, ctx: FigureContext, tick: (dt: number) => void, seconds: number): { wake: () => boolean } {
  let left = seconds;
  let last = 0;
  const live = stir(node, ctx, () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    left = Math.max(0, left - dt);
    tick(dt * Math.min(1, left / 0.5));
  }, seconds);
  return { wake: () => { left = seconds; return live.wake(); } };
}

/** Dark roads that run into each other where they meet, `wide` across. */
export function roads(paths: readonly (readonly Pt[])[], wide = 22): SVGElement {
  const lay = (stroke: string, w: number, more: Record<string, number> = {}) => paths.map((p) => svg('path', { d: `M${p.map((q) => q.join(',')).join('L')}`, fill: 'none', stroke, 'stroke-width': w, 'stroke-linejoin': 'miter', ...more }));
  return svg('g', {}, ...lay(NIGHT.ink, wide + 2.6, { 'stroke-opacity': 0.13 }), ...lay('#131d33', wide));
}

/** A machine on the dark ground with its middle at (x, y), and a red cross to show when it is down. */
export function engine(kind: Kind, x: number, y: number, o: { w?: number; h?: number; windows?: number; fill?: string } = {}): Block & { up: (yes: boolean) => void; whole: SVGGElement } {
  const [w, h] = [o.w ?? 46, o.h ?? 30];
  const b = block(kind, w, h, o.windows ?? 0, NIGHT, o.fill ?? NIGHT.fill?.[kind]);
  const cross = svg('path', { d: `M${-w / 2 + 3},${-h / 2}L${w / 2 - 3},${h / 2}M${w / 2 - 3},${-h / 2}L${-w / 2 + 3},${h / 2}`, stroke: LIT.error, 'stroke-width': 3.2, 'stroke-linecap': 'round', display: 'none' });
  const whole = svg('g', { transform: `translate(${x} ${y})` }, b.node, cross) as SVGGElement;
  return { ...b, whole, up: (yes) => { b.node.setAttribute('opacity', yes ? '1' : '0.42'); cross.setAttribute('display', yes ? 'none' : ''); } };
}
