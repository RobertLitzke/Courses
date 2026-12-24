// Lesson 3, Why leaves are green: Engelmann's bacteria under a spectrum,
// light bouncing inside a leaf, and a leaf turning in autumn.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, pick, slider, toggles } from './kit';
import { cell, INK, inked, LOOK, through, wash } from './look';
import { H, LAYER, paintLeaf, RAYS, TOP, type LeafView } from './light-art';
import { bar } from './plate';

const W = 400;

const bump = (x: number, at: number, width: number) => Math.exp(-(((x - at) / width) ** 2));

/** How strongly an alga uses light of each wavelength (nanometres), 0 to 1: chlorophyll alone, or with the red seaweeds' extra pigment. */
export function uses(alga: 'green' | 'red', nm: number): number {
  const v = alga === 'green'
    ? 0.95 * bump(nm, 438, 28) + 0.45 * bump(nm, 485, 22) + 0.9 * bump(nm, 672, 22) + 0.08
    : 0.95 * bump(nm, 548, 32) + 0.45 * bump(nm, 498, 20) + 0.45 * bump(nm, 672, 20) + 0.35 * bump(nm, 438, 22) + 0.05;
  return Math.min(1, v);
}

/** An approximate colour for a wavelength of light. */
export const hue = (nm: number) => `hsl(${Math.max(0, Math.min(275, 275 - ((nm - 400) / 300) * 275))}, 85%, ${nm < 430 || nm > 680 ? 40 : 52}%)`;

/** How the prism shares out sunlight: it spreads the blue thin and crowds the red together, so Engelmann's red clump was the larger. */
const prism = (nm: number) => 0.6 + 0.4 * Math.max(0, Math.min(1, (nm - 450) / 150));
/** Share of the bacteria's places filled at each wavelength. */
const crowd = (alga: 'green' | 'red', nm: number) => uses(alga, nm) ** 2 * prism(nm);

