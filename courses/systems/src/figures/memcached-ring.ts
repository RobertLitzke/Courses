// Lesson 5, Which keys move: a ring road at night, seen from above. Every key
// is a light at the place it hashes to, and every server a machine beside the
// road. What the reader should work out: with key mod n a new server changes
// the sum for nearly every key, and on a ring it takes over one arc and
// leaves the rest alone. A marquee and a playground: add and remove servers.
// Goal 'both': a server added with each way of placing the keys.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { modulo, moved, Ring, spot } from 'sysdiagram/ring';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { button, figure, frame, named, pick } from './kit';
import { LIT, LOOK, spark, tower } from './look';

const names = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);

/** Share of keys that move going from `a` servers to `b`, by `key mod n` or on a ring. */
export function keysMoved(a: number, b: number, scheme: 'mod' | 'ring', keys = 10_000): number {
  if (scheme === 'mod') return moved(keys, modulo(names(a)), modulo(names(b)));
  const ra = new Ring(names(a));
  const rb = new Ring(names(b));
  return moved(keys, (k) => ra.owner(k), (k) => rb.owner(k));
}

const [W, H] = [400, 384];
const [CX, CY, R] = [200, 196, 124];
const KEYS = 240;
const OUT = 164;
const at = (turn: number, r: number): [number, number] => [CX + r * Math.sin(turn * 2 * Math.PI), CY - r * Math.cos(turn * 2 * Math.PI)];

/** Where the machines stand: beside their points on the ring, moved apart just enough not to touch. */
export function plots(points: readonly number[], room = 0.0405): number[] {
  const out = [...points];
  const order = points.map((_, i) => i).sort((a, b) => points[a] - points[b]);
  for (let pass = 0; pass < 200; pass++) {
    let still = true;
    order.forEach((i, k) => {
      const j = order[(k + 1) % order.length];
      const gap = out[j] + (k === order.length - 1 ? 1 : 0) - out[i];
      if (order.length < 2 || gap >= room - 1e-4) return;
      still = false;
      out[i] -= (room - gap) / 2;
      out[j] += (room - gap) / 2;
    });
    if (still) break;
  }
  return out;
}

interface Scene { n: number; scheme: 'mod' | 'ring'; gone: ReadonlySet<number>; fresh: boolean; k: number }

function ground(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, CX, CY, 250, '#5277ad', 0.3);
  // Side streets, barely there, running out from the ring.
  c.fillStyle = 'rgba(8, 13, 26, 0.17)';
  for (const x of [22, 88, 312, 378]) c.fillRect(x, 0, 3, H);
  for (const y of [30, 104, 292, 362]) c.fillRect(0, y, W, 3);
  // The ring road.
  for (const [color, w] of [['rgba(168, 192, 226, 0.16)', 34], ['#131d33', 30]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.arc(CX, CY, R, 0, 7);
    c.stroke();
  }
}

function paint(c: Ctx, s: Scene): void {
  const ring = s.scheme === 'ring' ? names(s.n).map((x) => spot(`${x}#0`)) : null;
  const stand = ring ? plots(ring) : names(s.n).map((_, i) => i / s.n);
  const last = s.n - 1;
  if (ring) {
    // The new server's arc: from the one before it, round to its own point.
    if (s.fresh) {
      const mine = ring[last];
      const before = Math.max(...ring.slice(0, last).map((v) => (v < mine ? v : v - 1)));
      c.strokeStyle = fade(LIT.busy, 0.3 * s.k);
      c.lineWidth = 30;
      c.beginPath();
      c.arc(CX, CY, R, (before - 0.25) * 2 * Math.PI, (mine - 0.25) * 2 * Math.PI);
      c.stroke();
    }
    // A gate across the road at each server's point, and its drive.
    ring.forEach((v, i) => {
      const [[x0, y0], [x1, y1], [x2, y2]] = [at(v, R - 15), at(v, R + 17), at(stand[i], OUT - 14)];
      c.strokeStyle = s.fresh && i === last ? LIT.busy : '#dfe8f6';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    });
  }
  // The keys, in three lanes so that close ones can be told apart.
  for (const warm of [false, true]) {
    for (let k = 0; k < KEYS; k++) {
      if (s.gone.has(k) !== warm) continue;
      const [x, y] = at(spot(`k${k}`), R + ((k % 3) - 1) * 8.4);
      spark(c, x, y, warm && s.k > 0.35 ? 'busy' : 'cache', warm ? 2.1 + 0.8 * s.k : 2);
    }
  }
  // Machines from the back to the front, so a near one stands over a far one.
  stand.map((v, i) => ({ i, p: at(v, OUT) })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ i, p: [x, y] }) => {
    const mine = s.fresh && i === last;
    if (mine) glow(c, x, y + 6, 34, LIT.busy, 0.6 * s.k, 0.7);
    tower(c, { x: x - 14, y: y - 8, w: 28, h: 20, deep: 7, windows: [], color: '#3f8b90' });
  });
}

