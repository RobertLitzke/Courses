// Lesson 2, cotton: two figures.
//
// 'grow': a cotton fibre over the 50 days after its flower opens. Its
// pressure, relative to the seed's own cells, pushes it longer while its
// primary wall is still stretchy. Shutting the channels (plasmodesmata) that
// join it to the seed keeps the pressure up; when they open again it falls,
// growth stops and the secondary wall is built. A model after Ruan and
// colleagues (2001, 2004), tuned to typical lengths: about 2.8 cm for upland
// cotton with its channels shut from day 10 to day 16, about 3.7 cm shut a few
// days longer, and short fuzz-like fibre if they never shut. Guess first;
// goal 'compare': grown past day 25 with the channels shut and with them open.
//
// 'collapse': a length of fibre drying as the boll opens. The round tube
// collapses to a flattened bean in cross-section, and between each reversal of
// its cellulose spiral it twists the way that stretch of spiral runs. An
// immature fibre, with a thin wall, collapses flat with few twists. Goal
// 'dried': a mature and an immature fibre both dried.

import { svg } from 'didactics/dom';
import { label, line, polyline, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst, player, slider, tint } from './kit';

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const CHANNELS = [
  { name: 'Shut days 10 to 16', shut: [10, 16] as const },
  { name: 'Shut days 10 to 20', shut: [10, 20] as const },
  { name: 'Never shut', shut: undefined },
] as const;

/** The day lengthening stops being possible: a few days after the channels open again, or about day 14 if they never shut. */
const stopDay = (shut?: readonly [number, number]) => (shut ? shut[1] + 2 : 13);

/** The fibre's pressure on day `d`, relative to the seed's cells (1 = the same). */
export function pressure(d: number, shut?: readonly [number, number]): number {
  const base = 1 + 0.25 * ramp(0, 3, d) * (1 - ramp(8, 14, d));
  const extra = shut ? 0.45 * ramp(shut[0], shut[0] + 2, d) * (1 - ramp(shut[1], shut[1] + 3, d)) : 0;
  return base + extra;
}

/** The fibre on day `d`: its length in mm, and its secondary wall as a share of its final thickness. */
export function fibreOn(d: number, shut?: readonly [number, number]): { mm: number; wall: number } {
  const stop = stopDay(shut);
  let mm = 0;
  for (let x = 0; x < d; x += 0.25) {
    const give = 1 - ramp(stop, stop + 4, x);
    mm += 0.25 * 5.2 * Math.max(0, pressure(x, shut) - 1) * give;
  }
  return { mm, wall: ramp(stop + 1, stop + 30, d) };
}

