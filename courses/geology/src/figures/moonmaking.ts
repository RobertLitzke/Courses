// Lessons P3 and P4 of the Moon branch: the magma ocean that floated the
// Moon's white crust, and the oxygen of a Moon built from an impactor.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, player, slider } from './kit';
import { INK, LOOK } from './look';
import { BOT, H as OCEAN_H, meltBetween, paintOcean, TOP, type Pile } from './magma-art';
import { arrow } from './pieces';

const W = 400;

// ---- P3: the magma ocean ---------------------------------------------------------------

/** Minerals in the order they crystallize from the lunar magma ocean: percent crystallized when each starts and stops, and density. */
const MINERALS = [
  { name: 'olivine', from: 0, to: 50, rho: 3.3, color: '#7d8f4e' },
  { name: 'pyroxene', from: 50, to: 95, rho: 3.3, color: '#4e5a3a' },
  { name: 'plagioclase', from: 78, to: 99, rho: 2.7, color: '#f3efe6' },
  { name: 'ilmenite', from: 95, to: 99, rho: 4.7, color: '#2d2a2a' },
] as const;

/** Percent of the ocean between percents a and b that has crystallized once `done` percent has. */
const span = (done: number, a: number, b: number) => Math.max(0, Math.min(done, b) - a);
/** How much of each mineral has formed (percent of the ocean) when `done` percent has crystallized: late on, minerals grow side by side. */
export const formed = (done: number): number[] => [
  span(done, 0, 50),
  span(done, 50, 78) + 0.45 * span(done, 78, 95),
  0.55 * span(done, 78, 95) + 0.6 * span(done, 95, 99),
  0.4 * span(done, 95, 99),
];

/** The minerals in the scene and what stands for each: the pale one is the crust to come. */
const TINT = ['#7d8f4e', '#4e5a3a', '#f3efe6', '#2d2a2a'] as const;

// What it is for: seeing that a crystal sinks or floats by its density against
// the melt's, and that this alone sorts the Moon into a dark inside and a
// white crust. The scale on the right is the reason: the line is the melt.
export const oceanFigure = figure(['crust'], (ctx, t) => {
  let done = 0;
  let melt = 2.9;
  let run = 0;
  const pile = (): Pile => {
    const amounts = formed(done);
    const beds = MINERALS.map((m, i) => ({ share: amounts[i] / 100, fill: TINT[i], sinks: m.rho > melt, growing: done > 0 && done >= m.from && done < m.to })).filter((b) => b.share > 0 || b.growing);
    return { sunk: beds.filter((b) => b.sinks), afloat: beds.filter((b) => !b.sinks), last: done >= 99, cooled: done / 100, run };
  };
  const art: Stage = stage(W, OCEAN_H, (c) => paintOcean(c, art, pile()), 0.5);
  art.svg.setAttribute('aria-label', 'A cut through the young Moon from its surface to the floor of an ocean of molten rock. Crystals denser than the melt sink and pile up on the floor; lighter ones float up and gather as a crust. A scale on the right sets each mineral’s density against the melt’s.');
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const HOT = '#ffc27a';
  const paint = () => {
    const p = pile();
    const yOf = (rho: number) => 134 + (rho - 2.4) * 106;
    // A name on each layer thick enough to carry it.
    const names: SVGElement[] = [];
    const amounts = formed(done);
    let foot = BOT;
    let head = TOP;
    MINERALS.forEach((m, i) => {
      const h = (amounts[i] / 100) * (BOT - TOP);
      const sinks = m.rho > melt;
      const mid = sinks ? foot - h / 2 : head + h / 2;
      if (h > 15) names.push(words(14, mid + 6, sinks ? `${m.name}, sunk` : i === 2 ? 'white crust: plagioclase' : `${m.name}, floating`, i === 2 ? { color: INK, edge: 'none' } : {}));
      if (sinks) foot -= h; else head += h;
    });
    const [top, base] = meltBetween(p);
    const rows = [[2], [0, 1], [3]] as const;
    redraw(g,
      words(14, 36, `${Math.round(done)}%`, { as: 'figure' }), words(15, 54, 'of the ocean has crystallized'),
      words(392, 24, 'surface of the Moon', { anchor: 'end', as: 'note' }), svg('path', { d: `M384,29V${TOP + 3}`, stroke: LOOK.color.cream, 'stroke-width': 1 }),
      base - top > 40 ? words(14, (top + base) / 2 + 4, 'molten rock') : null,
      done >= 99 ? words(276, base + 18, 'KREEP: the last melt', { anchor: 'end' }) : null,
      ...names,
      words(14, 328, 'solid inside, about 400 km down', { as: 'note' }),
      // The scale: light above, heavy below, and the melt between.
      words(290, 116, 'density, g/cm³', { as: 'note', edge: 'none' }),
      ...rows.flatMap((ids) => {
        const m = MINERALS[ids[0]];
        const y = m.rho > 4 ? 278 : yOf(m.rho);
        return [
          ...ids.map((i, k) => svg('rect', { x: 290 + k * 7, y: y - 7, width: ids.length > 1 ? 7 : 14, height: 11, fill: TINT[i], stroke: LOOK.color.cream, 'stroke-width': 0.8 })),
          ...ids.map((i, k) => words(309, y + 3 + k * 13, MINERALS[i].name, { edge: 'none' })),
          words(309, y + 3 + ids.length * 13, `${m.rho} ${m.rho > melt ? '▼ sinks' : '▲ floats'}`, { as: 'note', edge: 'none' }),
        ];
      }),
      svg('path', { d: `M276,${yOf(melt)}H396`, stroke: HOT, 'stroke-width': 2.4 }),
      words(272, yOf(melt) + 4, `melt ${melt.toFixed(2)}`, { anchor: 'end', color: HOT }),
    );
    art.paint();
    const plagFloats = 2.7 < melt;
    const crust = plagFloats && done >= 95;
    f.readout.textContent = done === 0
      ? `An ocean of molten rock hundreds of kilometers deep, at ${melt.toFixed(1)} g/cm³. Let it cool, and watch which crystals sink.`
      : `${Math.round(done)}% crystallized. ${done < 78
        ? melt < 3.3 ? 'So far only olivine and pyroxene, denser than the melt: they settle to the bottom.' : 'With the melt this dense, olivine and pyroxene stay at the top instead of sinking.'
        : plagFloats ? `Plagioclase, lighter than the melt, rises and gathers at the top${crust ? melt < 3.3 ? ': a white crust over the whole Moon, the highlands' : ', but so do the dark minerals: no white Moon' : ''}.` : 'With the melt this light, plagioclase sinks with the rest, and no white crust forms.'}`;
    if (crust && Math.abs(melt - 2.9) <= 0.2 && t.goal === 'crust') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 3);
  const sd = slider('Cooled', 0, 100, 1, done, (v) => `${v}% crystallized`, (v) => { done = v; motion.wake(); paint(); }, 'old');
  const sm = slider('Density of the melt', 2.4, 3.6, 0.05, melt, (v) => `${v.toFixed(2)} g/cm³`, (v) => { melt = v; motion.wake(); paint(); }, 'heat');
  f.controls.append(player(sd, ctx).node, sd.node, sm.node);
  paint();
  return f.node;
});

