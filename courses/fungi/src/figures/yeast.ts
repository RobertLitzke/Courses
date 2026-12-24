// Lesson 7, The yeast that wastes its sugar: yeast and a bacterium sharing a
// flask of sugar, with the yeast either respiring its sugar fully or
// fermenting it to alcohol; and a still of budding cells.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { span } from '../../../../models/diagram-art/src/type';
import { COL, figure, pick, player, slider, toggles } from './kit';
import { INK, LOOK, stipple } from './look';

const W = 400;

export interface Flask { yeast: number; bacteria: number; sugar: number; alcohol: number }

/**
 * A flask that starts with `sugar` units of sugar, a little yeast and a little
 * bacterium, run hour by hour for `hours`. A fermenting yeast takes sugar
 * three times as fast as it could respire it but gets a fraction of the
 * growth from each unit, and turns the rest to alcohol. Alcohol slows the
 * bacterium far more than the yeast. With oxygen, once the sugar is gone, the
 * yeast respires the alcohol it made.
 */
export function flask(ferment: boolean, oxygen: boolean, sugar0: number, hours: number): Flask[] {
  let y = 1;
  let b = 1;
  let s = sugar0;
  let a = 0;
  const out: Flask[] = [{ yeast: y, bacteria: b, sugar: s, alcohol: a }];
  for (let h = 1; h <= hours; h++) {
    for (let k = 0; k < 10; k++) {
      const dt = 0.1;
      const sat = s / (s + 5);
      // Uptake per unit of yeast, and growth per unit of sugar taken.
      const yUp = (ferment || !oxygen ? 0.6 : 0.2) * sat;
      const yYield = ferment || !oxygen ? 0.12 : 0.5;
      const bUp = 0.35 * sat * Math.max(0, 1 - a / 6);
      const yPoison = Math.max(0, 1 - a / 90);
      let dy = y * yUp * yYield * yPoison;
      const db = b * bUp * 0.5 - b * 0.02 * (a / 4);
      let ds = -(y * yUp + b * bUp);
      let da = ferment || !oxygen ? y * yUp * 0.45 : 0;
      // With oxygen and no sugar left, the yeast lives on its alcohol.
      if (oxygen && s < 1 && a > 0) {
        const eat = Math.min(a, y * 0.05 * (a / (a + 2)));
        da -= eat;
        dy += eat * 0.25;
      }
      if (-ds * dt > s) ds = -s / dt;
      y += dy * dt;
      b = Math.max(0.01, b + db * dt);
      s = Math.max(0, s + ds * dt);
      a = Math.max(0, a + da * dt);
    }
    out.push({ yeast: y, bacteria: b, sugar: s, alcohol: a });
  }
  return out;
}

const HOURS = 72;

