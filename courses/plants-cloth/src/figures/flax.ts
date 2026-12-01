// Lesson 1, flax: three figures.
//
// 'stem' (still): a flax stem cut across, ring by ring, with one fibre bundle
// enlarged to show its thick-walled cells.
//
// 'ret': a fibre bundle in its stem, soaking. Bacteria eat the pectin-rich
// soft tissue round it, freeing it from the skin and the woody core; left too
// long they split the bundle and weaken the fibre. Temperature sets the pace.
// A model, with times typical of retting (about ten days at 20 °C, half that
// in a 30 °C tank). Guess first; goal 'retted': a day when the fibre comes
// away clean and still strong.
//
// 'angle': a fibre cell's wall, its cellulose strands wound at an angle to
// the cell, pulled. If the strands themselves hardly stretch, the cell can
// lengthen only until they lie straight along it: by 1/cos(angle) - 1, plus
// the little the strands stretch. Goal 'ends': a shallow-wound fibre pulled
// until it breaks, and a steep-wound one stretched past 15 % in one piece.

import { svg } from 'didactics/dom';
import { hexagon, label, line, redraw, still } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst, slider, tint } from './kit';

// ---- The stem ----------------------------------------------------------------

export function stemStill() {
  const W = 480;
  const H = 280;
  const s = still(W, H);
  const cx = 130;
  const cy = 140;
  const R = 112;
  const parts: SVGElement[] = [];
  const ring = (r: number, fill: string, stroke = 'none') => parts.push(svg('circle', { cx, cy, r, fill, stroke }));
  // Outside in: skin, cortex, the bast ring, phloem, cambium, wood, the hollow.
  ring(R, COL.leaf);
  ring(R - 4, tint(COL.leaf, 0.35));
  ring(R - 32, COL.sugar);
  ring(R - 40, COL.paper);
  ring(R - 42, tint(COL.wood, 0.75));
  ring(R - 82, COL.paper, COL.grid);
  // Fibre bundles: a ring of clusters between the cortex and the phloem.
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = R - 24;
    parts.push(svg('ellipse', {
      cx: cx + r * Math.cos(a), cy: cy + r * Math.sin(a), rx: 8, ry: 5.5,
      transform: `rotate(${(a * 180) / Math.PI + 90} ${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)})`,
      fill: COL.fibre, stroke: tint(COL.ink, 0.5), 'stroke-width': 0.6,
    }));
  }
  // The enlarged bundle, picked out on the ring and drawn at the right.
  const pick = -0.18 * Math.PI;
  const px = cx + (R - 24) * Math.cos(pick);
  const py = cy + (R - 24) * Math.sin(pick);
  parts.push(svg('circle', { cx: px, cy: py, r: 11, fill: 'none', stroke: COL.ink, 'stroke-width': 1.2 }));
  const bx = 360;
  const by = 74;
  parts.push(line(px + 10, py - 4, bx - 62, by - 6, COL.ink, 0.8), line(px + 9, py + 6, bx - 62, by + 52, COL.ink, 0.8));
  parts.push(svg('rect', { x: bx - 62, y: by - 50, width: 124, height: 104, rx: 6, fill: tint(COL.leaf, 0.2), stroke: COL.grid }));
  const cells: [number, number][] = [];
  for (const [v, us] of [[-1.73, [-1, 0, 1]], [-0.87, [-1.5, -0.5, 0.5, 1.5]], [0, [-2, -1, 0, 1, 2]], [0.87, [-1.5, -0.5, 0.5, 1.5]], [1.73, [-1, 0, 1]]] as [number, number[]][]) for (const u of us) cells.push([u, v]);
  for (const [u, v] of cells) {
    const x = bx + u * 18;
    const y = by + 2 + v * 18;
    parts.push(hexagon(x, y, 10.2, { fill: COL.fibre, stroke: COL.pectin, 'stroke-width': 1.2 }, Math.PI / 6));
    parts.push(svg('circle', { cx: x, cy: y, r: 1.4, fill: COL.paper }));
  }
  parts.push(label(bx, by + 68, 'One bundle: 10 to 40 cells', { size: 'small', anchor: 'middle', bold: true }),
    label(bx, by + 81, 'thick walls, a thin line of space inside', { size: 'small', anchor: 'middle', soft: true }));
  // Labels down the right, with leaders to the rings.
  const tags: [string, number, string][] = [
    ['skin', R - 1, COL.leaf],
    ['cortex: soft green cells', R - 10, COL.leaf],
    ['fibre bundles (bast)', R - 24, COL.fibre],
    ['phloem', R - 36, COL.sugar],
    ['wood: the shive', R - 62, COL.wood],
    ['hollow centre', 12, COL.soft],
  ];
  // Dots along one radius to the right; the outermost ring takes the top label.
  tags.forEach(([text, r, c], i) => {
    const x0 = cx + r;
    const ty = 176 + i * 16;
    parts.push(line(x0, cy, 262, ty - 4, tint(COL.ink, 0.5), 0.7), svg('circle', { cx: x0, cy, r: 2, fill: COL.ink }), label(268, ty, text, { size: 'small', fill: c === COL.soft ? COL.soft : COL.ink, bold: c === COL.fibre }));
  });
  parts.push(label(cx, 274, 'about 2.5 mm across', { size: 'small', anchor: 'middle', soft: true }));
  s.svg.append(...parts);
  return { node: s.node };
}

