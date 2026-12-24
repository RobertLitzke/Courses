// Lesson 6: the igneous rocks set out by cooling and make-up, and Bowen's order
// of crystals, which ties melting, cooling and weathering together.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { figure, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow } from './pieces';
import { swatch, type Texture } from './swatches';

const W = 400;

// ---- The igneous rocks on two axes: how fast they cooled, and what the melt was made of ---------

// What it is for: naming a rock from two things only, its grain and its color.
export const igneousStill = () => {
  const { node, svg: s } = LOOK.still(W, 318);
  const cols: { head: string; subs: [string, string]; fine: Texture; coarse: Texture }[] = [
    { head: '70% silica', subs: ['pale', ''], fine: 'rhyolite', coarse: 'granite' },
    { head: '60% silica', subs: ['in between', ''], fine: 'andesite', coarse: 'diorite' },
    { head: '50% silica', subs: ['dark: iron', 'and magnesium'], fine: 'basalt', coarse: 'gabbro' },
  ];
  const [X0, CW, SW, SH] = [106, 97, 90, 62];
  const named = (t: Texture) => t[0].toUpperCase() + t.slice(1);
  cols.forEach((c, i) => {
    const x = X0 + i * CW;
    const mid = x + SW / 2;
    s.append(
      LOOK.ink(mid, 20, c.head, { anchor: 'middle' }), ...c.subs.map((t, k) => LOOK.soft(mid, 35 + k * 14, t, { anchor: 'middle' })),
      ...([[c.fine, 60], [c.coarse, 156]] as const).flatMap(([t, y]) => [
        svg('svg', { x, y, width: SW, height: SH, viewBox: `${x} ${y} ${SW} ${SH}` }, ...swatch(t, x, y, SW, SH)),
        LOOK.ink(mid, y + SH + 18, named(t), { anchor: 'middle', as: 'title' }),
      ]),
    );
  });
  s.append(
    LOOK.soft(6, 20, 'the melt:'),
    LOOK.ink(6, 82, 'Cooled fast'), LOOK.soft(6, 97, 'at the surface:'), LOOK.soft(6, 111, 'fine grains'),
    LOOK.ink(6, 178, 'Cooled slowly'), LOOK.soft(6, 193, 'underground:'), LOOK.soft(6, 207, 'coarse crystals'),
    arrow(244, 262, 100, 262, INK, 1.6), arrow(244, 262, 388, 262, INK, 1.6),
    LOOK.ink(98, 282, 'last to crystallize'), LOOK.soft(98, 297, 'quartz, potassium'), LOOK.soft(98, 311, 'feldspar'),
    LOOK.ink(390, 282, 'first to crystallize', { anchor: 'end' }), LOOK.soft(390, 297, 'olivine, pyroxene', { anchor: 'end' }),
  );
  s.setAttribute('aria-label', 'Six igneous rocks in a grid. Across, the melt goes from rich in silica and pale to rich in iron and magnesium and dark. The top row cooled fast at the surface and is fine-grained: rhyolite, andesite, basalt. The bottom row cooled slowly underground and is coarse: granite, diorite, gabbro.');
  return { node };
};

// ---- Bowen: the order crystals form as a melt cools -----------------------------------------

interface Crystal {
  name: string;
  /** What it is called on the ladder, under its column's name. */
  short?: string;
  /** Starts to crystallize at, °C (rough, for a basalt melt cooling slowly). */
  at: number;
  color: string;
  /** Its column on the ladder. */
  x: number;
}

const [DARK, PALE, STEM] = [58, 164, 104];
const CRYSTALS: Crystal[] = [
  { name: 'olivine', at: 1250, color: '#8fae45', x: DARK },
  { name: 'pyroxene', at: 1150, color: '#4b5b45', x: DARK },
  { name: 'amphibole', at: 1000, color: '#252b28', x: DARK },
  { name: 'biotite mica', at: 850, color: '#6b4a32', x: DARK },
  { name: 'calcium-rich feldspar', short: 'calcium-rich', at: 1200, color: '#b9c3cf', x: PALE },
  { name: 'sodium-rich feldspar', short: 'sodium-rich', at: 950, color: '#e6e8ea', x: PALE },
  { name: 'potassium feldspar', at: 760, color: '#e3a99a', x: STEM },
  { name: 'white mica', at: 730, color: '#d9d2bd', x: STEM },
  { name: 'quartz', at: 700, color: '#fbf7ef', x: STEM },
];

const T_TOP = 1300;
const T_END = 650;

/** Share of the starting melt still liquid at a temperature, if each crystal is taken out as it forms. */
export const meltLeft = (t: number) => Math.max(0, Math.min(1, (t - 690) / (1260 - 690))) ** 0.85;
/** Silica in what is left of the melt, % by weight: basalt at the start, rhyolite near the end. */
export const meltSilica = (t: number) => 50 + 25 * (1 - meltLeft(t)) ** 1.25;
const lavaName = (si: number) => (si < 52 ? 'basalt' : si < 63 ? 'andesite' : si < 68 ? 'dacite' : 'rhyolite');

