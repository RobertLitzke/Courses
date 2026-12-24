// Lesson 12, How even the load is: a ring road at night with each server's
// points on it, and under it the servers as a skyline, each as tall as its
// share of the keys. What the reader should work out: one point a server
// leaves the shares uneven and hands a dead server's keys to one neighbour;
// many points even both out. A marquee and a playground. Goal 'even': the
// busiest of five or more servers at most 1.3 times its fair share.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { Ring, spot } from 'sysdiagram/ring';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { heirs, NODES } from './dynamo';
import { figure, frame, named, slider, toggles } from './kit';
import { LIT, LOOK, spark, tower } from './look';

const [W, H] = [400, 396];
const [CX, CY, R] = [124, 118, 86];
const KEYS = 260;
const KEY = 17;
/** The street the servers stand on, and how tall one with its fair share is. */
const [STREET, FAIR] = [368, 32];
const at = (turn: number, r: number): [number, number] => [CX + r * Math.sin(turn * 2 * Math.PI), CY - r * Math.cos(turn * 2 * Math.PI)];
const angle = (turn: number) => (turn - 0.25) * 2 * Math.PI;

interface Scene {
  all: string[];
  /** The ring as it stands, and with C still on it. */
  ring: Ring;
  full: Ring;
  gone: boolean;
  /** Each server's height on the street: its share over the fair share; and the part of it that was C's. */
  tall: Map<string, number>;
  took: Map<string, number>;
}

function scene(servers: number, vnodes: number, gone: boolean): Scene {
  const all = NODES.slice(0, servers);
  const live = gone ? all.filter((n) => n !== 'C') : all;
  const [ring, full] = [new Ring(live, vnodes), new Ring(all, vnodes)];
  const [now, before] = [ring.shares(), full.shares()];
  return {
    all, ring, full, gone,
    tall: new Map(all.map((n) => [n, (now.get(n) ?? 0) * live.length])),
    took: new Map(all.map((n) => [n, gone ? Math.max(0, (now.get(n) ?? 0) - before.get(n)!) * live.length : 0])),
  };
}

const plot = (n: number, i: number) => 200 + (i - (n - 1) / 2) * Math.min(52, 376 / n);

function ground(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, CX, CY, 200, '#5277ad', 0.3);
  for (const [color, w] of [['rgba(168, 192, 226, 0.16)', 30], ['#131d33', 26]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.arc(CX, CY, R, 0, 7);
    c.stroke();
  }
  // The street under the servers.
  c.fillStyle = 'rgba(8, 13, 26, 0.45)';
  c.fillRect(0, STREET, W, 6);
}