export const growFigure = figure(['compare'], (ctx, t) => {
  const W = 480;
  const H = 250;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let mode = 0;
  let day = 0;
  const grown = new Set<string>();

  const paint = () => {
    const shut = CHANNELS[mode].shut;
    const { mm, wall } = fibreOn(day, shut);
    const P = pressure(day, shut);
    const isShut = !!shut && day >= shut[0] && day < shut[1];
    const parts: SVGElement[] = [];
    // The seed and its fibre, 1 mm = 10 px.
    const sx = 40;
    const sy = 54;
    parts.push(svg('ellipse', { cx: sx, cy: sy, rx: 24, ry: 16, fill: COL.wood }));
    const len = Math.max(0, mm * 10);
    if (len > 0) {
      const th = 7;
      parts.push(svg('rect', { x: sx + 20, y: sy - th / 2, width: len, height: th, rx: 3.5, fill: tint(COL.water, 0.35), stroke: COL.fibre, 'stroke-width': 1 + 3 * wall }));
    }
    // The channel at the fibre's foot: open or shut.
    parts.push(svg('circle', { cx: sx + 21, cy: sy, r: 4.5, fill: isShut ? COL.bad : COL.paper, stroke: COL.ink, 'stroke-width': 1 }));
    parts.push(label(sx - 24, sy + 34, isShut ? 'channels to the seed shut' : 'channels to the seed open', { size: 'small', bold: true, fill: isShut ? COL.bad : COL.soft }),
      label(W - 14, sy + 34, `day ${day}: ${(mm / 10).toFixed(1)} cm long, wall ${Math.round(wall * 100)}% built`, { size: 'small', anchor: 'end', bold: true }));
    // The chart: length and pressure over the days so far.
    const px = (d: number) => 40 + (d / 50) * 420;
    const top = 112;
    const bottom = 230;
    const ly = (v: number) => bottom - (v / 40) * (bottom - top);
    const py = (v: number) => bottom - ((v - 0.9) / 0.9) * (bottom - top);
    parts.push(line(40, bottom, 460, bottom, COL.grid, 1), line(40, top, 40, bottom, COL.grid, 1));
    for (const d of [0, 10, 20, 30, 40, 50]) parts.push(label(px(d), bottom + 13, `${d}`, { size: 'small', anchor: 'middle', soft: true }));
    if (shut) parts.push(svg('rect', { x: px(shut[0]), y: top, width: px(shut[1]) - px(shut[0]), height: bottom - top, fill: tint(COL.bad, 0.08) }));
    const L: [number, number][] = [];
    const Q: [number, number][] = [];
    for (let d = 0; d <= day; d += 0.5) {
      L.push([px(d), ly(fibreOn(d, shut).mm)]);
      Q.push([px(d), py(pressure(d, shut))]);
    }
    if (L.length > 1) parts.push(polyline(Q, COL.water, 2), polyline(L, COL.fibre, 2.5));
    parts.push(label(46, top + 4, 'length', { size: 'small', fill: COL.fibre, bold: true }),
      label(100, top + 4, 'pressure', { size: 'small', fill: COL.water, bold: true }),
      label(460, bottom - 4, 'days after the flower opens', { size: 'small', anchor: 'end', soft: true }));
    redraw(g, ...parts);
    f.readout.textContent = day === 0
      ? 'The day the flower opens: a cell on the young seed\'s skin starts to bulge out.'
      : wall > 0
        ? `Lengthening has stopped at ${(mm / 10).toFixed(1)} cm. The fibre is now building its thick secondary wall of cellulose, layer by layer, inside the first.`
        : isShut
          ? `P = ${P.toFixed(2)} times the seed's. With its channels shut, the sugars and salts the fibre pumps in stay in, its pressure rises, and it lengthens fastest.`
          : `P = ${P.toFixed(2)} times the seed's. The fibre's pressure pushes its thin, stretchy wall longer${shut && day >= shut[1] ? '; with the channels open again, the pressure is leaking away and growth is slowing' : ''}.`;
    if (day >= 25) grown.add(shut ? 'shut' : 'open');
    if (grown.size === 2) t.done();
  };

  const pick = choices(CHANNELS.map((c) => c.name), (i) => { mode = i; paint(); });
  pick.pick(0);
  const s = slider('Day', { min: 0, max: 50, step: 0.5, value: 0, show: (v) => `${v}`, onInput: (v) => { day = v; paint(); }, color: 'fibre' });
  const play = player(s, ctx);
  f.controls.append(pick.node, s.node, play.node);
  paint();
  guessFirst(t, f, {
    ask: 'Suppose a fibre never shut its channels to the seed. How long would it grow?',
    options: ['Longer', 'About the same', 'Shorter'],
    answer: 2,
    why: [
      'Longer is the wrong way round: with the channels open, what the fibre pumps in leaks back into the seed.',
      'Not the same: the closing is what lifts the fibre\'s pressure above the seed\'s in its fastest days.',
      'Shorter: without the closing its pressure never rises far above the seed\'s, so it lengthens slowly and stops early.',
    ],
    sliders: [s],
    hidden: [pick.node, play.node],
    after: () => paint(),
  });
  return f.node;
});

// ---- Drying -------------------------------------------------------------------

/** Where the spiral reverses, as a share of the length shown, and the twist between reversals (turns per 100 px when fully dry). */
const REVERSALS = [0.34, 0.68];

/** The fibre's twist angle at position x (0 to 1 along it) when `dry` (0 to 1) of the way dry. */
export function twistAt(x: number, dry: number, mature: boolean): number {
  const k = (mature ? 7 : 2.5) * Math.PI * dry;
  let a = 0;
  let sign = 1;
  let from = 0;
  for (const r of [...REVERSALS, 1]) {
    const to = Math.min(x, r);
    if (to > from) a += sign * k * (to - from);
    if (x <= r) break;
    from = r;
    sign = -sign;
  }
  return a;
}

