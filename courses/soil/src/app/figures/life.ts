// Lesson 3, the living soil: how many live in a teaspoon, and the web of who
// eats whom, with each member to tap and to take out.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes, type Mark } from '../../../../../models/diagram-art/src/axes';
import { DWELLERS, EATS, INFO, PEOPLE, sayCount, starves, TEASPOON, type Dweller } from '../../core/life';
import { COL, figure } from './kit';
import { LOOK } from './look';
import { f1, layer } from './pieces';
import { CREATURE } from './web-art';

// ---- A teaspoon ---------------------------------------------------------------

/** For: a sense of how crowded soil is, and how much rarer each larger creature is. Counts on a log scale from one to ten billion, against the number of people on Earth. */
export function teaspoonDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 262);
  const marks: Mark[] = [[1, '1'], [100, '100'], [1e4, '10,000'], [1e6, '1 million'], [1e8, '100 million'], [1e10, '10 billion']];
  const a = axes(LOOK, { x: 18, y: 44, w: 346, h: 134,
    across: { from: 1, to: 1e10, log: true, marks, name: 'each mark is 100 times the one before' },
    up: { from: 0, to: 3, marks: [] } });
  s.svg.append(...a.ground, LOOK.ink(18, 18, 'how many in one teaspoon'));
  const color: Record<string, string> = { bacteria: COL.clay, protozoa: '#4f8894', nematodes: COL.silt };
  const say = (n: number) => (n < 1e6 ? n.toLocaleString('en-US') : sayCount(n));
  const rows = TEASPOON.filter((r) => r.unit !== 'metres of thread').sort((p, q) => p.high - q.high);
  rows.forEach((r, i) => {
    const y = 50 + i * 43;
    const c = color[r.who];
    s.svg.append(
      svg('rect', { x: a.X(1), y: y + 17, width: f1(a.X(r.low) - a.X(1)), height: 15, fill: c }),
      svg('rect', { x: f1(a.X(r.low)), y: y + 17, width: f1(a.X(r.high) - a.X(r.low)), height: 15, fill: c, opacity: 0.42 }),
      LOOK.ink(a.X(1) + 5, y + 11, r.who, { as: 'title', color: LOOK.deep(c) }),
      LOOK.ink(a.X(1) + 104, y + 11, `${say(r.low)} to ${say(r.high)}`, { as: 'note' }),
    );
  });
  const x = a.X(PEOPLE);
  s.svg.append(
    svg('line', { x1: f1(x), y1: 40, x2: f1(x), y2: 178, stroke: COL.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }),
    LOOK.ink(x + 6, 32, 'people on Earth, 8.2 billion', { anchor: 'end' }),
    svg('path', { d: 'M20,232c10,-9 16,8 26,-1s14,8 24,-2', fill: 'none', stroke: COL.ink, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
    LOOK.ink(80, 234, 'fungi: 1 to 40 m of thread', {}),
    LOOK.soft(80, 249, 'measured by length, so not on the chart'),
  );
  return { node: s.node };
}

// ---- The web ------------------------------------------------------------------

/** Where each member sits: food at the bottom, hunters higher up, birds above ground. */
const AT: Record<Dweller, [number, number]> = {
  roots: [112, 306], litter: [286, 306],
  bacteria: [112, 218], fungi: [262, 218],
  protozoa: [40, 128], nematodes: [142, 128], arthropods: [252, 128], worms: [354, 164],
  birds: [302, 34],
};

const SHORT: Record<Dweller, string> = {
  roots: 'roots', litter: 'dead plants', bacteria: 'bacteria', fungi: 'fungi', protozoa: 'protozoa',
  nematodes: 'nematodes', arthropods: 'mites & co', worms: 'earthworms', birds: 'birds, moles',
};

/** Half the room a member takes, drawing and name together. */
const [RX, RY] = [40, 30];

/** An arrow from food to eater, from the edge of one's room to the edge of the other's. */
function feeds(food: Dweller, eater: Dweller, color: string, w: number, opacity: number): SVGElement {
  const [[x1, y1], [x2, y2]] = [AT[food], AT[eater]];
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  const room = 1 / Math.max(Math.abs(ux) / RX, Math.abs(uy) / RY);
  const [ax, ay] = [x1 + ux * room, y1 + uy * room + 3];
  const [bx, by] = [x2 - ux * (room + 1), y2 - uy * (room + 1) + 3];
  const h = 4 + w * 2;
  const [hx, hy] = [bx - ux * h, by - uy * h];
  return svg('g', { opacity },
    svg('path', { d: `M${f1(ax)},${f1(ay)}L${f1(hx)},${f1(hy)}`, stroke: color, 'stroke-width': w }),
    svg('path', { d: `M${f1(bx)},${f1(by)}L${f1(hx - uy * h * 0.5)},${f1(hy + ux * h * 0.5)}L${f1(hx + uy * h * 0.5)},${f1(hy - ux * h * 0.5)}Z`, fill: color }));
}

/**
 * For: tracing who feeds whom, and working out what goes missing when one
 * member does. Tap one for what it eats (green) and what eats it (gold); take
 * it out and everything left with no food goes too.
 */
export const webFigure = figure(['explore', 'out'], (_ctx, t) => {
  const W = 400;
  const H = 346;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const edges = svg('g');
  const nodes = svg('g');
  const key = svg('g');
  f.svg.append(
    svg('path', { d: layer(-4, -10, 408, 84, 8, 2), fill: '#66733f' }),
    LOOK.cream(14, 22, 'above ground', { as: 'note' }), LOOK.pale(14, 92, 'in the soil'),
    edges, nodes, key,
  );
  let picked: Dweller | null = null;
  let out: Dweller | null = null;
  const seen = new Set<Dweller>();
  const remove = el('button.btn.btn-small.btn-ghost', { type: 'button', disabled: true }, 'Take it out') as HTMLButtonElement;

  const paint = () => {
    const lost = new Set(out ? [out, ...starves(out)] : []);
    // Picked arrows go on last, over the rest.
    const links = EATS.map(([eater, food]) => {
      const dead = lost.has(eater) || lost.has(food);
      const on = !dead && (picked === eater || picked === food);
      const color = !on ? LOOK.color.pale : picked === eater ? '#a9d06a' : '#ecc067';
      return { on, node: feeds(food, eater, color, on ? 2.6 : 1.3, dead ? 0.12 : on ? 1 : picked && !out ? 0.35 : 0.6) };
    });
    redraw(edges, ...links.sort((p, q) => Number(p.on) - Number(q.on)).map((l) => l.node));
    redraw(key, ...(picked && !lost.has(picked) ? [['#a9d06a', 'what it eats'], ['#ecc067', 'what eats it']].flatMap(([c, say], i) => [svg('path', { d: `M14,${37 + i * 15}h20`, stroke: c, 'stroke-width': 2.6 }), LOOK.cream(40, 41 + i * 15, say, { as: 'note' })]) : []));
    redraw(nodes, ...DWELLERS.map((d) => {
      const [x, y] = AT[d];
      const dead = lost.has(d);
      const g = svg('g', { class: 'web-node', role: 'button', tabindex: 0, 'aria-label': INFO[d].name, style: 'cursor: pointer' },
        svg('rect', { x: x - RX, y: y - RY + 4, width: 2 * RX, height: 2 * RY + 4, rx: 12, fill: picked === d ? 'rgba(248,240,216,0.16)' : 'rgba(30,21,13,0.01)', stroke: picked === d ? LOOK.color.cream : 'none', 'stroke-width': 1.3 }),
        svg('g', { transform: `translate(${x} ${y - 6})`, opacity: dead ? 0.16 : 1 }, ...CREATURE[d]()),
        LOOK.cream(x, y + 28, SHORT[d], { anchor: 'middle', color: dead ? '#a3957a' : LOOK.color.cream }),
        ...(dead ? [svg('path', { d: `M${x - 11},${y - 17}l22,22m0,-22l-22,22`, stroke: '#f0a585', 'stroke-width': 2.4, 'stroke-linecap': 'round' })] : []),
      );
      const pick = () => {
        picked = d;
        seen.add(d);
        remove.disabled = false;
        remove.textContent = out === d ? 'Put it back' : 'Take it out';
        paint();
        if (t.goal === 'explore' && seen.size >= 4) t.done();
      };
      g.addEventListener('click', pick);
      g.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && pick());
      return g;
    }));
    if (!picked) f.readout.textContent = 'Tap any member of the web to see what it eats and what eats it. Arrows point from food to eater.';
    else if (out && out === picked) {
      const also = starves(out).map((d) => SHORT[d]);
      f.readout.textContent = `${INFO[out].without}${also.length ? ` Gone with it: ${also.join(', ')}.` : ''}`;
    } else f.readout.textContent = `${INFO[picked].name}. ${INFO[picked].does}`;
  };
  remove.addEventListener('click', () => {
    if (!picked) return;
    out = out === picked ? null : picked;
    remove.textContent = out === picked ? 'Put it back' : 'Take it out';
    paint();
    if (t.goal === 'out' && out) t.done();
  });
  f.controls.append(remove);
  paint();
  return f.node;
});
