// Drawing a running System (model.ts) in an SVG. A machine is a block with a
// window for each request it works on at once, lit while it works (block.ts);
// a request is a pointed mark big enough to follow, going out on one side of
// the road and coming back answered on the other (route.ts); what waits
// stands in rows beside the road at the machine's door, so a queue is a crowd
// that can be counted. A failed part goes dark and is crossed; a cut road is
// dashed and crossed. Tapping a part or a road can fail it and bring it back.
// The colours come from the course, so they keep their meaning there.

import { svg } from 'didactics/dom';
import type { FigureContext } from 'didactics/figure';
import { animate } from 'didactics/figure';
import { readable } from '../../diagram-art/src/tone';
import { PACE, TRAIL, traffic } from '../../diagram-art/src/traffic';
import { words, type Voice } from '../../diagram-art/src/type';
import { block, type Block, type Skin } from './block';
import type { Kind, Link, Part, System } from './model';
import { along, lane, length, road, type Pt } from './route';

export interface DiagramColors extends Skin {
  /** Words and outlines, and quieter words. */
  ink: string;
  soft: string;
  /** The ground the drawing stands on. */
  paper: string;
  /** A request on its way. */
  request: string;
  /** A good answer coming back. */
  answer: string;
  /** A failure: an error coming back, a failed part's cross, a full queue. */
  error: string;
  /** How busy a part is, and its queue. */
  busy: string;
  /** What a kind of machine is made of, when not steel. */
  fill?: Partial<Record<Kind, string>>;
}

/** A box drawn behind some parts: a datacentre, a region, a rack, a shard group. */
export interface Group {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
}

/** Which side of a part its name stands on. */
export type Side = 'below' | 'above' | 'left' | 'right';
/** A line under a name, in the quiet voice or a colour of its own; a line break starts another. */
export type Sub = string | { text: string; color: string } | undefined;

export interface ViewOptions {
  colors: DiagramColors;
  /** A machine's front, drawing units. Default 46 by 30; a part's own `w` and `h` win. */
  boxW?: number;
  boxH?: number;
  groups?: Group[];
  /** Where a part's name goes. Default below. */
  names?: Side | ((p: Part) => Side);
  /** What a tap does: fail a part (and bring it back), cut a link (and mend it), both, or nothing (default). */
  tap?: 'parts' | 'links' | 'both' | 'none';
  /** Called after a tap changes something. */
  onTap?: (what: { part?: string; link?: [string, string]; up: boolean }) => void;
  /** Parts that can't be tapped (clients, say). */
  fixed?: readonly string[];
  /** A second line with a part's name, redrawn each frame (a count of keys, a version). */
  sub?: (p: Part) => Sub;
  /** Parts not built yet: an empty plot stands in their place, with no roads. The model should have them down. */
  absent?: (p: Part) => boolean;
  /** Show the windows at work and the queues. Default true. */
  load?: boolean;
  /** Write a queue's count over it, where the end of it is too near a road. Default past its end. */
  countOver?: boolean;
  /** Rows a queue stands in beside the road. Default 2. */
  rows?: number;
  /** Colour of a mark on the road, when it is not the request's, the answer's or the error's own (a write, say). */
  mark?: (w: { from: string; to: string; what: 'request' | 'answer' | 'error'; miss?: boolean; key: number }) => string | undefined;
  /** Most moving marks drawn at once; the rest are not drawn. Default 80. */
  maxDots?: number;
}

export interface SystemView {
  /** The group the diagram is drawn in. */
  node: SVGGElement;
  /** Redraw what changes: marks, windows, queues, failures. */
  draw: () => void;
  /** Milliseconds of the system's clock a second at which marks travel at the pace the eye reads as motion, about `PACE` units a second. */
  readonly pace: number;
  /** Set each link's delay in step with the length of its road, their mean unchanged, so every mark travels at one speed. For delays that are only the drawing's; call it before the system runs. */
  level: () => void;
  /** Where a part sits, for a course's own marks over the diagram. */
  at: (id: string) => { x: number; y: number };
}

/** How far each lane lies from the middle of its road. */
const LANE = 5.6;
/** The size of a place in a queue, and the step from one to the next. */
const PLACE = 7;
const STEP = 9.4;

/** Words in the diagram, in the quiet voice or, with `bold`, as a name. */
export function text(x: number, y: number, s: string, o: { anchor?: 'start' | 'middle' | 'end'; fill: string; bold?: boolean; edge?: string }): SVGElement {
  const as: Voice = o.bold ? 'name' : 'note';
  return words(x, y, s, { as, anchor: o.anchor, color: o.fill, edge: o.edge ?? 'none' });
}

