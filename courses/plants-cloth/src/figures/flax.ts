// Lesson 1, flax: two figures ('stem' is in stem.ts).
//
// 'ret': a fiber bundle in its stem, soaking. Bacteria eat the pectin-rich
// soft tissue round it, freeing it from the skin and the woody core; left too
// long they split the bundle and weaken the fiber. Temperature sets the pace.
// A model, with times typical of retting (about ten days at 20 °C, half that
// in a 30 °C tank). For: judging readiness the way a retter did, by snapping a
// stem each day. Too soon and the core and skin cling to the fiber; too late
// and the fiber itself comes to pieces. The reader lets days pass, looks at the
// snapped stem, and lifts the flax out; only then come the verdict and the
// chart of how clean and how strong the fiber was. Goal 'retted': lifted on a
// day when the fiber comes away clean and still strong.
//
// 'angle': a fiber cell's wall, its cellulose strands wound at an angle to
// the cell, pulled. If the strands themselves hardly stretch, the cell can
// lengthen only until they lie straight along it: by 1/cos(angle) - 1, plus
// the little the strands stretch. Goal 'ends': a shallow-wound fiber pulled
// until it breaks, and a steep-wound one stretched past 15 % in one piece.

import { el, svg } from 'didactics/dom';
import { hexagon, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, choices, figure, slider } from './kit';
import { cell, INK, LOOK, NIGHT, pen, stitch, strand, through, tug, wash } from './look';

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

/** Share of the bundle that comes away clean of skin and woody core (0 to 1), and the fiber's strength (1 = undamaged). */
export function retState(p: number): { clean: number; strength: number } {
  return { clean: ramp(0.45, 0.92, p), strength: 1 - 0.7 * ramp(1.2, 2.3, p) };
}

export const wellRetted = (p: number) => {
  const s = retState(p);
  return s.clean >= 0.9 && s.strength >= 0.9;
};