// ---- Retting -------------------------------------------------------------------

export const PONDS = [
  { name: 'Cold pond, 12 °C', temp: 12 },
  { name: 'Summer river, 20 °C', temp: 20 },
  { name: 'Warm tank, 30 °C', temp: 30 },
] as const;

/** How far retting has gone after `days` at `temp` °C: 1 is just right. Bacteria work about twice as fast for every 10 °C warmer. */
export const retProgress = (days: number, temp: number) => days * 0.1 * Math.pow(2, (temp - 20) / 10);

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Share of the bundle that comes away clean of skin and woody core (0 to 1), and the fibre's strength (1 = undamaged). */
export function retState(p: number): { clean: number; strength: number } {
  return { clean: ramp(0.45, 0.92, p), strength: 1 - 0.7 * ramp(1.2, 2.3, p) };
}

export const wellRetted = (p: number) => {
  const s = retState(p);
  return s.clean >= 0.9 && s.strength >= 0.9;
};

export const retFigure = figure(['retted'], (_ctx, t) => {
  const W = 480;
  const H = 230;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let pond = 1;
  let days = 0;

  const paint = () => {
    const p = retProgress(days, PONDS[pond].temp);
    const { clean, strength } = retState(p);
    const split = ramp(1.2, 2.3, p);
    const cx = 150;
    const cy = 100;
    const parts: SVGElement[] = [svg('rect', { x: 0, y: 0, width: 300, height: H, fill: tint(COL.water, 0.12) })];
    // Soft tissue round the bundle: skin and cortex above, phloem below, fading as it is eaten.
    const soft = 1 - clean;
    for (let i = 0; i < 9; i++) {
      parts.push(svg('circle', { cx: 52 + i * 25, cy: 32, r: 11, fill: tint(COL.leaf, 0.5 * soft + 0.02), stroke: tint(COL.pectin, soft), 'stroke-width': 2 }));
      parts.push(svg('circle', { cx: 64 + i * 22, cy: 166, r: 9, fill: tint(COL.sugar, 0.45 * soft + 0.02), stroke: tint(COL.pectin, soft), 'stroke-width': 2 }));
    }
    parts.push(svg('rect', { x: 30, y: 15, width: 240, height: 6, rx: 3, fill: tint(COL.leaf, 0.2 + 0.8 * soft) }));
    // The woody core below, pulled away as the tissue holding it goes.
    const gap = 6 + clean * 18;
    parts.push(svg('rect', { x: 34, y: 178 + gap, width: 232, height: 34, rx: 4, fill: COL.wood }),
      label(150, 200 + gap, 'woody core (shive)', { size: 'small', anchor: 'middle', fill: COL.paper, bold: true }));
    // The bundle: cells drift apart and their walls thin once it is over-retted.
    const cells: [number, number][] = [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0], [0.5, 0.87], [-0.5, 0.87], [1.5, 0.87], [-1.5, 0.87], [0.5, -0.87], [-0.5, -0.87], [1.5, -0.87], [-1.5, -0.87]];
    const spread = 1 + 0.3 * split;
    for (const [u, v] of cells) {
      const x = cx + u * 26 * spread;
      const y = cy + v * 26 * spread;
      parts.push(hexagon(x, y, 14.5, { fill: COL.fibre, stroke: split > 0.05 ? tint(COL.pectin, 1 - split) : COL.pectin, 'stroke-width': 1.5, opacity: 0.45 + 0.55 * strength }, Math.PI / 6));
      parts.push(svg('circle', { cx: x, cy: y, r: 2 + 5 * split, fill: COL.paper }));
    }
    // Bacteria: more of them as retting goes on.
    const n = Math.round(Math.min(2.4, p) * 18);
    for (let i = 0; i < n; i++) {
      const x = 20 + ((i * 97) % 260);
      const y = 12 + ((i * 53) % 200);
      parts.push(svg('ellipse', { cx: x, cy: y, rx: 3.2, ry: 1.6, fill: COL.microbe, transform: `rotate(${(i * 47) % 180} ${x} ${y})` }));
    }
    // Two bars at the right.
    const bar = (y: number, name: string, v: number, ok: boolean) => [
      label(318, y, name, { size: 'small', bold: true }),
      svg('rect', { x: 318, y: y + 6, width: 140, height: 14, rx: 3, fill: COL.grid }),
      svg('rect', { x: 318, y: y + 6, width: 140 * v, height: 14, rx: 3, fill: ok ? COL.good : COL.bad }),
      label(462, y + 17, `${Math.round(v * 100)}%`, { size: 'small', anchor: 'end', fill: COL.paper, bold: true }),
    ];
    parts.push(label(318, 36, `${PONDS[pond].name}, day ${days}`, { bold: true }),
      ...bar(66, 'Comes away clean', clean, clean >= 0.9),
      ...bar(112, 'Fibre strength', strength, strength >= 0.9));
    const verdict = days === 0 ? 'fresh flax' : clean < 0.9 ? 'under-retted' : strength < 0.9 ? 'over-retted' : 'well retted';
    parts.push(label(318, 172, verdict, { bold: true, fill: verdict === 'well retted' ? COL.good : verdict === 'fresh flax' ? COL.soft : COL.bad }));
    redraw(g, ...parts);
    f.readout.textContent = days === 0
      ? 'Fresh flax: the fibre bundle is held fast by the soft, pectin-glued tissue of the skin and phloem round it, and joined to the woody core.'
      : clean < 0.9
        ? 'Under-retted. The bacteria have eaten some of the soft tissue, but skin and pieces of woody core still cling to the bundle and would tear fibre away in scutching.'
        : strength < 0.9
          ? 'Over-retted. With the soft tissue gone, the bacteria have split the bundle into single cells and started on their cellulose walls. The fibre is weak and much of it will be short tow.'
          : 'Well retted. The soft tissue is gone and the bundle comes away clean from the skin and the woody core, still whole and strong. Time to lift the flax out and dry it.';
    if (days > 0 && wellRetted(retProgress(days, PONDS[pond].temp))) t.done();
  };

  const temps = choices(PONDS.map((x) => x.name), (i) => { pond = i; paint(); });
  temps.pick(1);
  const s = slider('Days in the water', { min: 0, max: 30, step: 0.5, value: 0, show: (v) => `${v}`, onInput: (v) => { days = v; paint(); }, color: 'microbe' });
  f.controls.append(temps.node, s.node);
  paint();
  guessFirst(t, f, {
    ask: 'In a summer river at about 20 °C, when should the flax come out?',
    options: ['After 2 days', 'After about 10 days', 'After 5 weeks'],
    answer: 1,
    why: [
      'After 2 days the bacteria have barely started on the soft tissue, so the fibre is still stuck to the stem.',
      'About 10 days at 20 °C is typical of water retting: long enough to rot the soft tissue, not long enough to weaken the fibre.',
      'After 5 weeks in warm water the bacteria would have gone on to split and weaken the fibre itself.',
    ],
    sliders: [s],
    hidden: [temps.node],
    after: () => paint(),
  });
  return f.node;
});

