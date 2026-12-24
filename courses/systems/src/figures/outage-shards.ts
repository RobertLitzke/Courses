// Lesson 23's marquee: how far one bad request reaches. 28 customers and the
// eight machines they share, as a town at night. What the reader should work
// out: the damage is set by how many customers share a whole set of machines
// with the one who sent it, which is everybody, a quarter, or nobody.
// A playground: pick a layout, tap a customer, and watch its request go from
// machine to machine. Goal 'shuffle': done once under shuffle shards.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage } from '../../../../models/diagram-art/src/stage';
import { blast, PAIRS, SERVERS, serversOf, type Layout } from './outage';
import { DOCK, drawTown, H, houseX, houseY, serverX, W, wayTo, type State } from './outage-shards-art';
import { figure, frame, named, pick } from './kit';
import { LIT, LOOK, TONE } from './look';
import { drive, trips } from './trips-art';

const LAYOUTS = ['fleet', 'cells', 'shuffle'] as const;
const EDGE = 'rgba(14, 22, 40, 0.75)';

const shardsFigure = figure(['shuffle'], (ctx, t) => {
  let layout: Layout = 'fleet';
  let poison = -1;
  let dead = new Set<number>();
  const work: number[] = new Array(SERVERS).fill(0);
  const stateOf = (c: number): State => {
    const mine = serversOf(layout, c);
    const lost = mine.filter((s) => dead.has(s)).length;
    return lost === mine.length ? 'down' : lost ? 'degraded' : 'fine';
  };
  const art = stage(W, H, (c) => drawTown(c, art, { cells: layout === 'cells', states: PAIRS.map((_, i) => stateOf(i)), poison, dead, work }), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const words = svg('g', { 'pointer-events': 'none' });
  const go = trips({ k: 0.8 });
  const taps = svg('g');
  art.svg.append(go.node, words, taps);

  const nameOf = (c: number) => (layout === 'fleet' ? 'all' : layout === 'cells' ? `cell ${'ABCD'[Math.floor(c / 7)]}` : PAIRS[c].map((s) => s + 1).join(' · '));
  const pct = (n: number) => `${Math.round((n / PAIRS.length) * 100)}%`;
  const tell = () => {
    const states = PAIRS.map((_, i) => stateOf(i));
    const n = (s: State) => states.filter((x) => x === s).length;
    const [down, part, fine] = [n('down'), n('degraded'), n('fine')];
    const { cream, pale } = LOOK;
    redraw(words,
      cream(12, 14, 'Customers', { edge: EDGE }), pale(84, 14, 'and the servers each one uses', { edge: EDGE }),
      ...PAIRS.map((_, c) => pale(houseX(c) - 1, houseY(c) + 23, nameOf(c), { anchor: 'middle', edge: EDGE, color: states[c] === 'down' ? LIT.error : states[c] === 'degraded' ? LIT.busy : TONE.pale })),
      ...work.map((_, s) => cream(serverX(s), DOCK + 31, String(s + 1), { anchor: 'middle', edge: EDGE, color: dead.has(s) ? LIT.error : TONE.cream })),
      ...(layout === 'cells' ? [0, 1, 2, 3].map((k) => pale(serverX(2 * k) + 24.7, DOCK + 35, 'ABCD'[k], { anchor: 'middle', edge: EDGE })) : []),
      ...(poison < 0
        ? [cream(200, 348, 'Eight servers', { as: 'title', anchor: 'middle' }), pale(200, 370, 'Tap a customer to send a request that crashes', { anchor: 'middle' }), pale(200, 385, 'whatever server runs it.', { anchor: 'middle' })]
        : [
          cream(12, 354, `${down} of 28`, { as: 'figure', color: down ? LIT.error : TONE.cream }), pale(12, 374, 'have no server left'), pale(12, 388, `${pct(down)} of the customers`),
          cream(236, 354, `${part}`, { as: 'figure', anchor: 'middle', color: part ? LIT.busy : TONE.pale }), pale(236, 374, 'lost one, use', { anchor: 'middle' }), pale(236, 388, 'the other', { anchor: 'middle' }),
          cream(346, 354, `${fine}`, { as: 'figure', anchor: 'middle' }), pale(346, 374, 'untouched', { anchor: 'middle' }),
        ]));
    const b = poison >= 0 ? blast(layout, poison) : undefined;
    f.readout.textContent = !b
      ? layout === 'fleet' ? 'One fleet: every customer is spread over all eight servers. Tap a customer to send a request that crashes whatever server runs it.'
        : layout === 'cells' ? 'Four cells of two servers, seven customers in each. Tap a customer.' : 'Shuffle shards: each customer has its own pair of the eight servers, 28 pairs in all. Tap a customer.'
      : dead.size < b.dead.size ? `Customer ${poison + 1}'s request crashes a server, is sent again to the next, and crashes that one too.`
        : `${b.dead.size} of 8 servers crashed. ${b.down} of 28 customers (${pct(b.down)}) have no server left; ${b.degraded} (${pct(b.degraded)}) lost one of theirs and run on the other; ${b.fine} are untouched.`;
  };

  // Everyday work goes on around the bad request: out blue, back green, or red from a server that is down.
  const rng = makeRng(5);
  let next = 0;
  let clock = 0;
  /** Bad requests still to leave, and when. */
  let bad: { at: number; server: number }[] = [];
  const ask = (c: number, tries: readonly number[]) => {
    const [s, ...rest] = tries;
    const way = wayTo(c, s);
    go.send(way, LIT.request, () => {
      const back = [...way].reverse();
      if (dead.has(s)) go.send(back, LIT.error, () => { if (rest.length) ask(c, rest); }, { cross: true });
      else { work[s] = 1; go.send(back, LIT.answer); }
    });
  };
  const live = drive(art.node, ctx, (dt) => {
    clock += dt;
    next -= dt;
    if (next <= 0) {
      next = 0.32;
      const c = Math.floor(rng() * PAIRS.length);
      const mine = serversOf(layout, c);
      const at = Math.floor(rng() * mine.length);
      if (c !== poison) ask(c, layout === 'fleet' ? [mine[at]] : [mine[at], mine[1 - at]]);
    }
    for (const b of bad.filter((x) => x.at <= clock)) {
      go.send(wayTo(poison, b.server), LIT.error, () => { dead.add(b.server); tell(); });
    }
    bad = bad.filter((x) => x.at > clock);
    work.forEach((v, i) => (work[i] = Math.max(0, v - dt * 2.2)));
    go.step(dt);
    art.flow();
  }, 14);

  const send = () => {
    dead = new Set();
    go.clear();
    bad = [];
    if (poison < 0) return;
    const mine = serversOf(layout, poison);
    if (live.wake()) bad = mine.map((server, i) => ({ at: clock + i * (layout === 'fleet' ? 0.3 : 0.8), server }));
    else dead = new Set(mine);
  };
  const show = () => { tell(); art.paint(); };
  const check = () => { if (layout === 'shuffle' && poison >= 0) t.done(); };
  PAIRS.forEach((_, c) => {
    const hit = svg('rect', { x: houseX(c) - 26, y: houseY(c) - 15, width: 40, height: 42, fill: 'transparent', style: 'cursor:pointer', role: 'button', 'aria-label': `Customer ${c + 1}` });
    hit.addEventListener('click', () => { poison = c; send(); show(); check(); });
    taps.append(hit);
  });
  const layouts = named(pick(['One fleet', 'Cells', 'Shuffle shards'], 0, (i) => { layout = LAYOUTS[i]; live.wake(); send(); show(); check(); }), 'Layout:');
  f.controls.append(layouts.node);
  show();
  return f.node;
});

export const FIGS = { 'outage-shards': shardsFigure };