/** A request on its way: 15 long and pointed where it goes (`angle` in degrees, 0 to the right). One turned away carries a cross. For a still; what moves is drawn by `traffic`. */
export function mark(x: number, y: number, angle: number, color: string, o: { edge: string; glow?: boolean; cross?: boolean; k?: number }): SVGElement {
  const d = 'M-7.5,-5H3L8.5,0L3,5H-7.5Z';
  const g = svg('g', { class: 'mark', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${o.k ?? 1})` });
  if (o.glow) g.append(svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 6, 'stroke-opacity': 0.24, 'stroke-linejoin': 'round' }));
  g.append(svg('path', { d, fill: color, stroke: o.edge, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
  if (o.cross) g.append(svg('path', { d: 'M-4.6,-2.6L1,2.6M1,-2.6L-4.6,2.6', stroke: o.edge, 'stroke-width': 1.6 }));
  return g;
}

/** Where a road turns by itself: near its start when it fans out from one part, near its end when it gathers into one, else half way. */
function turnOf(sys: System, l: Link, a: Part, b: Part, aw: number, bw: number): number | undefined {
  if (l.turn !== undefined) return l.turn;
  if (Math.abs(b.x - a.x) < (aw + bw) / 2) return undefined;
  const d = Math.sign(b.x - a.x);
  const [x0, x1] = [a.x + (d * aw) / 2, b.x - (d * bw) / 2];
  const near = Math.min(28, Math.abs(x1 - x0) / 2);
  const fans = sys.links.filter((m) => m.from === l.from).length > 1;
  const gathers = sys.links.filter((m) => m.to === l.to).length > 1;
  return (l.bend ?? 0) + (fans === gathers ? (x0 + x1) / 2 : fans ? x0 + d * near : x1 - d * near);
}

/**
 * Draws `sys` into `into` (an SVG, or a group in one). Call `draw()` after
 * each step of the model; `animateSystem` does both.
 */
export function systemView(sys: System, into: SVGElement, o: ViewOptions): SystemView {
  const C = o.colors;
  const tap = o.tap ?? 'none';
  const showLoad = o.load ?? true;
  const maxDots = o.maxDots ?? 80;
  const rows = o.rows ?? 2;
  const [red, amber] = [readable(C.error, [C.paper], C.ink), readable(C.busy, [C.paper], C.ink)];
  const root = svg('g', { class: 'sysdiagram' }) as SVGGElement;
  into.append(root);
  const size = (p: Part): [number, number] => [p.w ?? o.boxW ?? 46, p.h ?? o.boxH ?? 30];
  const box = (p: Part) => ({ x: p.x, y: p.y, w: size(p)[0], h: size(p)[1] });

  for (const g of o.groups ?? []) {
    root.append(
      svg('rect', { x: g.x, y: g.y, width: g.w, height: g.h, fill: g.color ?? C.ink, 'fill-opacity': 0.06, stroke: g.color ?? C.soft, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' }),
      text(g.x + 8, g.y + 15, g.label, { fill: g.color ? readable(g.color, [C.paper], C.ink) : C.soft }));
  }

  // Roads, under the parts: every edge, then every bed, so where two meet they run into each other.
  const path = (pts: readonly Pt[]) => `M${pts.map((p) => p.join(',')).join('L')}`;
  const roads = new Map<Link, { mid: Pt[]; out: Pt[]; back: Pt[]; g: SVGElement; bed: SVGElement[]; edge: SVGElement[]; cut: SVGElement }>();
  const [edges, beds, lines, hits] = [0, 1, 2, 3].map(() => svg('g', { fill: 'none', 'stroke-linejoin': 'miter' }));
  for (const l of sys.links) {
    const [a, b] = [sys.part(l.from), sys.part(l.to)];
    const mid = road(box(a), box(b), turnOf(sys, l, a, b, size(a)[0], size(b)[0]), l.via);
    const [out, back] = [lane(mid, LANE), lane(mid, -LANE).reverse()];
    const { angle } = along(mid, 1);
    const g = svg('g', {});
    const bed: SVGElement[] = [];
    const edge: SVGElement[] = [];
    if (C.dark) {
      const verge = svg('path', { d: path(mid), stroke: C.ink, 'stroke-opacity': 0.13, 'stroke-width': 25 });
      edges.append(verge);
      edge.push(verge);
      const lay = svg('path', { d: path(mid), stroke: '#131d33', 'stroke-width': 22.4 });
      beds.append(lay);
      bed.push(lay);
    } else {
      for (const w of [out, back]) {
        const thread = svg('path', { d: path(w), stroke: C.ink, 'stroke-opacity': 0.38, 'stroke-width': 1 });
        g.append(thread);
        bed.push(thread);
      }
    }
    // Which way it is asked.
    g.append(svg('path', { d: 'M-9,-3.4L-4,0L-9,3.4', transform: `translate(${lane(mid, LANE)[mid.length - 1].join(' ')}) rotate(${angle})`, stroke: C.ink, 'stroke-opacity': 0.55, 'stroke-width': 1.3 }));
    const c = along(mid, 0.5);
    const cut = svg('path', { d: `M${c.x - 7},${c.y - 7}l14,14m0,-14l-14,14`, stroke: red, 'stroke-width': 2.6, display: 'none' });
    lines.append(g);
    hits.append(cut);
    if (tap === 'links' || tap === 'both') {
      const hit = svg('path', { d: path(mid), stroke: 'transparent', 'stroke-width': 26, 'pointer-events': 'stroke', style: 'cursor:pointer', role: 'button', 'aria-label': `${a.label} to ${b.label}: tap to cut or mend` });
      hit.addEventListener('click', () => {
        sys.setLink(l.from, l.to, !l.up);
        o.onTap?.({ link: [l.from, l.to], up: l.up });
        draw();
      });
      hits.append(hit);
    }
    roads.set(l, { mid, out, back, g, bed, edge, cut });
  }
  root.append(edges, beds, lines);

  // Where each part's queue stands: beside the last stretch of the first road in, nearest the door first.
  const yards = new Map<string, { place: (i: number) => Pt; door: Pt; cols: number; tail: (n: number) => Pt; level: boolean; back: number }>();
  for (const [l, r] of roads) {
    if (yards.has(l.to)) continue;
    const [p, q] = r.mid.slice(-2);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const u: Pt = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const n: Pt = [u[1], -u[0]];
    // On a straight road the count needs room between the end of the line and the machine before it.
    const cols = Math.max(2, Math.floor((len - (r.mid.length > 2 ? 14 : o.countOver ? 4 : 38)) / STEP));
    const at = (c: number, k: number): Pt => [q[0] - u[0] * (8 + c * STEP) + n[0] * (18 + k * STEP), q[1] - u[1] * (8 + c * STEP) + n[1] * (18 + k * STEP)];
    yards.set(l.to, { cols, door: r.out[r.out.length - 1], place: (i) => at(Math.floor(i / rows), i % rows), tail: (k) => at(Math.ceil(k / rows), (rows - 1) / 2), level: Math.abs(u[0]) > 0.5, back: Math.sign(u[0]) || 1 });
  }

  const [crowds, partLayer, namesLayer] = [0, 1, 2].map(() => svg('g', {}));
  const ground = C.dark ? '#0f1830' : '#ffffff';
  const moving = traffic({ edge: ground, glow: C.dark });
  const waiting = traffic({ edge: 'none' });
  interface Drawn { b: Block; plot: SVGElement; name: SVGElement; g: SVGGElement; cross: SVGElement; sub: SVGElement; crowd: SVGGElement; lit: number[]; key: string; said: string; drop: boolean }
  const parts = new Map<string, Drawn>();
  for (const p of sys.parts.values()) {
    const [w, h] = size(p);
    const client = p.kind === 'client' || p.kind === 'user';
    const b = block(p.kind, w, h, showLoad && !client ? Math.min(24, p.servers) : 0, C, C.fill?.[p.kind]);
    const cross = svg('path', { d: `M${-w / 2 + 3},${-h / 2} L${w / 2 - 3},${h / 2} M${w / 2 - 3},${-h / 2} L${-w / 2 + 3},${h / 2}`, stroke: C.error, 'stroke-width': 3.2, 'stroke-linecap': 'round', display: 'none' });
    const plot = svg('rect', { x: -w / 2, y: -h / 2, width: w, height: h, fill: 'none', stroke: C.ink, 'stroke-opacity': 0.35, 'stroke-width': 1.2, 'stroke-dasharray': '4 4', display: 'none' });
    const g = svg('g', { transform: `translate(${p.x},${p.y})` }, plot, b.node, cross) as SVGGElement;
    if ((tap === 'parts' || tap === 'both') && !client && !o.fixed?.includes(p.id)) {
      g.setAttribute('style', 'cursor:pointer');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `${p.label}: tap to fail or restore`);
      g.prepend(svg('rect', { x: -w / 2 - 6, y: -h / 2 - 9, width: w + 18, height: h + 18, fill: 'transparent' }));
      g.addEventListener('click', () => {
        sys.setUp(p.id, !p.up);
        o.onTap?.({ part: p.id, up: p.up });
        draw();
      });
    }
    const side = typeof o.names === 'function' ? o.names(p) : o.names ?? 'below';
    const ring = p.kind === 'lb' || p.kind === 'dns';
    const [nx, ny, anchor] = ({
      below: [p.x, p.y + (ring ? 12 : h / 2) + 17, 'middle'],
      above: [p.x, p.y - (ring ? 10 : h / 2 + 7) - (o.sub ? 20 : 6), 'middle'],
      left: [p.x - w / 2 - 8, p.y + (o.sub ? -2 : 4), 'end'],
      right: [p.x + w / 2 + 15, p.y + (o.sub ? -2 : 4), 'start'],
    } as const)[side];
    const sub = svg('g', { transform: `translate(${nx},${ny + 14})` });
    sub.dataset.anchor = anchor;
    const crowd = svg('g', {}) as SVGGElement;
    const name = text(nx, ny, p.label, { anchor, fill: C.ink, bold: true, edge: C.paper });
    namesLayer.append(name, sub);
    crowds.append(crowd);
    partLayer.append(g);
    parts.set(p.id, { b, plot, name, g, cross, sub, crowd, lit: Array.from({ length: p.servers }, () => 0), key: '', said: '-', drop: side === 'above' && !!o.sub });
  }
  namesLayer.setAttribute('pointer-events', 'none');
  // Taps on a road lie under the machines, so a machine wins where they meet.
  root.append(crowds, waiting.node, moving.node, hits, partLayer, namesLayer);

  // Every road has its own length and delay; the middling one sets the pace, unless that sends the quickest too fast to follow.
  const paceNow = () => {
    const fast = [...roads].filter(([l]) => l.ms > 0).map(([l, r]) => length(r.mid) / l.ms).sort((a, b) => a - b);
    return fast.length ? Math.min(PACE / fast[fast.length >> 1], (PACE * 1.4) / fast[fast.length - 1]) : 60;
  };
  function level() {
    const all = [...roads].filter(([l]) => l.ms > 0).map(([l, r]) => ({ l, long: length(r.mid) }));
    const per = all.reduce((s, x) => s + x.l.ms, 0) / all.reduce((s, x) => s + x.long, 0);
    for (const x of all) x.l.ms = x.long * per;
  }

  /** The queue's words as they stand now; the places are marked when it has a limit few enough to show. */
  function crowd(p: Part, e: Drawn) {
    const n = p.waiting.length;
    const limit = Number.isFinite(p.queue) ? p.queue : 0;
    const key = `${n}/${p.up}`;
    if (key === e.key) return;
    e.key = key;
    e.crowd.replaceChildren();
    const yard = yards.get(p.id);
    if (!yard || !p.up) return;
    const room = yard.cols * rows;
    const full = limit > 0 && n >= limit;
    if (limit && limit <= room) for (let i = 0; i < limit; i++) {
      const [x, y] = yard.place(i);
      e.crowd.append(svg('rect', { x: (x - PLACE / 2).toFixed(1), y: (y - PLACE / 2).toFixed(1), width: PLACE, height: PLACE, fill: 'none', stroke: C.ink, 'stroke-opacity': 0.3, 'stroke-width': 0.8 }));
    }
    const words = full ? `full, ${n}` : n > room ? (limit ? `${n} of ${limit}` : `${n}`) : '';
    if (!words) return;
    const [x, y] = yard.tail(Math.min(room, Math.max(n, limit <= room ? limit : 0)));
    // Past the end of the line, or over it when the line runs up the drawing.
    if (o.countOver) e.crowd.append(text(x + yard.back * 4, y - (rows * STEP) / 2 - 5, words, { anchor: yard.back > 0 ? 'start' : 'end', fill: full ? red : amber, bold: true, edge: C.paper }));
    else e.crowd.append(text(x + (yard.level ? yard.back * 3 : 0), y + 4, words, { anchor: yard.back > 0 ? 'end' : 'start', fill: full ? red : amber, bold: true, edge: C.paper }));
  }

  /** The plots and roads there are: laid again when a part is built or taken away. */
  let laid = '';
  function lay() {
    const gone = new Set([...sys.parts.values()].filter((p) => o.absent?.(p)).map((p) => p.id));
    const key = [...gone].join();
    if (key === laid) return;
    laid = key;
    for (const [l, r] of roads) for (const e of [r.g, ...r.bed, ...r.edge]) e.setAttribute('display', gone.has(l.from) || gone.has(l.to) ? 'none' : '');
    for (const [id, e] of parts) {
      const no = gone.has(id);
      for (const x of [e.b.node, e.name]) x.setAttribute('display', no ? 'none' : '');
      e.plot.setAttribute('display', no ? '' : 'none');
    }
  }

  /** Those waiting, each sliding from the door of the road to its place, and up as the line moves. */
  const inLine = () => [...sys.parts.values()].flatMap((p) => {
    const yard = yards.get(p.id);
    if (!yard || !p.up || o.absent?.(p)) return [];
    return p.waiting.slice(0, yard.cols * rows).map((call, i) => {
      const [x, y] = yard.place(i);
      return { key: call, x, y, color: C.busy, from: yard.door, k: PLACE / 10 };
    });
  });

  /** Which marks to draw when there are too many: settled once for each, so none comes and goes. */
  const turn = new WeakMap<object, number>();
  let count = 0;

  function draw() {
    if (o.absent) lay();
    for (const [l, r] of roads) {
      r.cut.setAttribute('display', l.up ? 'none' : '');
      r.g.setAttribute('opacity', l.up ? '1' : '0.5');
      for (const b of r.bed) l.up ? b.removeAttribute('stroke-dasharray') : b.setAttribute('stroke-dasharray', '5 5');
    }
    for (const p of sys.parts.values()) {
      const e = parts.get(p.id)!;
      e.b.node.setAttribute('opacity', p.up ? '1' : '0.42');
      const gone = !!o.absent?.(p);
      e.cross.setAttribute('display', p.up || gone ? 'none' : '');
      const said = gone ? undefined : o.sub?.(p);
      const line = said === undefined ? '' : typeof said === 'string' ? said : said.text;
      const color = said && typeof said === 'object' ? readable(said.color, [C.paper], C.ink) : C.soft;
      if (`${line}${color}` !== e.said) {
        e.said = `${line}${color}`;
        // With nothing under it, a name over its machine comes down to it.
        if (e.drop) e.name.setAttribute('transform', line ? '' : 'translate(0 14)');
        e.sub.replaceChildren(...line.split('\n').filter(Boolean).map((s, i) => text(0, i * 14, s, { anchor: e.sub.dataset.anchor as 'start', fill: color, edge: C.paper })));
      }
      if (!showLoad) continue;
      // A window goes on at once and off slowly, so short work can be seen.
      e.lit.forEach((v, i) => (e.lit[i] = p.up && i < p.busy ? Math.min(1, v + 0.5) : v * 0.92));
      // More at once than windows: each window stands for several.
      const shown = Math.min(24, p.servers);
      e.b.light(shown === p.servers ? e.lit : Array.from({ length: shown }, (_, i) => e.lit[Math.floor((i * p.servers) / shown)]));
      crowd(p, e);
    }
    if (showLoad) waiting.draw(inLine());
    const step = Math.max(1, Math.ceil(sys.wires.length / maxDots));
    moving.draw(sys.wires.flatMap((w) => {
      if (o.absent && (o.absent(sys.part(w.from)) || o.absent(sys.part(w.to)))) return [];
      if (!turn.has(w)) turn.set(w, count++);
      const l = sys.link(w.from, w.to);
      const r = l ? roads.get(l)! : roads.get(sys.link(w.to, w.from)!);
      if (!r || turn.get(w)! % step) return [];
      const p = along(l ? r.out : r.back, (sys.now - w.sent) / Math.max(1e-9, w.arrive - w.sent));
      const color = o.mark?.(w) ?? (w.what === 'request' ? C.request : w.what === 'error' ? C.error : w.miss ? C.soft : C.answer);
      return [{ key: w, x: p.x, y: p.y, angle: p.angle, color, trail: Math.min(TRAIL, p.run), cross: w.what === 'error' }];
    }));
  }

  draw();
  return { node: root, draw, level, get pace() { return paceNow(); }, at: (id) => ({ x: sys.part(id).x, y: sys.part(id).y }) };
}

export interface LiveOptions {
  /** Milliseconds of the system's clock per second on screen: 1000 is real time; 100 is slow motion. Left out, the view's own `pace`. */
  speed?: number;
  /** Called each frame after the model steps and the view redraws (to update a readout). */
  onFrame?: () => void;
  /** Paused while this returns true. */
  paused?: () => boolean;
}

/** Runs `sys` while the figure is on screen and redraws `view` each frame. */
export function animateSystem(node: Element, ctx: FigureContext, sys: System, view: SystemView, o: LiveOptions): void {
  animate(node, ctx, (dt) => {
    if (o.paused?.()) return;
    sys.run(dt * (o.speed ?? view.pace));
    view.draw();
    o.onFrame?.();
  });
}