// ---- The winding angle -------------------------------------------------------------

/** How far (as a fraction) a cell can lengthen before strands wound at `deg` degrees lie straight along it, plus `give`, the stretch of the strands themselves. */
export const maxStretch = (deg: number, give = 0.015) => 1 / Math.cos((deg * Math.PI) / 180) - 1 + give;

export const WINDINGS = [
  { name: 'Flax', deg: 8, measured: 'about 1.5 to 3%', range: '5 to 10°' },
  { name: 'Cotton', deg: 25, measured: 'about 6 to 8%', range: '20 to 30°' },
  { name: 'Coir', deg: 40, measured: 'about 15 to 30%', range: '30 to 45°' },
] as const;

export const angleFigure = figure(['ends'], (_ctx, t) => {
  const W = 480;
  const H = 200;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let deg = 8;
  let pull = 0;
  let broke = false;
  const met = { short: false, long: false };

  const paint = () => {
    const limit = maxStretch(deg);
    broke = pull > limit;
    // Strands keep their length, so as the cell lengthens their angle to it closes.
    const geo = Math.min(pull, limit - 0.015);
    const rad = (deg * Math.PI) / 180;
    const now = Math.acos(Math.min(1, Math.cos(rad) * (1 + Math.max(0, geo))));
    const L = 230 * (1 + Math.min(pull, limit));
    // The cell narrows as its strands swing towards its length.
    const h = 56 * (0.6 + 0.4 * (rad > 0.02 ? Math.sin(now) / Math.sin(rad) : 1));
    const x0 = 30;
    const cy = 86;
    const parts: SVGElement[] = [];
    const gapAt = x0 + L * 0.55;
    const clip = (x: number) => (broke ? Math.abs(x - gapAt) > 8 : true);
    parts.push(svg('rect', { x: x0, y: cy - h / 2, width: L, height: h, rx: h / 2, fill: tint(COL.fibre, 0.35), stroke: COL.fibre, 'stroke-width': 1.5 }));
    if (broke) parts.push(svg('rect', { x: gapAt - 8, y: cy - h / 2 - 4, width: 16, height: h + 8, fill: COL.paper }));
    // The strands: parallel lines at the current angle to the cell's length.
    if (now < 0.02) {
      for (let y = cy - h / 2 + 8; y < cy + h / 2 - 4; y += 9) {
        if (broke) parts.push(line(x0 + 6, y, gapAt - 8, y, COL.cellulose, 1.6), line(gapAt + 8, y, x0 + L - 6, y, COL.cellulose, 1.6));
        else parts.push(line(x0 + 6, y, x0 + L - 6, y, COL.cellulose, 1.6));
      }
    } else {
      const dx = h / Math.tan(now);
      const step = Math.max(9, 12 / Math.sin(now) * 0.8);
      for (let x = x0 - dx; x < x0 + L; x += step) {
        // From (x, bottom) to (x + dx, top), clipped to the cell.
        const a = Math.max(x0 + 6, x);
        const b = Math.min(x0 + L - 6, x + dx);
        if (b <= a) continue;
        const ya = cy + h / 2 - ((a - x) / dx) * h;
        const yb = cy + h / 2 - ((b - x) / dx) * h;
        if (clip(a) && clip(b)) parts.push(line(a, ya, b, yb, COL.cellulose, 1.6));
      }
    }
    parts.push(svg('path', { d: `M${x0 - 4} ${cy} l-14 -8 v16 Z`, fill: COL.ink }), svg('path', { d: `M${x0 + L + 4} ${cy} l14 -8 v16 Z`, fill: COL.ink }));
    parts.push(label(20, 156, `Strands wound at ${deg}° to the cell. Stretched ${Math.round(pull * 1000) / 10}%`, { bold: true }),
      label(20, 174, `Can stretch about ${Math.round(limit * 1000) / 10}% before the strands lie straight and take the pull`, { size: 'small', soft: true }),
      label(20, 190, broke ? 'Broken: the strands were already straight and could stretch no further' : 'In one piece', { size: 'small', bold: true, fill: broke ? COL.bad : COL.good }));
    redraw(g, ...parts);
    const known = WINDINGS.find((w) => w.deg === deg);
    f.readout.textContent = (deg <= 12
      ? 'Strands that run nearly along the cell take the pull straight away. The fibre is stiff and strong but has almost no give.'
      : deg >= 30
        ? 'Strands wound steeply, like the coil of a spring, let the cell lengthen a long way as they swing round towards its axis, before they are pulled tight themselves.'
        : 'At a middle angle the strands can swing a little towards the axis before they take the load, so the fibre has some give.')
      + (known ? ` ${known.name}'s strands lie at ${known.range}; measured, its fibres break at ${known.measured} stretch.` : '');
    if (broke && deg <= 12) met.short = true;
    if (!broke && deg >= 30 && pull >= 0.15) met.long = true;
    if (met.short && met.long) t.done();
  };

  const angle = slider('Winding angle', { min: 0, max: 45, step: 1, value: deg, show: (v) => `${v}°`, onInput: (v) => { deg = v; paint(); }, color: 'cellulose' });
  const pick = choices(WINDINGS.map((w) => w.name), (i) => { angle.set(WINDINGS[i].deg); deg = WINDINGS[i].deg; paint(); });
  const stretch = slider('Pull', { min: 0, max: 0.4, step: 0.005, value: 0, show: (v) => `${Math.round(v * 1000) / 10}%`, onInput: (v) => { pull = v; paint(); }, color: 'ink' });
  f.controls.append(pick.node, angle.node, stretch.node);
  paint();
  return f.node;
});