export const flaskFigure = figure(['ferment'], (ctx, t) => {
  const f = LOOK.frame(W, 262, 5);
  const g = svg('g');
  f.svg.append(g);
  let ferment = true;
  let oxygen = true;
  let hour = HOURS;
  let sawRespire = false;
  const sugar0 = 100;
  const paint = () => {
    const run = flask(ferment, oxygen, sugar0, HOURS);
    const upto = run.slice(0, hour + 1);
    const cells = (v: number) => Math.min(100, v * 2);
    const now = run[hour];
    const lines = [
      { name: 'sugar', at: (p: Flask) => p.sugar, color: COL.food, w: 2.4 },
      { name: 'alcohol', at: (p: Flask) => Math.min(100, p.alcohol * 2), color: COL.toxin, w: 2.4, dash: '6 4' },
      { name: 'yeast', at: (p: Flask) => cells(p.yeast), color: COL.cap, w: 3.4 },
      { name: 'bacteria', at: (p: Flask) => cells(p.bacteria), color: COL.matB, w: 3.4 },
    ];
    const ax = axes(LOOK, { x: 40, y: 36, w: 274, h: 172, across: { from: 0, to: HOURS, marks: [0, 24, 48, 72], name: 'hours' }, up: { from: 0, to: 100, marks: [0, 50, 100] } });
    // Each line is named where it ends, the names nudged apart.
    const names = lines.map((l) => ({ ...l, end: ax.Y(l.at(now)), y: ax.Y(l.at(now)) + 4 })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < names.length; i++) names[i].y = Math.max(names[i].y, names[i - 1].y + 15);
    for (let i = names.length - 1, low = 203; i >= 0; i--, low -= 15) names[i].y = Math.min(names[i].y, low);
    const x = ax.X(hour);
    redraw(g,
      ...ax.ground,
      LOOK.ink(40, 22, 'sugar and alcohol; numbers of cells'),
      ...lines.map((l) => ax.curve(upto.map((p, i) => [i, l.at(p)] as const), l.color, l.w, l.dash ?? '')),
      ...names.flatMap((l) => [ax.dot(hour, l.at(now), l.color), svg('path', { d: `M${x + 6},${l.end} L${x + 13},${l.y - 4}`, stroke: l.color, 'stroke-width': 1.2 }), LOOK.ink(x + 16, l.y, l.name, { color: LOOK.deep(l.color), edge: '#f7ebe3' })]),
    );
    const winner = now.yeast > now.bacteria * 1.5 ? 'yeast' : now.bacteria > now.yeast * 1.5 ? 'bacteria' : 'neither';
    if (!ferment) sawRespire = true;
    f.readout.textContent = hour < 6
      ? 'A flask of sugar water with a little yeast and a little of a bacterium that also eats sugar.'
      : ferment
        ? `Fermenting, the yeast gulps sugar three times as fast as it could burn it, wasting most of the energy as alcohol. The alcohol stops the bacterium. ${!oxygen ? 'Without oxygen, the alcohol just stays.' : now.sugar < 1 ? 'With the sugar gone, the yeast turns to the alcohol and burns that.' : ''}`
        : `Burning its sugar fully, the yeast gets the most growth from each unit, but slowly, and the bacterium takes a share. By hour ${hour} ${winner === 'yeast' ? 'the yeast leads' : winner === 'bacteria' ? 'the bacterium has the most of the flask' : 'they have split the flask'}.`;
    if (sawRespire && ferment && hour >= 48) t.done();
  };
  const hs = slider('Hours', 0, HOURS, 1, hour, (v) => `${v}`, (v) => { hour = v; paint(); }, 'cap');
  const play = player(hs, ctx, { seconds: 8 });
  const way = pick(['Ferment to alcohol', 'Burn sugar fully'], 0, (i) => { ferment = i === 0; paint(); });
  const ox = toggles(['Air in the flask'], [true], (v) => { oxygen = v[0]; paint(); });
  f.controls.append(way.node, ox.node, play.node, hs.node);
  paint();
  return f.node;
});

// ---- Budding (still) ------------------------------------------------------------------------------

export const buddingStill = () => {
  const s = LOOK.still(W, 178);
  const R = 30;
  const scar = (x: number, y: number) => svg('g', {}, svg('ellipse', { cx: x, cy: y, rx: 5.4, ry: 4.4, fill: '#ecc9a2', stroke: COL.cap, 'stroke-width': 1.6 }), svg('circle', { cx: x, cy: y, r: 1.4, fill: COL.cap }));
  const cell = (x: number, y: number, r: number) => svg('g', {},
    svg('ellipse', { cx: x, cy: y, rx: r, ry: r * 0.9, fill: '#fdf0da', stroke: COL.cap, 'stroke-width': 1.8 }),
    stipple([x - r, y - r, 2 * r, 2 * r], (px, py) => { const [a, b] = [(px - x) / r, (py - y) / (r * 0.9)]; return a * a + b * b < 0.84 ? 0.6 * Math.max(0, (a + b) / 1.6) : 0; }, COL.cap, { size: 1.1, gap: 2.4 }));
  const at = [50, 146, 242, 336];
  const y = 84;
  s.svg.append(
    ...at.map((x) => cell(x, y, R)),
    cell(at[1] + 30, y - 26, 12),
    cell(at[2] + 38, y - 33, 21), svg('path', { d: `M${at[2] + 20},${y - 13} l7,-9`, stroke: COL.cap, 'stroke-width': 3 }),
    scar(at[3] + 15, y - 15), scar(at[3] - 12, y - 14),
    ...at.slice(1).map((x) => svg('path', { d: `M${x - 56},${y + 4} h9 m-5,-5 l5,5 l-5,5`, stroke: INK.ink, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })),
    span(at[0] - R, y + 36, at[0] + R, y + 36, INK.ink), LOOK.soft(at[0], y + 53, '0.005 mm', { anchor: 'middle' }),
    ...['a yeast cell', 'a bud swells', 'it pinches off', 'a scar is left'].map((t, i) => LOOK.ink(at[i], 22, t, { anchor: 'middle' })),
    LOOK.soft(200, 162, 'One cell can bud 20 or 30 times: count the scars.', { anchor: 'middle' }),
  );
  return { node: s.node };
};