// What it is for: seeing that the first crystals carry the iron and magnesium
// away, so what is left of the melt drifts toward granite. The ladder is drawn
// against temperature, and the line across it is the melt now.
export const bowenFigure = figure(['quartz'], (_ctx, t) => {
  const f = LOOK.frame(W, 318, 4, LOOK.dusk);
  f.svg.setAttribute('aria-label', 'On the left a ladder of minerals against temperature, dark minerals and pale feldspars in two columns that join, then potassium feldspar, white mica and quartz. On the right a magma chamber in which the crystals pile up on the floor as the melt shrinks.');
  const g = svg('g');
  f.svg.append(g);
  let temp = T_TOP;
  const Y = (v: number) => 56 + ((T_TOP - v) / (T_TOP - T_END)) * 246;
  const link = (x1: number, t1: number, x2: number, t2: number) => line(x1, Y(t1), x2, Y(t2), LOOK.color.pale, 1.2, { opacity: 0.55 });
  const paint = () => {
    const parts: SVGElement[] = [
      LOOK.pale(10, 18, 'hottest first'),
      LOOK.cream(DARK - 8, 40, 'dark minerals'), LOOK.cream(PALE - 8, 40, 'pale feldspar'),
      ...[1300, 1100, 900, 700].flatMap((v) => [LOOK.pale(36, Y(v) + 4, `${v}°`, { anchor: 'end' }), line(40, Y(v), 256, Y(v), LOOK.color.cream, 0.8, { opacity: 0.14 })]),
      link(DARK, 1250, DARK, 850), link(PALE, 1200, PALE, 950), link(DARK, 850, STEM, 760), link(PALE, 950, STEM, 760), link(STEM, 760, STEM, 700),
      // The melt now.
      svg('rect', { x: 40, y: Y(temp), width: 216, height: Y(T_END) - Y(temp), fill: '#171b30', opacity: 0.28 }),
      line(40, Y(temp), 256, Y(temp), '#ffc27a', 2.4), svg('path', { d: `M256,${Y(temp)}l8,-5v10Z`, fill: '#ffc27a' }),
    ];
    for (const c of CRYSTALS) {
      const on = temp <= c.at;
      // The last three stand close on the scale: their names spread by a hair.
      const nudge = c.x === STEM ? (700 - c.at) / 9 - 3 : 0;
      parts.push(svg('circle', { cx: c.x, cy: Y(c.at), r: 5.6, fill: on ? c.color : '#3a3448', stroke: on ? '#ffffff' : LOOK.color.pale, 'stroke-width': on ? 1.4 : 1 }));
      parts.push((on ? LOOK.cream : LOOK.pale)(c.x + 11, Y(c.at) + 4 + nudge, c.short ?? c.name));
    }
    // The magma chamber: melt on top, crystals settled at the bottom in the order they formed.
    const [bx, by, bw, bh] = [280, 56, 106, 200];
    const left = meltLeft(temp);
    const meltH = bh * left;
    const si = meltSilica(temp);
    const hot = si < 60 ? ['#ffb04f', '#d9541f'] : si < 68 ? ['#ffc777', '#e98a3c'] : ['#ffe0a8', '#f2b766'];
    parts.push(
      svg('rect', { x: bx - 5, y: by - 5, width: bw + 10, height: bh + 10, rx: 7, fill: '#5a4342' }),
      svg('linearGradient', { id: 'bowen-melt', x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': hot[0] }), svg('stop', { offset: 1, 'stop-color': hot[1] })),
      svg('rect', { x: bx, y: by, width: bw, height: bh, fill: 'url(#bowen-melt)' }),
    );
    let y = by + bh;
    const formed = [...CRYSTALS].sort((a, b) => b.at - a.at).filter((c) => temp <= c.at);
    const solid = bh - meltH;
    // Each crystal's share of the pile: in proportion to the span it has been growing.
    const spans = formed.map((c) => c.at - Math.max(temp, T_END));
    const sum = spans.reduce((s, v) => s + v, 0) || 1;
    formed.forEach((c, i) => {
      const h = (solid * spans[i]) / sum;
      y -= h;
      if (h > 0.2) parts.push(bed([[bx, y], [bx + bw, y]], [[bx, y + h], [bx + bw, y + h]], c.color, i + 1, h > 5 ? 1 : 0.4));
    });
    parts.push(
      LOOK.cream(bx + bw / 2, 40, 'magma chamber', { anchor: 'middle' }),
      LOOK.cream(bx + bw / 2, by + bh + 26, left > 0.02 ? `${Math.round(left * 100)}% still melt` : 'all solid', { anchor: 'middle', as: 'title' }),
      ...(left > 0.02 ? [LOOK.pale(bx + bw / 2, by + bh + 42, `${Math.round(si)}% of it silica`, { anchor: 'middle' })] : []),
    );
    redraw(g, ...parts);
    const newest = formed[formed.length - 1];
    f.readout.textContent = temp >= T_TOP - 1
      ? 'A basalt melt, all liquid, at 1300 °C. Cool it, and watch what is left of the melt as each crystal sinks to the floor.'
      : left <= 0.02
        ? `${temp} °C: all solid. Quartz came last. Run the ladder the other way and heat a rock: quartz, feldspar and mica melt first, so the first melt of any crust is granite-like.`
        : `${temp} °C: ${newest ? `${newest.name} is crystallizing` : 'no crystals yet'}. The crystals take out iron and magnesium, so the ${Math.round(left * 100)}% still liquid has ${Math.round(si)}% silica; erupted now, it would make ${lavaName(si)}.`;
    if (temp <= 700 && t.goal === 'quartz') t.done();
  };
  const ts = slider('Temperature', T_END, T_TOP, 10, T_TOP, (v) => `${v} °C`, (v) => { temp = v; paint(); }, 'heat');
  ts.input.style.direction = 'rtl';
  f.controls.append(ts.node);
  paint();
  return f.node;
});