/** What the reader should work out: bacteria gather where the alga makes oxygen, so their crowd shows which colors it uses, and an alga of another color uses others. */
export const engelmannFigure = figure(['red'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3, LOOK.dusk);
  const g = svg('g');
  const id = `rainbow-${Math.random().toString(36).slice(2, 8)}`;
  const fall = `${id}-fall`;
  const nmAt = (x: number) => 400 + ((x - 20) / 360) * 300;
  const xAt = (nm: number) => 20 + ((nm - 400) / 300) * 360;
  const stops = (o: number) => Array.from({ length: 31 }, (_, i) => svg('stop', { offset: `${(i / 30) * 100}%`, 'stop-color': hue(400 + i * 10), 'stop-opacity': o }));
  f.svg.append(svg('defs', {}, svg('linearGradient', { id }, ...stops(1)), svg('linearGradient', { id: fall }, ...stops(0.34))), g);
  const { cream, pale, lit } = LOOK;
  let alga: 'green' | 'red' = 'green';
  let seenGreen = false;
  const paint = () => {
    const shown = open();
    const rng = makeRng(1882);
    // Each bacterium is a short rod.
    let rods = '';
    for (let i = 0; i < 900; i++) {
      const [x, spread, side, turn, luck] = [22 + rng() * 356, rng(), rng(), rng() * 6.283, rng()];
      const y = 88 + (side < 0.5 ? -1 : 1) * (14 + spread ** 1.4 * 34);
      if (luck < (shown ? crowd(alga, nmAt(x)) * 0.95 : 0.2)) rods += `M${x.toFixed(1)},${y.toFixed(1)} l${(Math.cos(turn) * 3.6).toFixed(1)},${(Math.sin(turn) * 3.6).toFixed(1)} `;
    }
    const strand = alga === 'green' ? '#8fcf5a' : '#e0566e';
    const height = (nm: number) => 196 - crowd(alga, nm) * 36;
    const trace = (kind: 'green' | 'red') => Array.from({ length: 61 }, (_, i): P => [xAt(400 + i * 5), 196 - crowd(kind, 400 + i * 5) * 36]);
    const run = (pts: P[]) => `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')}`;
    redraw(g,
      cream(20, 24, alga === 'green' ? 'A strand of green alga' : 'A red seaweed'), pale(380, 24, 'rods: bacteria', { anchor: 'end' }),
      svg('rect', { x: 20, y: 36, width: 360, height: 104, fill: '#0c1d15' }), svg('rect', { x: 20, y: 36, width: 360, height: 104, fill: `url(#${fall})` }),
      ...Array.from({ length: 6 }, (_, i) => cell(50 + i * 60, 88, 59, 19, i + 4, 0.9, 0.012)).flatMap((c) => [wash(through(c, true), strand, 0.72, [0, 0]), inked(c, '#f3f6dc', 1.3, true)]),
      svg('path', { d: Array.from({ length: 54 }, () => `M${(24 + rng() * 350).toFixed(1)},${(82 + rng() * 12).toFixed(1)} h3`).join(' '), stroke: alga === 'green' ? '#2f6a2c' : '#7a1f34', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      svg('path', { d: rods, stroke: '#ffffff', 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
      svg('rect', { x: 20, y: 200, width: 360, height: 15, fill: `url(#${id})` }),
      ...([['violet 400', 20, 'start'], ['blue', xAt(475), 'middle'], ['green', xAt(535), 'middle'], ['yellow', xAt(585), 'middle'], ['red 700 nm', 380, 'end']] as const).map(([w, x, anchor]) => pale(x, 232, w, { anchor })),
      ...(shown ? [
        ...(seenGreen && alga === 'red' ? [svg('path', { d: run(trace('green')), fill: 'none', stroke: '#8fcf5a', 'stroke-width': 1.6, 'stroke-dasharray': '4 4' })] : []),
        svg('path', { d: `${run(trace(alga))} L380,196 L20,196 Z`, fill: lit(COL.o2), 'fill-opacity': 0.28 }), svg('path', { d: run(trace(alga)), fill: 'none', stroke: lit(COL.o2), 'stroke-width': 2.4 }),
        pale(xAt(alga === 'green' ? 545 : 610), alga === 'green' ? height(545) - 12 : 160, 'how many gather', { anchor: 'middle', color: lit(COL.o2) }),
      ] : []),
      pale(20, 253, 'They swim toward the oxygen the alga gives off in light.'),
    );
    if (!shown) return;
    if (alga === 'green') seenGreen = true;
    f.readout.textContent = alga === 'green'
      ? 'The bacteria crowd where the alga gives off most oxygen: under the red and the blue light. In the green, few.'
      : 'The red seaweed has an extra pigment that absorbs green, and the bacteria crowd under the green light instead.';
    if (seenGreen && alga === 'red') t.done();
  };
  const which = pick(['Green alga', 'Red seaweed'], 0, (i) => { alga = i ? 'red' : 'green'; paint(); });
  f.controls.append(which.node);
  const open = guessFirst(t, f, {
    ask: 'Engelmann spreads a tiny rainbow along a strand of green alga, among bacteria that swim toward oxygen. Where will the bacteria crowd?',
    options: ['Under the green light', 'Under the red and blue light', 'Evenly all along'],
    answer: 1,
    reveal: 'done',
    sliders: [],
    buttons: which.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Light inside a leaf -------------------------------------------------------------------------

/** How much of one pass through one layer of leaf cells each colour loses to chlorophyll. */
const PER_LAYER = { red: 0.6, green: 0.12, blue: 0.7 } as const;
/** How much longer light's path is when it bounces between cell walls and air spaces. */
const BOUNCE = 3;

/** Share of each colour a leaf of `layers` cell layers absorbs. */
export const absorbed = (color: keyof typeof PER_LAYER, layers: number, bounces: boolean) =>
  1 - Math.exp(-PER_LAYER[color] * layers * (bounces ? BOUNCE : 1));

/** What the reader should work out: green light is weakly absorbed at each crossing, so a leaf catches most of it only by keeping it bouncing inside. */
export const leafFigure = figure(['green'], (_ctx, t) => {
  let layers = 4;
  let bounces = false;
  const view: LeafView = { layers, bounces, run: 1, left: (key, n) => 1 - absorbed(key, n, bounces) };
  const art: Stage = stage(W, H, (c) => paintLeaf(c, art, view, BOUNCE), 0.4);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const flat = { edge: 'none' } as const;
  const say = { blue: 'Blue', green: 'Green', red: 'Red' } as const;
  const paint = () => {
    Object.assign(view, { layers, bounces });
    const low = TOP + layers * LAYER;
    redraw(g,
      words(268, 26, 'Absorbed', { as: 'title', ...flat }), words(268, 42, 'by the leaf', { as: 'note', ...flat }),
      ...RAYS.flatMap(({ key, color }, i) => {
        const y = [64, 104, 162][i];
        const share = absorbed(key, layers, bounces);
        return [
          words(268, y, say[key], { color, ...flat }), words(388, y, `${Math.round(share * 100)}%`, { anchor: 'end', ...flat }),
          ...bar(268, y + 7, 120, share, color, 11, LOOK.color.cream),
          ...(key === 'green' ? [svg('path', { d: `M${268 + 90},${y + 4} v17`, stroke: LOOK.color.cream, 'stroke-width': 1.6 }), words(268 + 86, y + 32, 'three-quarters', { as: 'note', color: LOOK.color.pale, anchor: 'end', ...flat })] : []),
        ];
      }),
      ...(bounces ? ['Air between the', 'cells bends light', 'back and forth: its', 'path is 3 times', 'as long.'] : ['No air gaps, as in', 'a tube of green', 'juice: light goes', 'straight through.']).map((w, i) => words(268, 210 + i * 16, w, { as: 'note', ...flat })),
      ...RAYS.map(({ key, x, color }) => { const out = Math.round((1 - absorbed(key, layers, bounces)) * 100); return words(x + 9, Math.min(H - 10, low + 24), out < 1 ? '<1% out' : `${out}% out`, { color, anchor: x > 180 ? 'middle' : 'start' }); }),
    );
    art.paint();
    const green = absorbed('green', layers, bounces);
    f.readout.textContent = bounces
      ? `Bouncing makes the light's path about three times longer, so even weakly absorbed green has many chances to be caught: the leaf takes ${Math.round(green * 100)}% of it.`
      : `Going straight through ${layers} layer${layers > 1 ? 's' : ''} of cells, most green light gets out the other side: only ${Math.round(green * 100)}% is absorbed.`;
    if (bounces && green >= 0.75) t.done();
  };
  const fall = glide((k) => { view.run = k; art.paint(); }, 0.8);
  const s = slider('Layers of cells', 1, 8, 1, layers, (v) => `${v}`, (v) => { layers = v; paint(); }, 'leaf');
  const sw = toggles(['Light bounces inside'], [false], (on) => { bounces = on[0]; paint(); fall(); });
  f.controls.append(s.node, sw.node);
  paint();
  return f.node;
});

// ---- Autumn -----------------------------------------------------------------------------------------

/** A leaf's pigments after `weeks` of autumn: chlorophyll breaks down; yellow carotenoids stay; red is made on sunny days with cool nights. */
export function autumn(weeks: number, sun: number, nightC: number) {
  const green = Math.exp(-weeks / 2.2);
  const cool = nightC <= 0 ? 0.2 : Math.max(0, Math.min(1, (12 - nightC) / 9));
  const red = Math.min(1, weeks * 0.16 * sun * cool);
  return { green, yellow: 0.6, red };
}

/** The right half of a bigleaf maple's outline, from the stalk up to its tip; a doubled point is a sharp one. */
const HALF: P[] = [[0, 0], [16, 9], [46, 22], [46, 22], [38, 3], [54, 1], [64, -14], [94, -34], [94, -34], [71, -43], [68, -59], [68, -59], [46, -51], [21, -44], [21, -44], [25, -70], [42, -80], [42, -80], [23, -92], [0, -126], [0, -126]];
const MAPLE: P[] = [...HALF, ...[...HALF].reverse().map(([x, y]): P => [-x, y])];

/** What the reader should work out: yellow was there under the green, but red has to be made, from sugar that sun makes and cool nights keep in the leaf. */
export const autumnFigure = figure(['red'], (_ctx, t) => {
  const f = LOOK.frame(W, 266, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let weeks = 0;
  let sun = 0.5;
  let night = 8;
  const place = ([x, y]: P): P => [106 + x * 1.06, 196 + y * 1.18];
  const outline = MAPLE.map(place);
  const d = through(outline, true);
  const veins = [[0, -118], [86, -31], [-86, -31], [40, 18], [-40, 18]].map(([x, y]): P[] => [[0, 0], [x * 0.5, y * 0.5 + 2], [x, y]].map((p) => place(p as P)));
  const twigs = [[0, -40, 17, -58], [0, -40, -17, -58], [0, -66, 28, -78], [0, -66, -28, -78], [42, -16, 58, -48], [-42, -16, -58, -48], [48, -18, 58, -6], [-48, -18, -58, -6]].map(([a, b, c, e]) => { const [p, q] = [place([a, b]), place([c, e])]; return `M${p.map((v) => v.toFixed(1)).join(',')} L${q.map((v) => v.toFixed(1)).join(',')}`; }).join(' ');
  const paint = () => {
    const p = autumn(weeks, sun, night);
    // One wash for each pigment, laid over one another as they are in the leaf.
    redraw(g,
      words(14, 26, weeks ? `Week ${weeks} of autumn` : 'A summer leaf', { as: 'title', color: INK, edge: 'none' }),
      inked([place([0, 0]), [105, 222], [100, 252]], INK, 4),
      wash(d, '#ecc02f', 0.82), wash(d, '#c21f3a', 0.86 * p.red * (1 - p.green)), wash(d, '#2f7a33', 0.88 * p.green),
      ...veins.map((v) => inked(v, INK, 1.8)), svg('path', { d: twigs, stroke: INK, 'stroke-width': 0.8, opacity: 0.7 }), inked(outline, INK, 2, true),
      ink(218, 26, 'Pigments in the leaf'),
      ...([['Chlorophyll', 'taken apart for its nitrogen', p.green, COL.leaf], ['Carotenoids', 'there all along, hidden', p.yellow, '#d9a91c'], ['Anthocyanins', 'made new, from sugar', p.red, '#b22234']] as const).flatMap(([name, note, v, color], i) => {
        const y = 60 + i * 68;
        return [ink(218, y, name, { color: deep(color) }), ...bar(218, y + 8, 168, v, color, 13), soft(218, y + 37, note)];
      }),
    );
    f.readout.textContent = weeks === 0
      ? 'A summer leaf: the chlorophyll is so plentiful it hides every other pigment.'
      : p.red > 0.6 && p.green < 0.3
        ? `Week ${weeks}: sunny days make plenty of sugar, and cool nights keep it in the leaf, where it is made into red pigment.`
        : p.green < 0.3
          ? `Week ${weeks}: the green ${p.green > 0.1 ? 'is going' : 'has gone'} and the yellow that was always there shows. ${sun < 0.4 ? 'Too cloudy for much red.' : night > 10 ? 'Nights too warm for much red.' : night <= 0 ? 'Hard frost kills the leaf before it makes much red.' : ''}`
          : `Week ${weeks}: the chlorophyll is being taken apart.`;
    if (p.red > 0.6 && p.green < 0.3) t.done();
  };
  const w = slider('Weeks into autumn', 0, 8, 1, weeks, (v) => `${v}`, (v) => { weeks = v; paint(); }, 'autumn');
  const s = slider('Sunny days', 0, 1, 0.05, sun, (v) => `${Math.round(v * 100)}%`, (v) => { sun = v; paint(); }, 'light');
  const n = slider('Night temperature', -4, 16, 1, night, (v) => `${v} °C`, (v) => { night = v; paint(); }, 'blue');
  f.controls.append(w.node, s.node, n.node);
  paint();
  return f.node;
});