const ringFigure = figure(['both'], (_ctx, t) => {
  let n = 10;
  let scheme: 'mod' | 'ring' = 'mod';
  let gone = new Set<number>();
  let fresh = false;
  /** Share of 10,000 keys that moved, for the number in the middle: the 240 drawn are a sample. */
  let share = 0;
  let k = 1;
  let tried = { mod: false, ring: false };
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', ground);
    paint(c, { n, scheme, gone, fresh, k });
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);

  const words = () => {
    const { cream, pale } = LOOK;
    const stand = scheme === 'ring' ? plots(names(n).map((x) => spot(`${x}#0`))) : names(n).map((_, i) => i / n);
    redraw(g,
      ...stand.map((v, i) => {
        const [x, y] = at(v, OUT);
        return cream(x, y + 6.5, String(i + 1), { anchor: 'middle', color: fresh && i === n - 1 ? LIT.busy : LOOK.color.cream });
      }),
      cream(CX, 138, `${n} servers`, { as: 'title', anchor: 'middle' }),
      pale(CX, 156, scheme === 'mod' ? `server = key mod ${n}` : 'a key goes to the next', { anchor: 'middle' }),
      ...(scheme === 'ring' ? [pale(CX, 170, 'server clockwise', { anchor: 'middle' })] : []),
      cream(CX, 210, `${Math.round(share * 100)}%`, { as: 'figure', anchor: 'middle', color: gone.size ? LIT.busy : LOOK.color.cream }),
      cream(CX, 227, 'of keys moved', { anchor: 'middle' }),
      svg('circle', { cx: CX - 52, cy: 245, r: 4, fill: LIT.cache }), pale(CX - 43, 249, 'stayed: still a hit'),
      svg('circle', { cx: CX - 52, cy: 262, r: 4, fill: LIT.busy }), pale(CX - 43, 266, 'moved: now a miss'));
  };
  const turn = glide((v) => { k = v; art.paint(); }, 0.8);
  const show = () => { words(); turn(); };

  const owner = (key: number, of: number) => (scheme === 'mod' ? `s${key % of}` : new Ring(names(of)).owner(key));
  const change = (to: number) => {
    const from = n;
    n = to;
    fresh = to > from;
    gone = new Set(Array.from({ length: KEYS }, (_, i) => i).filter((i) => owner(i, from) !== owner(i, to)));
    share = keysMoved(from, to, scheme);
    f.readout.textContent = `From ${from} to ${to} servers: ${Math.round(share * 100)}% of keys now live on a different server, and each of those is a miss that goes to the database. ${scheme === 'mod' ? 'With mod n almost every key moves.' : `On a ring only the keys on the ${to > from ? 'new' : 'removed'} server's arc move, on average 1/${Math.max(from, to)} of them.`}`;
    if (to > from) tried = { ...tried, [scheme]: true };
    show();
    if (tried.mod && tried.ring && t.goal === 'both') t.done();
  };
  const begin = () => {
    n = 10;
    gone = new Set();
    share = 0;
    fresh = false;
    f.readout.textContent = 'Ten servers, each key on one of them. Add a server and see which keys move.';
    show();
  };
  const sc = named(pick(['mod n', 'Ring'], 0, (i) => { scheme = i ? 'ring' : 'mod'; begin(); }), 'Place keys by:');
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(button('Add a server', () => n < 16 && change(n + 1)), button('Remove a server', () => n > 3 && change(n - 1)));
  f.controls.append(sc.node, row);
  begin();
  return f.node;
});

export const FIGS = { 'memcached-ring': ringFigure };