// ---- P4: building the Moon from an impactor ------------------------------------------------

/** Measured difference in Δ¹⁷O between Moon and Earth rocks, parts per thousand, and its uncertainty (Young and others, 2016). */
const MEASURED_DIFF = 0.001;
const MEASURED_ERR = 0.005;

// What it is for: feeling the puzzle. Keep the impactor like Mars and almost
// none of it may go into the Moon; put most of it in and its oxygen must
// already have been like Earth's.
export const mixFigure = figure(['mars-like'], (_ctx, t) => {
  const f = LOOK.frame(W, 288, 5);
  f.svg.setAttribute('aria-label', 'A Moon shown as a disc split into the part from the impactor and the part from Earth’s mantle, over a scale of how far its oxygen sits from Earth’s. A second scale shows the first part of it six times wider, with the band the Apollo samples measure.');
  const g = svg('g');
  f.svg.append(g);
  let share = 80;
  let offset = 0.32;
  const [X0, X1, Y1, Y2] = [22, 382, 158, 250];
  const [near, wide] = [(v: number) => X0 + ((v + 0.01) / 0.36) * (X1 - X0), (v: number) => X0 + ((v + 0.01) / 0.06) * (X1 - X0)];
  const [EARTH, GOOD, OLD, HEAT] = [LOOK.deep(COL.water), LOOK.deep(COL.good), LOOK.deep(COL.old), LOOK.deep(COL.heat)];
  const dot = (x: number, y: number, r: number, fill: string) => svg('circle', { cx: x.toFixed(1), cy: y, r, fill, stroke: '#ffffff', 'stroke-width': 1.4 });
  const band = (x: (v: number) => number, y: number, h: number) => svg('rect', { x: x(MEASURED_DIFF - MEASURED_ERR), y: y - h, width: x(MEASURED_ERR) - x(-MEASURED_ERR), height: h * 2, fill: COL.good, opacity: 0.38 });
  const tick = (x: number, y: number) => line(x, y - 4, x, y + 4, INK, 1.2);
  const paint = () => {
    const predicted = (share / 100) * offset;
    const fits = Math.abs(predicted - MEASURED_DIFF) <= MEASURED_ERR;
    const moon = fits ? GOOD : HEAT;
    const [cx, cy, r] = [54, 52, 34];
    const a = (share / 100) * 2 * Math.PI;
    const slice = share >= 100 ? svg('circle', { cx, cy, r, fill: COL.old }) : svg('path', { d: `M${cx},${cy}V${cy - r}A${r},${r} 0 ${share > 50 ? 1 : 0} 1 ${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}Z`, fill: COL.old });
    const inside = predicted <= 0.05;
    const mx = near(predicted);
    const ix = near(offset);
    redraw(g,
      svg('circle', { cx, cy, r, fill: COL.water }), slice,
      LOOK.ink(104, 32, 'Your Moon', { as: 'title' }),
      LOOK.ink(104, 52, `${share}% from the impactor`, { color: OLD }), LOOK.ink(104, 69, `${100 - share}% from Earth’s mantle`, { color: EARTH }),
      LOOK.ink(X0, 108, 'How far its oxygen sits from Earth’s, parts per thousand'),
      band(near, Y1, 9),
      line(X0, Y1, X1, Y1, INK, 1.3),
      ...[0, 0.1, 0.2, 0.3].flatMap((v) => [tick(near(v), Y1), LOOK.soft(near(v), Y1 + 17, v ? v.toFixed(1) : '0', { anchor: 'middle' })]),
      LOOK.ink(X0 - 6, Y1 + 32, 'Earth', { color: EARTH }), LOOK.ink(near(0.32), Y1 + 32, 'Mars', { anchor: 'middle', color: HEAT }), line(near(0.32), Y1 + 21, near(0.32), Y1, HEAT, 1.3),
      line(ix, Y1 - 22, ix, Y1, OLD, 1.3), LOOK.ink(Math.max(30, Math.min(ix, 350)), Y1 - 26, 'impactor', { anchor: ix < 60 ? 'start' : 'middle', color: OLD }), dot(ix, Y1, 6, COL.old),
      dot(mx, Y1, 7, moon), LOOK.ink(Math.max(mx, X0 + 2), Y1 - 11, 'your Moon', { anchor: mx < 60 ? 'start' : 'middle', color: moon, edge: LOOK.paper[0] }),
      // The same scale, its first sixth drawn six times wider.
      svg('path', { d: `M${near(-0.01)},${Y1 + 38}L${X0},${Y2 - 16}M${near(0.05)},${Y1 + 6}L${X1},${Y2 - 16}`, stroke: INK, 'stroke-width': 0.8, opacity: 0.35 }),
      svg('rect', { x: X0, y: Y2 - 16, width: X1 - X0, height: 32, fill: '#ffffff', opacity: 0.4 }),
      band(wide, Y2, 16), line(X0, Y2, X1, Y2, INK, 1.3),
      ...[0, 0.01, 0.02, 0.03, 0.04].flatMap((v) => [tick(wide(v), Y2), LOOK.soft(wide(v), Y2 + 31, v ? v.toFixed(2) : '0', { anchor: 'middle' })]),
      LOOK.ink(wide(MEASURED_DIFF + MEASURED_ERR) + 6, Y2 - 21, 'Apollo samples', { color: GOOD }),
      LOOK.soft(232, Y2 - 21, '6 times wider'),
      inside ? dot(wide(predicted), Y2, 7, moon) : arrow(X1 - 26, Y2, X1 - 3, Y2, moon, 2.4),
      inside ? null : LOOK.ink(X1 - 32, Y2 - 4, 'your Moon', { anchor: 'end', color: moon }),
    );
    f.readout.textContent = `A Moon made ${share}% from the impactor sits ${predicted.toFixed(3)}‰ from Earth. The samples measure ${MEASURED_DIFF.toFixed(3)} ± ${MEASURED_ERR.toFixed(3)}‰. ${
      fits ? (offset >= 0.25 ? `A match, but only with ${share}% of the Moon from a Mars-like impactor, and the simulations give 60 to 90%. That is the puzzle.` : 'A match: an impactor whose oxygen was already like Earth’s gives a Moon like Earth, whatever the share.')
      : 'Too far from Earth: either less of the impactor went into the Moon, or the impactor’s oxygen was more like Earth’s.'}`;
    if (fits && offset >= 0.25 && t.goal === 'mars-like') t.done();
  };
  const ss = slider('Moon made from impactor', 0, 100, 1, share, (v) => `${v}%`, (v) => { share = v; paint(); }, 'old');
  const so = slider('Impactor’s oxygen, away from Earth’s', 0, 0.35, 0.01, offset, (v) => `${v.toFixed(2)}‰`, (v) => { offset = v; paint(); }, 'rose');
  f.controls.append(ss.node, so.node);
  paint();
  return f.node;
});