export const collapseFigure = figure(['dried'], (_ctx, t) => {
  const W = 480;
  const H = 190;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let mature = true;
  let dry = 0;
  const done = new Set<boolean>();

  const paint = () => {
    const parts: SVGElement[] = [];
    // Side view: a ribbon whose visible width follows the twist.
    const x0 = 20;
    const x1 = 330;
    const cy = 70;
    const w = 26;
    const topE: [number, number][] = [];
    const botE: [number, number][] = [];
    for (let i = 0; i <= 120; i++) {
      const x = i / 120;
      const flat = dry * (mature ? 0.55 : 0.85);
      const face = Math.abs(Math.cos(twistAt(x, dry, mature)));
      const width = w * (1 - flat * (1 - face) - (mature ? 0 : 0.15 * dry));
      const X = x0 + x * (x1 - x0);
      topE.push([X, cy - width / 2]);
      botE.push([X, cy + width / 2]);
    }
    const d = `M${topE.map((p) => p.join(' ')).join(' L')} L${botE.reverse().map((p) => p.join(' ')).join(' L')} Z`;
    parts.push(svg('path', { d, fill: dry < 0.05 ? tint(COL.water, 0.3) : tint(COL.fibre, 0.4 + 0.5 * dry), stroke: COL.fibre, 'stroke-width': 1.5 }));
    // Hatching that leans with each stretch's twist, so the change of hand shows.
    if (dry > 0.25) {
      for (let X = x0 + 8; X < x1 - 4; X += 12) {
        const x = (X - x0) / (x1 - x0);
        const sign = x < REVERSALS[0] || x > REVERSALS[1] ? 1 : -1;
        parts.push(line(X - 4 * sign, cy - 7, X + 4 * sign, cy + 7, tint(COL.ink, 0.35 * dry), 1));
      }
    }
    for (const r of REVERSALS) {
      const X = x0 + r * (x1 - x0);
      parts.push(line(X, cy - 24, X, cy - 18, COL.ink, 1), label(X, cy - 28, 'reversal', { size: 'small', anchor: 'middle', soft: true }));
    }
    parts.push(label(x0, 128, 'side view', { size: 'small', soft: true }));
    // Cross-section: a ring that flattens into a bean (mature) or a flat ribbon (immature).
    const ccx = 405;
    const ccy = 70;
    const r = 30;
    const rx = r * (1 + 0.25 * dry);
    const ry = r * (1 - dry * (mature ? 0.45 : 0.82));
    const wallT = mature ? 11 : 3;
    const bend = mature ? 8 * dry : 0;
    const bean = (a: number, b: number, dent: number) => `M${ccx - a} ${ccy} C${ccx - a} ${ccy - b * 1.3}, ${ccx + a} ${ccy - b * 1.3}, ${ccx + a} ${ccy} C${ccx + a} ${ccy + b * 1.3}, ${ccx + 6} ${ccy + b - dent}, ${ccx} ${ccy + b - dent * 1.6} C${ccx - 6} ${ccy + b - dent}, ${ccx - a} ${ccy + b * 1.3}, ${ccx - a} ${ccy} Z`;
    parts.push(svg('path', { d: bean(rx, ry, bend), fill: COL.fibre, stroke: tint(COL.ink, 0.5), 'stroke-width': 0.8 }));
    const lx = Math.max(1.5, rx - wallT);
    const ly = Math.max(0.6, ry - wallT * (1 - 0.2 * dry));
    parts.push(svg('path', { d: bean(lx, ly * (dry > 0.6 && mature ? 0.5 : 1), bend * 0.5), fill: dry < 0.05 ? tint(COL.water, 0.5) : COL.paper }));
    parts.push(label(ccx, 128, 'cut across', { size: 'small', anchor: 'middle', soft: true }));
    parts.push(label(20, 160, `${mature ? 'Mature fibre, thick wall' : 'Immature fibre, thin wall'}: ${Math.round(dry * 100)}% dried`, { bold: true }));
    redraw(g, ...parts);
    f.readout.textContent = dry < 0.05
      ? 'Inside the closed boll the fibre is alive, a round tube full of water, its cellulose strands wound in a spiral that changes hand at each reversal.'
      : mature
        ? dry < 0.9
          ? 'As the boll opens the fibre dries. The tube collapses, and as the wall shrinks its wound strands pull it round, one way between two reversals and the other way in the next stretch.'
          : 'Dry: a flattened bean in cross-section with a thin slit of space inside, twisting one way and then the other along its length. These twists help fibres grip each other in a yarn.'
        : dry < 0.9
          ? 'This fibre\'s wall was cut short. With little cellulose to hold it open, the tube flattens almost completely as it dries.'
          : 'Dry: a thin, flat ribbon with few twists. Immature fibres like this are weak, tangle into neps, and take up little dye.';
    if (dry >= 0.9) done.add(mature);
    if (done.size === 2) t.done();
  };

  const pick = choices(['Mature', 'Immature'], (i) => { mature = i === 0; paint(); });
  pick.pick(0);
  const s = slider('Drying', { min: 0, max: 1, step: 0.02, value: 0, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { dry = v; paint(); }, color: 'fibre' });
  f.controls.append(pick.node, s.node);
  paint();
  return f.node;
});