export const retFigure = figure(['retted'], (_ctx, t) => {
  const W = 400;
  const H = 226;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  let pond = 1;
  let days = 0;
  let lifted = false;
  const { ink, soft: quiet, deep } = LOOK;
  const chart = axes(LOOK, { x: 268, y: 74, w: 118, h: 70,
    across: { from: 0, to: 30, marks: [0, 10, 20, 30] }, up: { from: 0, to: 1, marks: [[0, '0'], [1, '100%']] } });
  const [CLEAN, STRONG] = [COL.good, '#a87f1c'];

  /** A stem snapped over the fingers, at the right of the drawing: what still holds together, and what has come apart. */
  const snapped = (clean: number, split: number): SVGElement[] => {
    const [mx, my] = [312, 128];
    // Along the fiber, from the left end to the right, with the bend in the middle.
    const at = (u: number, off = 0): [number, number] => [240 + 144 * u, my - 34 * Math.abs(1 - 2 * u) + off];
    const run = (a: number, b: number, off = 0, sway = 0) => `M${Array.from({ length: 13 }, (_, i) => { const u = a + ((b - a) * i) / 12; const [x, y] = at(u, off + sway * Math.sin(u * 23 + off)); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' L')}`;
    const fall = clean < 0.5 ? 0 : ((clean - 0.5) / 0.5) * 34;
    const out: SVGElement[] = [];
    // The core, snapped in two, letting go as the soft tissue is eaten.
    for (const s of [-1, 1]) {
      const [x, y] = at(s < 0 ? 0.24 : 0.76, 11 + fall);
      const lean = s * (clean < 0.5 ? -25 : -25 + 20 * clean);
      out.push(svg('g', { transform: `rotate(${lean.toFixed(1)} ${x} ${y})` }, svg('rect', { x: x - 34, y: y - 6, width: 68, height: 12, rx: 2, fill: COL.wood, stroke: INK, 'stroke-width': 1 }), pen(`M${x - 30},${y} h60`, 0.8, '#4b3521')));
    }
    // The fiber: one ribbon of strands, or loose hairs with a gap at the bend.
    for (let k = 0; k < 6; k++) {
      const off = (k - 2.5) * (2.4 + 1.6 * split);
      const gap = split < 0.15 ? 0 : 0.05 + 0.1 * split + 0.05 * Math.sin(k * 5);
      const part = (a: number, b: number) => { const d = run(a, b, off, split * 3.4); return [pen(d, 3.4, '#8a6a24'), pen(d, 2.1, COL.fibre)]; };
      out.push(...(gap ? [...part(0, 0.5 - gap), ...part(0.5 + gap, 1)] : part(0, 1)));
    }
    // Skin and shreds of core that still cling.
    const cling = Math.round((1 - clean) * 14);
    if (clean < 0.75) out.push(svg('g', { opacity: (1 - clean).toFixed(2) }, svg('path', { d: run(0, 1, -10), fill: 'none', stroke: COL.leaf, 'stroke-width': 6, 'stroke-linejoin': 'round' })));
    for (let i = 0; i < cling; i++) { const [x, y] = at(((i * 5) % 14 + 0.5) / 14, i % 2 ? 6 : -5); out.push(svg('rect', { x: x - 4, y: y - 2, width: 9, height: 4, rx: 1, fill: i % 2 ? COL.wood : COL.leaf, stroke: INK, 'stroke-width': 0.6, transform: `rotate(${(i * 37) % 60 - 30} ${x} ${y})` })); }
    out.push(quiet(mx, 74, 'today’s stem, snapped', { anchor: 'middle' }), ink(240, 212, 'core'), ink(mx, 97, 'fiber', { anchor: 'middle', color: deep(COL.fibre) }),
      pen(`M255,199 V${Math.min(194, at(0.24)[1] + 11 + fall).toFixed(0)}`, 1.1, LOOK.color.soft));
    return out;
  };

  const paint = () => {
    const temp = PONDS[pond].temp;
    const p = retProgress(days, temp);
    const { clean, strength } = retState(p);
    const split = ramp(1.2, 2.3, p);
    const [cx, cy] = [114, 100];
    const parts: SVGElement[] = [svg('rect', { x: 0, y: 0, width: 228, height: H, fill: COL.water, 'fill-opacity': 0.13 })];
    // Soft tissue round the bundle: skin and cortex above, phloem below, thinning as it is eaten.
    const soft = 1 - clean;
    const tissue = (x: number, y: number, size: number, color: string, seed: number) => {
      const d = through(cell(x, y, size, size * 0.92, seed, 0.5, 0.05 + 0.12 * clean), true);
      return svg('g', { opacity: (0.08 + 0.92 * soft).toFixed(2) }, wash(d, color, 0.45), pen(d, 1.8, COL.pectin));
    };
    for (let i = 0; i < 9; i++) parts.push(tissue(18 + i * 24, 32, 22, COL.leaf, i + 3));
    for (let i = 0; i < 11; i++) parts.push(tissue(14 + i * 20, 160, 18, COL.sugar, i + 20));
    parts.push(svg('rect', { x: 6, y: 12, width: 216, height: 7, rx: 3, fill: COL.leaf, opacity: (0.2 + 0.8 * soft).toFixed(2) }));
    // The woody core below, let go as the tissue holding it is eaten.
    const drop = 173 + clean * 14;
    parts.push(svg('rect', { x: 8, y: drop, width: 212, height: 30, rx: 3, fill: COL.wood, stroke: INK, 'stroke-width': 1 }),
      ...[0, 1, 2].map((k) => pen(`M14,${drop + 7 + k * 8} h200`, 0.7, '#4b3521')),
      LOOK.cream(114, drop + 19, 'woody core, the shive', { anchor: 'middle', edge: COL.wood }));
    // The bundle: its cells drift apart and their walls thin once it is over-retted.
    const cells: [number, number][] = [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0], [0.5, 0.87], [-0.5, 0.87], [1.5, 0.87], [-1.5, 0.87], [0.5, -0.87], [-0.5, -0.87], [1.5, -0.87], [-1.5, -0.87]];
    const spread = 1 + 0.3 * split;
    for (const [u, v] of cells) {
      const [x, y] = [cx + u * 26 * spread, cy + v * 26 * spread];
      parts.push(hexagon(x, y, 14.8, { fill: COL.fibre, stroke: split > 0.5 ? deep(COL.fibre) : COL.pectin, 'stroke-width': 1.8 }, Math.PI / 6),
        hexagon(x, y, 1.8 + 9 * split, { fill: split > 0.1 ? '#e9ecdc' : INK, stroke: INK, 'stroke-width': 0.8 }, Math.PI / 6));
    }
    // Bacteria: more of them as retting goes on.
    const n = Math.round(Math.min(2.4, p) * 18);
    for (let i = 0; i < n; i++) {
      const [x, y] = [10 + ((i * 97) % 208), 24 + ((i * 53) % 148)];
      parts.push(svg('ellipse', { cx: x, cy: y, rx: 4.6, ry: 2.2, fill: '#3d4149', stroke: '#eef1e2', 'stroke-width': 0.8, transform: `rotate(${(i * 47) % 180} ${x} ${y})` }));
    }
    const so = Array.from({ length: Math.round(days * 2) + 1 }, (_, i) => i / 2);
    const line = (at: (d: number) => number) => so.map((d): [number, number] => [d, at(retProgress(d, temp))]);
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const verdict = days === 0 ? 'fresh flax' : clean < 0.9 ? 'under-retted' : strength < 0.9 ? 'over-retted' : 'well retted';
    parts.push(ink(238, 24, PONDS[pond].name.split(',')[0]), quiet(386, 24, `${temp} °C`, { anchor: 'end' }),
      LOOK.ink(238, 48, `Day ${days}`, { as: 'title' }), ink(386, 48, lifted ? verdict : '', { anchor: 'end', color: verdict === 'well retted' ? deep(COL.good) : verdict === 'fresh flax' ? LOOK.color.soft : deep(COL.bad) }),
      ...(!lifted ? snapped(clean, split) : [...chart.ground, quiet(386, 177, 'days', { anchor: 'end' }),
      chart.curve(line((x) => retState(x).strength), STRONG, 2.8), chart.curve(line((x) => retState(x).clean), CLEAN, 2.8),
      chart.dot(days, strength, STRONG), chart.dot(days, clean, CLEAN),
      ink(238, 197, 'comes clean', { color: deep(CLEAN) }), ink(386, 197, pct(clean), { anchor: 'end', color: deep(CLEAN) }),
      ink(238, 214, 'fiber strength', { color: deep(STRONG) }), ink(386, 214, pct(strength), { anchor: 'end', color: deep(STRONG) })]));
    redraw(g, ...parts);
    lift.disabled = lifted;
    if (!lifted) {
      f.readout.textContent = days === 0
        ? 'Fresh flax, just sunk in the water. Let the days pass and look at a snapped stem each time. Lift the flax out when you judge the fiber will come away clean and whole.'
        : clean < 0.3 ? 'You snap a stem. It cracks and bends, and skin, fiber and core stay stuck together.'
          : clean < 0.9 ? 'You snap a stem. The core breaks, but pieces of it and shreds of skin hang on to the fiber.'
            : strength < 0.9 ? 'You snap a stem. The core drops out, but the ribbon of fiber frays and pulls apart in your fingers.'
              : 'You snap a stem. The core drops out, and the fiber hangs on in one whole ribbon.';
      return;
    }
    f.readout.textContent = days === 0
      ? 'Too soon. In fresh flax the fiber bundle is held fast by the soft, pectin-glued tissue of the skin and phloem round it, and joined to the woody core.'
      : clean < 0.9
        ? 'Under-retted. The bacteria have eaten some of the soft tissue, but skin and pieces of woody core still cling to the bundle and would tear fiber away in scutching.'
        : strength < 0.9
          ? 'Over-retted. With the soft tissue gone, the bacteria have split the bundle into single cells and started on their cellulose walls. The fiber is weak and much of it will be short tow.'
          : 'Well retted. The soft tissue is gone and the bundle comes away clean from the skin and the woody core, still whole and strong. Lay it out to dry.';
    if (days > 0 && wellRetted(retProgress(days, PONDS[pond].temp))) t.done();
  };

  const temps = choices(PONDS.map((x) => x.name), (i) => { pond = i; lifted = false; paint(); });
  const lift = el('button.btn.btn-small', { type: 'button', onclick: () => { lifted = true; paint(); } }, 'Lift the flax out') as HTMLButtonElement;
  const s = slider('Days in the water', { min: 0, max: 30, step: 0.5, value: 0, show: (v) => `${v}`, onInput: (v) => { days = v; lifted = false; paint(); }, color: 'microbe' });
  temps.pick(1);
  // The ponds are a setting, not a guess: without this the readout stands above the controls and pushes them about.
  temps.node.classList.remove('fig-choices');
  f.controls.append(temps.node, s.node, lift);
  return f.node;
});

