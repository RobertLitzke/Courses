// Lesson 1, Seashells on mountaintops: reading the order of events in a cliff.
//
// What it is for: working out the order of six events from what lies on what
// and what cuts what. So the whole cliff stays in view, drawn as beds, and
// each event named in order is outlined and numbered on it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { BEDS, COL, figure } from './kit';
import { bed, INK, LOOK } from './look';
import { said } from './pieces';

const W = 400;
const H = 222;

interface Event {
  id: string;
  says: string;
  /** Why it is not next yet, when tapped too early. */
  early: string;
}

const EVENTS: Event[] = [
  { id: 'A', says: 'Layer A settles', early: '' },
  { id: 'B', says: 'Layer B settles', early: 'B lies on A, so A had to be there first.' },
  { id: 'C', says: 'Layer C settles', early: 'C lies on B; B came first.' },
  { id: 'fault', says: 'A crack (fault) shifts A, B and C', early: 'The crack breaks A, B and C, so all three were there before it.' },
  { id: 'D', says: 'The top is worn level, and layer D settles on it', early: 'D is not broken by the crack, so the crack came before D.' },
  { id: 'dike', says: 'Melted rock fills a crack (dike) through everything', early: 'The dike cuts through D as well, so it is the youngest.' },
];

type Pts = [number, number][];
/** The worn surface under D, and how far the right side has dropped. */
const WORN = 98;
const DROP = 22;
const TOP = 40;
const xf = (y: number) => 176 + ((H - y) * 32) / (H - WORN);
/** A bed's two halves, each as its top and base: the raised left side, worn level under D, and the dropped right side. */
const halves = (y0: number, y1: number, worn = 0): [Pts, Pts][] => [
  [[[0, y0 + worn], [xf(y0 + worn), y0 + worn]], [[0, y1], [xf(y1), y1]]],
  [[[xf(y0 + DROP), y0 + DROP], [W, y0 + DROP]], [[xf(y1 + DROP), y1 + DROP], [W, y1 + DROP]]],
];
const LAYERS: Record<string, { fill: string; sides: [Pts, Pts][]; names: [number, number] }> = {
  A: { fill: BEDS[0], sides: halves(154, H), names: [192, 201] },
  B: { fill: BEDS[1], sides: halves(114, 154), names: [138, 160] },
  C: { fill: BEDS[2], sides: halves(76, 114, DROP), names: [110, 121] },
  D: { fill: BEDS[3], sides: [[[[0, TOP], [W, TOP]], [[0, WORN], [W, WORN]]]], names: [74, 74] },
};
const DIKE: Pts = [[290, TOP], [304, TOP], [299, H], [285, H]];
const FAULT = `M176,${H}L208,${WORN}`;
const BADGE: Record<string, [number, number]> = { A: [66, 188], B: [66, 134], C: [104, 106], fault: [193, 156], D: [66, 70], dike: [295, 132] };

export const orderFigure = figure(['ordered'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  f.svg.setAttribute('aria-label', 'A cliff of four layers. A, B and C are broken by a sloping fault, with the right side dropped. D lies level and unbroken on top of them. A dike of once-melted rock cuts up through all four.');
  const g = svg('g');
  f.svg.append(g);
  let done = 0;
  const paint = () => {
    const found = EVENTS.slice(0, done).map((e) => e.id);
    const latest = found[found.length - 1];
    const parts: SVGElement[] = [LOOK.ink(12, 24, done === EVENTS.length ? 'Oldest is 1, youngest is 6' : done ? `${done} of 6 in order` : 'The cliff today', { as: 'title' })];
    for (const [id, l] of Object.entries(LAYERS)) l.sides.forEach(([top, base], k) => parts.push(bed(top, base, l.fill, id.charCodeAt(0) + k)));
    parts.push(
      svg('path', { d: `M0,${WORN}H${W}`, stroke: INK, 'stroke-width': 1.2, opacity: 0.7 }),
      svg('path', { d: FAULT, stroke: '#fff4dc', 'stroke-width': 5 }), svg('path', { d: FAULT, stroke: INK, 'stroke-width': 2.4 }),
      svg('polygon', { points: said(DIKE), fill: COL.heat, stroke: '#ffd9b8', 'stroke-width': 1.2 }),
      svg('path', { d: `M0,${TOP}H${W}`, stroke: INK, 'stroke-width': 1.6 }),
    );
    // Outline what has been put in order: pale and wide under purple, the newest strongest.
    const rim = (id: string): SVGElement[] => {
      const d = id === 'fault' ? FAULT : id === 'dike' ? `M${said(DIKE).replaceAll(' ', 'L')}Z` : LAYERS[id].sides.map(([a, b]) => `M${said([...a, ...b.slice().reverse()]).replaceAll(' ', 'L')}Z`).join('');
      const wide = id === latest ? 3.4 : 1.6;
      return [svg('path', { d, fill: 'none', stroke: '#fff8ea', 'stroke-width': wide + 2.4, 'stroke-linejoin': 'round' }), svg('path', { d, fill: 'none', stroke: COL.old, 'stroke-width': wide, 'stroke-linejoin': 'round' })];
    };
    for (const id of found) parts.push(...rim(id));
    for (const [id, l] of Object.entries(LAYERS)) {
      const color = id === 'A' ? '#fff4e4' : INK;
      parts.push(LOOK.ink(14, l.names[0] + 1, id, { as: 'title', color }));
      if (id !== 'D') parts.push(LOOK.ink(W - 14, l.names[1] + 4, id, { as: 'title', anchor: 'end', color }));
    }
    parts.push(LOOK.ink(208, 160, 'fault', { color: INK, edge: BEDS[1] }), LOOK.ink(311, 66, 'dike', { color: LOOK.deep(COL.heat) }));
    found.forEach((id, n) => {
      const [x, y] = BADGE[id];
      parts.push(svg('circle', { cx: x, cy: y, r: id === latest ? 11 : 9.5, fill: COL.old, stroke: '#fff8ea', 'stroke-width': 1.8 }), LOOK.ink(x, y + 4.5, String(n + 1), { anchor: 'middle', color: '#ffffff' }));
    });
    redraw(g, ...parts);
  };
  const order = [4, 1, 5, 0, 3, 2];
  const buttons = order.map((k) => {
    const e = EVENTS[k];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-ghost wide';
    b.textContent = e.says;
    b.onclick = () => {
      if (k === done) {
        done++;
        b.disabled = true;
        b.classList.add('on');
        b.textContent = `${done}. ${e.says}`;
        t.keep(done);
        f.readout.textContent = done === EVENTS.length
          ? 'Right: A, B, C, then the fault, then D, and the dike last. A layer is younger than the one under it, and anything that cuts through rock is younger than the rock it cuts.'
          : `${e.says}: yes, that is number ${done}. What happened next?`;
        paint();
        if (done === EVENTS.length && t.goal === 'ordered') t.done();
      } else {
        f.readout.textContent = `Not yet. ${e.early}`;
      }
    };
    return b;
  });
  const list = document.createElement('div');
  list.className = 'answer-list';
  list.append(...buttons);
  f.controls.append(list);
  paint();
  if (typeof t.kept === 'number' && t.kept > 0) {
    for (let i = 0; i < t.kept; i++) buttons[order.indexOf(i)].click();
  } else {
    f.readout.textContent = 'This is the cliff as it stands. Tap the events below from oldest to youngest; each one you get right is numbered on the cliff.';
  }
  return f.node;
});
