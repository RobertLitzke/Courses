// Lesson 5, Boxes full of water: osmosis through a membrane in a U-tube, and
// a plant cell in water of different saltiness (de Vries's plasmolysis).

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { bodies, cell as box, DROP, INK, inked, LOOK, through, wash } from './look';
import { lines } from './plate';

const W = 400;

/** The rise of the sugar side (millimetres) after `minutes`, for a sugar strength 0 to 1; a membrane that lets sugar through gives no rise. */
export function rise(sugar: number, minutes: number, leaky: boolean): number {
  if (leaky) return 0;
  return 60 * sugar * (1 - Math.exp(-minutes / 12));
}

const dots = (at: readonly P[], r: number) => at.map(([x, y]) => `M${(x - r).toFixed(1)},${y.toFixed(1)} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`).join(' ');

/** What the reader should work out: water crosses both ways, but fewer molecules come back from the sugar side, so that side rises until its own weight evens the score. */
export const osmosisFigure = figure(['rise'], (ctx, t) => {
  const f = LOOK.frame(W, 300, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let sugar = 0.6;
  let minutes = 0;
  let leaky = false;
  const [BASE, FLOOR, PIPE] = [132, 256, 208];
  const paint = () => {
    const shown = open();
    const h = shown ? rise(sugar, minutes, leaky) : 0;
    const [left, right] = [BASE + h / 2, BASE - h / 2];
    const rng = makeRng(1877);
    const through2 = leaky && minutes > 4;
    // Sugar takes up room, so a drop on its side holds fewer water molecules.
    const water: P[] = [];
    const sweet: P[] = [];
    const fits = (x: number, y: number, r: number) => sweet.every(([a, b]) => Math.hypot(a - x, b - y) > r);
    const n = Math.round(sugar * 26);
    for (let i = 0; i < n; i++) {
      const side = through2 ? i % 2 : 1;
      const top = (side ? right : left) + 9;
      for (let k = 0; k < 40; k++) {
        const [x, y] = [(side ? 199 : 47) + rng() * 62, top + rng() * (FLOOR - 9 - top)];
        if (fits(x, y, 13) || k === 39) { sweet.push([x, y]); break; }
      }
    }
    for (let i = 0; i < 260; i++) {
      const side = i % 2;
      const top = (side ? right : left) + 5;
      const [x, y] = [(side ? 194 : 42) + rng() * 72, top + rng() * (FLOOR - 5 - top)];
      if (fits(x, y, 10)) water.push([x, y]);
    }
    // How much more crosses one way than back, 0 to 1.
    const net = leaky || !shown ? 0 : Math.min(1, sugar * Math.exp(-minutes / 12));
    const arrow = (y: number, way: 1 | -1, w: number) => svg('path', { d: `M${154 - way * 30},${y} H${154 + way * 22} m${-way * 8},${-6 - w * 0.4} l${way * 10},${6 + w * 0.4} l${-way * 10},${6 + w * 0.4}`, fill: 'none', stroke: INK, 'stroke-width': w.toFixed(1), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    redraw(g,
      // Water in the tube, then the glass round it.
      svg('path', { d: `M38,${left} H118 V${PIPE} H190 V${right} H270 V${FLOOR} H38 Z`, fill: COL.water, 'fill-opacity': 0.26 }),
      svg('path', { d: dots(water, 2.2), fill: deep(COL.water), opacity: 0.75 }),
      svg('path', { d: dots(sweet, 5.4), fill: COL.sugar, stroke: INK, 'stroke-width': 0.9 }),
      svg('path', { d: `M38,48 V${FLOOR} H270 V48 M118,48 V${PIPE} H190 V48`, fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      svg('path', { d: `M38,${left} H118 M190,${right} H270`, stroke: deep(COL.water), 'stroke-width': 2.4 }),
      svg('path', { d: `M154,${PIPE} V${FLOOR}`, stroke: deep(COL.heat), 'stroke-width': 3.4, 'stroke-dasharray': leaky ? '7 7' : '3 2.4' }),
      ...(shown ? [arrow(PIPE + 14, 1, 2.2 + 5 * net), arrow(PIPE + 35, -1, 2.2)] : []),
      ink(78, 34, 'Pure water', { anchor: 'middle', color: deep(COL.water) }), ink(230, 34, 'Sugar water', { anchor: 'middle', color: deep(COL.sugar) }),
      ink(154, 275, leaky ? 'a leaky membrane' : 'the membrane', { anchor: 'middle', color: deep(COL.heat) }), soft(154, 290, leaky ? 'water and sugar both pass' : 'water passes, sugar can’t', { anchor: 'middle' }),
      words(388, 34, `${Math.round(minutes)} min`, { as: 'title', color: INK, anchor: 'end', edge: 'none' }),
      ...(h > 1 ? [
        svg('path', { d: `M118,${left} H284`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
        svg('path', { d: `M280,${left} V${right} M275,${left} h10 M275,${right} h10`, stroke: INK, 'stroke-width': 1.5, fill: 'none' }),
        ink(290, BASE + 1, `${Math.round(h)} mm`), soft(290, BASE + 16, 'higher'),
      ] : []),
      ...(shown ? lines(286, 212, net > 0.04 ? ['more water', 'crosses in', 'than comes back'] : ['as much crosses', 'one way as', 'the other'], soft) : []),
    );
    if (!shown) return;
    f.readout.textContent = minutes === 0
      ? 'Both sides start level. Press Play.'
      : leaky
        ? 'With a membrane that lets sugar through, the sugar spreads to both sides and the levels stay equal: nothing to pull water one way.'
        : sugar === 0
          ? 'No sugar on either side: water crosses both ways equally, and nothing changes.'
          : `Water crosses both ways, but more crosses into the sugar side, which has fewer water molecules in each drop to send back. It rises until the extra weight of water pushes back as hard: ${Math.round(h)} mm.`;
    if (!leaky && sugar > 0.2 && h > 20) t.done();
  };
  const time = slider('Minutes', 0, 60, 1, 0, (v) => `${v}`, (v) => { minutes = v; paint(); }, 'water');
  const play = player(time, ctx, { seconds: 6 });
  const s = slider('Sugar', 0, 1, 0.05, sugar, (v) => `${Math.round(v * 100)}%`, (v) => { sugar = v; paint(); }, 'sugar');
  const sw = toggles(['Let sugar through the membrane'], [false], (on) => { leaky = on[0]; paint(); });
  f.controls.append(play.node, time.node, s.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Pure water on the left, sugar water on the right, and between them a membrane that lets water through but not sugar. Which way does the water go?',
    options: ['Into the sugar side', 'Out of the sugar side', 'Neither way'],
    answer: 0,
    reveal: 'done',
    sliders: [time, s],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A cell in salty water ---------------------------------------------------------------------

/** Pressure (megapascals) per unit of dissolved stuff, as in the cell's own sap: about 0.73 MPa for the cell's 0.3 osmolar. */
const PER = 2.44;
const INSIDE = 0.3;

/** A cell in water whose saltiness is `outside` times the cell's own: its turgor (MPa) and its living part's volume (1 = filling the wall). */
export function cell(outside: number): { turgor: number; volume: number } {
  const out = outside * INSIDE;
  if (out <= INSIDE) return { turgor: PER * (INSIDE - out), volume: 1 };
  return { turgor: 0, volume: INSIDE / out };
}

/** What the reader should work out: water goes to wherever more is dissolved, so weak water outside presses the cell against its wall and strong water shrinks it away. */
export const cellFigure = figure(['plasmolysed'], (_ctx, t) => {
  const f = LOOK.frame(W, 288, 3, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale, lit } = LOOK;
  let outside = 0;
  const [cx, cy, w, h] = [138, 138, 214, 156];
  const LINE = '#eaf3bf';
  const paint = () => {
    const c = cell(outside);
    const k = Math.sqrt(c.volume);
    const slack = 1 - c.volume;
    const bulge = Math.min(8, c.turgor * 11);
    const wall = box(cx, cy, w + bulge, h + bulge, 5, 1, 0.008);
    const inner = box(cx, cy, w + bulge - 13, h + bulge - 13, 5, 1, 0.008);
    // Slack, the living part rounds up and crumples.
    const living = box(cx, cy, (w - 13) * k + (slack ? 0 : bulge), (h - 13) * k + (slack ? 0 : bulge), 5, 1 - slack * 1.5, 0.008 + slack * 0.1);
    const sac = box(cx, cy, (w - 46) * k, (h - 46) * k, 8, 0.8 - slack, 0.02 + slack * 0.1);
    const inside = (pts: P[], x: number, y: number) => {
      let on = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > y !== pts[j][1] > y && x < ((pts[j][0] - pts[i][0]) * (y - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) on = !on;
      return on;
    };
    // Dissolved stuff: as thick outside as the slider says, and always the same amount in the cell.
    const rng = makeRng(1884);
    const salt: P[] = [];
    for (let i = 0; i < Math.round(128 * outside); i++) {
      const [x, y] = [6 + rng() * 264, 34 + rng() * 204];
      if (salt.some(([a, b]) => Math.hypot(a - x, b - y) < 9)) continue;
      if (!inside(wall, x, y) || (inside(inner, x, y) && !inside(living, x, y))) salt.push([x, y]);
    }
    const sap: P[] = Array.from({ length: 36 }, (_, i) => { const [a, r] = [i * 2.4, Math.sqrt((i + 0.5) / 36)]; return [cx + Math.cos(a) * r * (w / 2 - 30) * k, cy + Math.sin(a) * r * (h / 2 - 30) * k]; });
    const push = outside < 0.97 ? 1 : outside > 1.03 ? -1 : 0;
    const arrow = (x: number, y: number, deg: number) => svg('path', { d: 'M-13,0 H11 m-8,-6 l9,6 l-9,6', transform: `translate(${x} ${y}) rotate(${deg + (push < 0 ? 180 : 0)})`, fill: 'none', stroke: DROP, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const gauge = (v: number) => 226 - (v / 0.8) * 150;
    redraw(g,
      svg('rect', { x: 0, y: 0, width: 276, height: 288, fill: COL.water, opacity: 0.2 }),
      // The wall and what is between it and the cell; then the living part and its sac of sap.
      wash(through(wall, true), '#a9c46a', 0.75, [0, 0]), wash(through(inner, true), '#1f4a48', 1, [0, 0]), inked(wall, LINE, 2.4, true), inked(inner, LINE, 1.2, true),
      wash(through(living, true), '#7fbe55', 0.72, [0, 0]), inked(living, LINE, 1.8, true),
      wash(through(sac, true), '#9fd3e6', 0.62, [0, 0]), inked(sac, '#d8f0f6', 1.2, true),
      ...bodies(living, 15, 0.87).map(({ at, turn }) => svg('ellipse', { cx: at[0].toFixed(1), cy: at[1].toFixed(1), rx: 7, ry: 4, fill: '#2c7a2a', stroke: LINE, 'stroke-width': 0.7, transform: `rotate(${((turn * 180) / Math.PI).toFixed(0)} ${at[0].toFixed(1)} ${at[1].toFixed(1)})` })),
      svg('path', { d: dots([...salt, ...sap], 2.8), fill: '#cfc4ff', stroke: '#3c2f7a', 'stroke-width': 0.8 }),
      ...(push ? [arrow(cx, 50, 90), arrow(cx, 226, -90), arrow(22, cy, 0), arrow(254, cy, 180)] : []),
      cream(cx, cy + 4, 'vacuole', { anchor: 'middle', edge: '#24505c' }),
      cream(12, 24, 'Water outside'), pale(264, 24, outside === 0 ? 'pure' : `${Math.round(outside * 100)}% as salty as the sap`, { anchor: 'end' }),
      cream(cx, 254, slack ? 'pulled away from the wall' : c.turgor > 0.01 ? 'pressed against the wall' : 'limp: no pressure', { anchor: 'middle', color: slack ? '#ffb09c' : '#c6ea90', edge: '#1d3f38' }),
      svg('path', { d: dots([[18, 274]], 2.8), fill: '#cfc4ff', stroke: '#3c2f7a', 'stroke-width': 0.8 }), pale(28, 278, 'dissolved salts, sugars, acids'),
      // Pressure, on a gauge.
      cream(290, 24, 'Turgor'), words(290, 48, c.turgor.toFixed(2), { as: 'title', color: DROP, edge: 'none' }), pale(328, 48, 'MPa'),
      svg('rect', { x: 290, y: 76, width: 24, height: 150, fill: '#000000', opacity: 0.28 }), svg('rect', { x: 290, y: gauge(c.turgor).toFixed(1), width: 24, height: (226 - gauge(c.turgor)).toFixed(1), fill: lit(COL.water) }),
      ...[0, 0.2, 0.4, 0.6, 0.8].flatMap((v) => [svg('path', { d: `M290,${gauge(v)} h${v === 0.2 ? 34 : 24}`, stroke: LOOK.color.cream, 'stroke-width': v === 0.2 ? 1.6 : 0.7, opacity: v === 0.2 ? 1 : 0.5 }), ...(v === 0.2 ? [] : [pale(320, gauge(v) + 4, `${v}`)])]),
      cream(328, gauge(0.2) - 1, 'a car tire,'), pale(328, gauge(0.2) + 14, 'about 0.2'),
    );
    f.readout.textContent = outside < 1
      ? `Water moves into the saltier sap and presses the cell against its wall: ${c.turgor.toFixed(2)} megapascals, ${c.turgor > 0.4 ? 'more than three times a car tire’s pressure' : 'less than it could be'}. That pressure is what keeps lettuce crisp.`
      : outside === 1
        ? 'Outside matches the sap: no water moves either way, and there is no pressure. The cell is limp.'
        : `Saltier outside than in: water leaves, and the living part of the cell shrinks to ${Math.round(c.volume * 100)}% and pulls away from the wall. De Vries called this plasmolysis.`;
    if (outside >= 1.2) t.done();
  };
  const s = slider('Salt in the water outside', 0, 2, 0.05, 0, (v) => (v === 0 ? 'none' : `${Math.round(v * 100)}% of the sap’s`), (v) => { outside = v; paint(); }, 'water');
  f.controls.append(s.node);
  paint();
  return f.node;
});