function paint(c: Ctx, s: Scene, rise: (n: string) => number): void {
  // The arcs C owns, or owned: from the point before each of its points.
  const pts = s.full.points;
  c.lineWidth = 26;
  c.strokeStyle = fade(s.gone ? LIT.busy : LIT.data, 0.36);
  pts.forEach((p, i) => {
    if (p.node !== 'C') return;
    c.beginPath();
    c.arc(CX, CY, R, angle(i ? pts[i - 1].at : pts[pts.length - 1].at - 1), angle(p.at));
    c.stroke();
  });
  for (let k = 0; k < KEYS; k++) {
    const mine = s.full.owner(k) === 'C';
    const [x, y] = at(spot(`k${k}`), R + ((k % 3) - 1) * 7.6);
    spark(c, x, y, mine ? (s.gone ? 'busy' : 'data') : 'cache', mine ? 2.1 : 1.6);
  }
  // A gate across the road at each point of a server.
  for (const p of s.ring.points) {
    const [[x0, y0], [x1, y1]] = [at(p.at, R - 13), at(p.at, R + 16)];
    c.strokeStyle = p.node === 'C' ? LIT.data : '#dfe8f6';
    c.lineWidth = s.ring.points.length > 200 ? 0.8 : s.ring.points.length > 60 ? 1.2 : 2.2;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
  const w = Math.min(34, 376 / s.all.length - 12);
  s.all.forEach((n, i) => {
    const x = plot(s.all.length, i) - w / 2;
    const h = rise(n) * FAIR;
    if (h < 1) {
      c.setLineDash([4, 4]);
      c.strokeStyle = fade('#eef3fa', 0.45);
      c.lineWidth = 1.2;
      c.strokeRect(x, STREET - FAIR, w, FAIR);
      c.setLineDash([]);
      return;
    }
    tower(c, { x, y: STREET - h, w, h, deep: 8, color: n === 'C' ? '#8b7cc4' : '#5d7294' });
    // What came to it from C.
    const got = Math.min(h, s.took.get(n)! * FAIR);
    if (got > 0.5) {
      c.fillStyle = fade(LIT.busy, 0.75);
      c.fillRect(x, STREET - h, w, got);
    }
  });
}

const ringFigure = figure(['even'], (_ctx, t) => {
  let servers = 6;
  let vnodes = 1;
  let gone = false;
  let now = scene(servers, vnodes, gone);
  let was = now.tall;
  let k = 1;
  const rise = (n: string) => (was.get(n) ?? 0) + (now.tall.get(n)! - (was.get(n) ?? 0)) * k;
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', ground);
    paint(c, now, rise);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  const words = () => {
    const { cream, pale } = LOOK;
    const top = Math.max(...now.tall.values());
    const prefs = now.ring.replicas(KEY, 3);
    const parts: SVGElement[] = [];
    // The key, and the walk from it to the third server.
    const start = spot(`k${KEY}`);
    const stops = prefs.map((n) => Math.min(...now.ring.points.filter((p) => p.node === n).map((p) => p.at + (p.at < start ? 1 : 0))));
    const [a, b] = [at(start, R - 21), at(stops[2], R - 21)];
    const road = `M${at(start, R).join(',')}L${a.join(',')}A${R - 21},${R - 21} 0 ${stops[2] - start > 0.5 ? 1 : 0} 1 ${b.join(',')}`;
    parts.push(svg('path', { d: road, fill: 'none', stroke: LIT.request, 'stroke-width': 2.4 }));
    stops.forEach((s, i) => {
      // Close stops share a number's place; their dots still stand apart.
      const [x, y] = at(s, R - 21);
      parts.push(svg('circle', { cx: x, cy: y, r: 3.4, fill: LIT.request, stroke: LOOK.dusk[0], 'stroke-width': 1.2 }));
      const crowded = stops[2] - start < 0.06 || i > 0 && s - stops[i - 1] < 0.05;
      if (!crowded) {
        const [tx, ty] = at(s, R - 34);
        parts.push(pale(tx, ty + 4, i < 2 && stops[i + 1] - s < 0.05 ? (i === 0 && stops[2] - s < 0.1 ? '1, 2, 3' : `${i + 1}, ${i + 2}`) : String(i + 1), { anchor: 'middle', color: LIT.request }));
      }
    });
    const [kx, ky] = at(start, R);
    parts.push(svg('circle', { cx: kx, cy: ky, r: 5.4, fill: LIT.request, stroke: '#ffffff', 'stroke-width': 1.6 }));
    parts.push(cream(CX, CY + 5, `key ${KEY}`, { anchor: 'middle', color: LIT.request }));
    if (now.ring.points.length <= 12) {
      // A letter whose neighbor is close behind stands further out.
      let last = -1;
      let far = false;
      for (const p of now.ring.points) {
      far = p.at - last < 0.028 && !far;
      last = p.at;
      const [x, y] = at(p.at, R + (far ? 36 : 24));
      parts.push(cream(x, y + 4, p.node, { anchor: 'middle', color: p.node === 'C' ? LIT.data : LOOK.color.cream }));
      }
    }
    parts.push(
      cream(256, 32, `${vnodes} point${vnodes === 1 ? '' : 's'} each`, { as: 'title' }),
      cream(256, 74, `${top.toFixed(2)}×`, { as: 'figure', color: top > 1.3 ? LIT.busy : LIT.answer }),
      pale(256, 92, 'its fair share, at the'), pale(256, 106, 'busiest server'),
      pale(256, 146, `Key ${KEY} is stored on`), cream(256, 163, prefs.join(', '), { as: 'title', color: LIT.request }),
      svg('circle', { cx: 261, cy: 193, r: 4, fill: gone ? LIT.busy : LIT.data }), pale(271, 197, gone ? 'keys C had' : 'keys C owns'));
    // The street.
    const n = now.all.length;
    const y = STREET - FAIR;
    parts.push(line(10, y, 390, y, LOOK.color.cream, 1.2, { 'stroke-dasharray': '5 4', opacity: 0.75 }), pale(12, 246, 'Share of the keys: dashes mark a fair share'));
    now.all.forEach((name, i) => {
      const x = plot(n, i);
      const c = name === 'C' ? LIT.data : LOOK.color.cream;
      const h = now.tall.get(name)! * FAIR;
      parts.push(cream(x, 389, name, { anchor: 'middle', color: c }));
      if (gone && name === 'C') parts.push(pale(x, y - 7, n > 8 ? 'out' : 'taken out', { anchor: 'middle', color: LIT.error, edge: LOOK.dusk[1] }));
      else parts.push(pale(x + 3, STREET - h - 10, `${Math.round((now.tall.get(name)! / now.ring.nodes.length) * 100)}%`, { anchor: 'middle', edge: LOOK.dusk[1], color: now.tall.get(name)! > 1.3 ? LIT.busy : LOOK.color.cream }));
    });
    redraw(g, ...parts);
    f.readout.textContent = `${now.ring.nodes.length} servers, ${vnodes} point${vnodes === 1 ? '' : 's'} each: the busiest holds ${top.toFixed(2)} times its fair share. `
      + (gone ? `C's keys went to ${heirs(servers, vnodes, 'C').size} other server${heirs(servers, vnodes, 'C').size === 1 ? '' : 's'}, in amber.` : 'A server owns the stretch of the ring that ends at each of its points.');
    if (t.goal === 'even' && top <= 1.3 && now.ring.nodes.length >= 5) t.done();
  };
  const turn = glide((v) => { k = v; art.paint(); }, 0.5);
  const show = () => {
    was = new Map(now.all.map((n) => [n, rise(n)]));
    now = scene(servers, vnodes, gone);
    words();
    turn();
  };
  const s1 = slider('Servers', 4, 10, 1, servers, (v) => `${v}`, (v) => { servers = v; show(); }, 'data');
  const s2 = slider('Points per server', { steps: [1, 2, 4, 8, 16, 32, 64, 128], value: vnodes, show: (v) => `${v}`, onInput: (v) => { vnodes = v; show(); }, color: 'data' });
  const chips = named(toggles(['Take out C'], [false], (on) => { gone = on[0]; show(); }), 'Failure:');
  f.controls.append(chips.node, s1.node, s2.node);
  show();
  return f.node;
});

export const FIGS = { 'dynamo-ring': ringFigure };