// ---- The winding angle -------------------------------------------------------------

/** How far (as a fraction) a cell can lengthen before strands wound at `deg` degrees lie straight along it, plus `give`, the stretch of the strands themselves. */
export const maxStretch = (deg: number, give = 0.015) => 1 / Math.cos((deg * Math.PI) / 180) - 1 + give;

/** Measured stretch at breaking, as shares, from the texts in WINDINGS. */
export const SPANS: Readonly<Record<string, readonly [number, number]>> = { Flax: [0.015, 0.03], Cotton: [0.06, 0.08], Coir: [0.15, 0.3] };

export const WINDINGS = [
  { name: 'Flax', deg: 8, measured: 'about 1.5 to 3%', range: '5 to 10°' },
  { name: 'Cotton', deg: 25, measured: 'about 6 to 8%', range: '20 to 30°' },
  { name: 'Coir', deg: 40, measured: 'about 15 to 30%', range: '30 to 45°' },
] as const;

/** What the reader should work out: strands wound steeply let the cell lengthen before they pull tight; strands that run along it do not. */
export const angleFigure = figure(['ends'], (_ctx, t) => {
  const W = 400;
  const H = 254;
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const { cream, pale, lit } = LOOK;
  const g = svg('g');
  f.svg.append(svg('defs', {}, svg('linearGradient', { id: 'pc-tube', x1: 0, y1: 0, x2: 0, y2: 1 },
    svg('stop', { offset: 0, 'stop-color': '#8d6d28' }), svg('stop', { offset: 0.32, 'stop-color': '#e6c878' }), svg('stop', { offset: 1, 'stop-color': '#6e5320' }))), g);
  let deg = 8;
  let pull = 0;
  let broke = false;
  const met = { short: false, long: false };
  // The scale of stretch under the fiber, 0 to 40%.
  const X = (v: number) => 74 + (v / 0.4) * 298;

  const paint = () => {
    const limit = maxStretch(deg);
    broke = pull > limit;
    // Strands keep their length, so as the cell lengthens their angle to it closes.
    const geo = Math.min(pull, limit - 0.015);
    const rad = (deg * Math.PI) / 180;
    const now = Math.acos(Math.min(1, Math.cos(rad) * (1 + Math.max(0, geo))));
    const rest = 244;
    const L = rest * (1 + Math.min(pull, limit));
    // The cell narrows as its strands swing toward its length.
    const h = 62 * (0.6 + 0.4 * (rad > 0.02 ? Math.sin(now) / Math.sin(rad) : 1));
    const [x0, cy] = [28, 74];
    const gap = broke ? 12 : 0;
    const at = L * 0.55;
    const [top, foot] = [cy - h / 2, cy + h / 2];
    // The strands on the side facing us: straight lines at the present angle, each bent over the tube's curve.
    const runs: string[] = [];
    if (now < 0.02) for (let y = top + 7; y < foot - 3; y += 9) runs.push(`M${x0 + 8},${y} H${x0 + L - 8}`);
    else {
      const dx = h / Math.tan(now);
      const step = Math.max(9, (9.6 / Math.sin(now)));
      for (let x = x0 - dx; x < x0 + L; x += step) {
        const a = Math.max(x0 + 5, x);
        const b = Math.min(x0 + L - 5, x + dx);
        if (b - a < 2) continue;
        const Y = (v: number) => foot - ((v - x) / dx) * h;
        runs.push(`M${a.toFixed(1)},${Y(a).toFixed(1)} L${b.toFixed(1)},${Y(b).toFixed(1)}`);
      }
    }
    const tube = `M${x0 + h * 0.4},${top} H${x0 + L - h * 0.4} Q${x0 + L},${top} ${x0 + L},${cy} Q${x0 + L},${foot} ${x0 + L - h * 0.4},${foot} H${x0 + h * 0.4} Q${x0},${foot} ${x0},${cy} Q${x0},${top} ${x0 + h * 0.4},${top} Z`;
    const piece = (id: string, a: number, b: number, move: number) => svg('g', { transform: `translate(${move} 0)` },
      svg('clipPath', { id }, svg('path', { d: a ? `M${x0 + a},0 l5,${cy - 18} l-7,10 l8,12 l-7,12 l1,60 H400 V0Z` : `M0,0 H${x0 + b} l5,${cy - 18} l-7,10 l8,12 l-7,12 l1,60 H0Z` })),
      svg('g', { 'clip-path': `url(#${id})` }, svg('path', { d: tube, fill: 'url(#pc-tube)', stroke: NIGHT, 'stroke-width': 1.6 }),
        svg('clipPath', { id: `${id}t` }, svg('path', { d: tube })),
        svg('g', { 'clip-path': `url(#${id}t)` }, ...runs.map((d) => strand(d, 3.2, '#45b3bf')))));
    // Real fibers can fail before their strands are all straight: past the measured range, say so.
    const known = WINDINGS.find((w) => w.deg === deg);
    const past = !!known && !broke && pull > SPANS[known.name][1] + 1e-9;
    const verdict = broke ? 'Broken' : past ? `Real ${known.name.toLowerCase()} has broken by now` : 'In one piece';
    redraw(g,
      cream(12, 22, `Strands wound at ${deg}°`, { as: 'title' }), cream(388, 22, verdict, { anchor: 'end', color: broke || past ? lit(COL.bad) : lit(COL.good) }),
      ...(broke ? [piece('pc-a', 0, at, 0), piece('pc-b', at, L, gap)] : [piece('pc-c', 0, W, 0)]),
      tug(x0 - 6, cy, -1, COL.you, 12), tug(x0 + L + gap + 6, cy, 1, COL.you, 12),
      stitch([[x0 + rest, cy - 39], [x0 + rest, cy + 45]], LOOK.color.cream, { wide: 1.4 }),
      pale(x0 + rest - 5, 127, 'its end at rest', { anchor: 'end' }),
      // How far fibers stretch: measured bars, the strands' own limit, and the reader's pull.
      svg('rect', { x: X(0), y: 148, width: X(0.4) - X(0), height: 66, fill: '#000000', opacity: 0.18 }),
      ...[0, 0.1, 0.2, 0.3, 0.4].flatMap((v) => [svg('path', { d: `M${X(v)},148 v70`, stroke: LOOK.color.cream, 'stroke-width': 0.8, opacity: 0.2 }), pale(X(v), 231, `${Math.round(v * 100)}%`, { anchor: 'middle' })]),
      ...WINDINGS.flatMap((w, i) => {
        const [a, b] = SPANS[w.name];
        const y = 153 + i * 21;
        return [pale(66, y + 11, w.name.toLowerCase(), { anchor: 'end' }), svg('rect', { x: X(a), y, width: X(b) - X(a), height: 14, rx: 2, fill: COL.fibre, stroke: NIGHT, 'stroke-width': 1 })];
      }),
      stitch([[X(limit), 143], [X(limit), 214]], '#6fd0da', { wide: 2 }),
      svg('path', { d: `M${X(pull)},214 V146`, stroke: COL.you, 'stroke-width': 2.6 }), svg('path', { d: `M${X(pull)},149 l-6,-9 h12z`, fill: COL.you }),
      pale(12, 248, 'bars: where real fibers break'), cream(388, 248, `strands straight at ${Math.round(limit * 1000) / 10}%`, { anchor: 'end', color: '#6fd0da' }),
    );
    f.readout.textContent = (deg <= 12
      ? 'Strands that run nearly along the cell take the pull straight away. The fiber is stiff and strong but has almost no give.'
      : deg >= 30
        ? 'Strands wound steeply, like the coil of a spring, let the cell lengthen a long way as they swing toward its axis, before they pull tight.'
        : 'At a middle angle the strands swing a little toward the axis before they take the load: some give.')
      + (known ? ` ${known.name}'s strands lie at ${known.range}; measured, its fibers break at ${known.measured} stretch${known.name === 'Cotton' ? ', before the strands are all straight' : ''}.` : '');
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
