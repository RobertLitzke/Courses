// Lesson 1, what soil is made of: a handful by volume, the three grain sizes
// to scale, the surface a rock gains as it is cut, and the jar test. The
// texture figures of the same lesson are in texture.ts.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { span } from '../../../../../models/diagram-art/src/type';
import { HANDFUL, mixOf, PARTICLES, SETTLED_BY } from '../../core/soil';
import { drawJar, layerTops, type JarBox } from '../scene/jar';
import { COL } from './kit';
import { grain, LOOK, pathOf, WATER } from './look';
import { f1 } from './pieces';

export { feelFigure, mixFromLayers, REGIONS, triangleFigure } from './texture';

// ---- A handful, by volume -----------------------------------------------------

/** For: working out what a handful is made of, and that half of it is not solid. A crumb of loam magnified, and the same handful as one bar. */
export function handfulDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 232);
  const rng = makeRng(4);
  const [cx, cy, R] = [100, 108, 88];
  let film = '';
  let rock = '';
  let shade = '';
  let humus = '';
  let shine = '';
  // Grains in staggered rows, each in its film of water; what is left between them is air. The areas are near the bar's shares.
  let n = 0;
  for (let row = 0, y = cy - R - 4; y < cy + R + 14; row++, y += 24) {
    for (let x = cx - R - 6 + (row % 2) * 13; x < cx + R + 14; x += 26) {
      const [gx, gy] = [x + (rng() - 0.5) * 7, y + (rng() - 0.5) * 6];
      const dark = n++ % 9 === 4;
      const pts = grain(gx, gy, dark ? 12.4 : 13.4 + rng() * 2, rng);
      film += pathOf(pts);
      if (dark) { humus += pathOf(pts); continue; }
      shade += pathOf(pts);
      rock += pathOf(pts.map(([a, b]) => [gx + (a - gx) * 0.88 - 0.5, gy + (b - gy) * 0.86 - 1]));
      shine += `M${f1(gx - 5)},${f1(gy - 12)}h4`;
    }
  }
  s.svg.append(
    svg('defs', {}, svg('clipPath', { id: 'handful-clip' }, svg('circle', { cx, cy, r: R }))),
    svg('g', { 'clip-path': 'url(#handful-clip)', 'stroke-linejoin': 'round' },
      svg('rect', { x: cx - R, y: cy - R, width: 2 * R, height: 2 * R, fill: '#f7fbf4' }),
      svg('path', { d: film, fill: WATER.loose, stroke: WATER.loose, 'stroke-width': 5.4 }),
      svg('path', { d: shade, fill: '#7d6040' }), svg('path', { d: rock, fill: '#b08d60' }),
      svg('path', { d: humus, fill: COL.organic }),
      svg('path', { d: shine, stroke: WATER.shine, 'stroke-width': 1.3, 'stroke-linecap': 'round' })),
    svg('circle', { cx, cy, r: R, fill: 'none', stroke: COL.ink, 'stroke-width': 1.3 }),
    LOOK.soft(cx, cy + R + 20, 'a crumb, magnified', { anchor: 'middle' }),
  );
  const [bx, bw, top, bh] = [246, 40, 20, 176];
  const colors = { minerals: '#b08d60', 'organic matter': COL.organic, water: WATER.loose, air: '#f7fbf4' } as const;
  const words = { minerals: LOOK.deep(COL.mineral), 'organic matter': COL.organic, water: WATER.word, air: LOOK.color.soft } as const;
  const rows = [58, 92, 132, 176];
  let y = top;
  HANDFUL.forEach(({ part, share }, i) => {
    const h = (bh * share) / 100;
    s.svg.append(
      svg('rect', { x: bx, y: f1(y), width: bw, height: f1(h), fill: colors[part] }),
      svg('path', { d: `M${bx + bw + 3},${f1(y + h / 2)}L${bx + bw + 11},${rows[i] - 4}`, stroke: LOOK.color.soft, 'stroke-width': 1 }),
      LOOK.ink(bx + bw + 15, rows[i], `${share}%`, { as: 'title', color: words[part] }),
      LOOK.ink(bx + bw + 15, rows[i] + 14, part, { color: words[part], as: 'note' }),
    );
    y += h;
  });
  s.svg.append(svg('rect', { x: bx, y: top, width: bw, height: bh, fill: 'none', stroke: COL.ink, 'stroke-width': 1.3 }));
  for (const [y0, name] of [[top, 'solid'], [top + bh / 2, 'pores']] as const) {
    s.svg.append(span(bx - 10, y0 + 2, bx - 10, y0 + bh / 2 - 2, COL.ink), LOOK.ink(bx - 18, y0 + bh / 4 + 4, name, { anchor: 'end' }));
  }
  return { node: s.node };
}

// ---- The three sizes ----------------------------------------------------------

/**
 * For: grasping how far apart the sizes are. A clay plate 0.001 mm wide, a silt
 * grain of 0.02 mm and a medium sand grain of 0.5 mm, all blown up 7,000
 * times, so the plate is a 7 mm pea, the silt a 14 cm grapefruit and the sand
 * a boulder of 3.5 m. The sand needs a second drawing, 16 times smaller, with
 * the same silt grain and a person of 1.7 m in it.
 */
export function sizesDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 246);
  const base = 176;
  const mm = 100 / 140;
  const small = 160 / 3500;
  const rng = makeRng(9);
  const ball = (x: number, r: number, fill: string, dark: string, k: number) => {
    const pts = Array.from({ length: 34 }, (_, i) => {
      const a = (i / 34) * Math.PI * 2;
      const d = r * (1 + (rng() - 0.5) * k);
      return [x + Math.cos(a) * d, base - r + Math.sin(a) * d] as const;
    });
    return [svg('path', { d: pathOf(pts), fill: dark }), svg('path', { d: pathOf(pts.map(([a, b]) => [x + (a - x) * 0.93 - r * 0.03, base - r + (b - base + r) * 0.92 - r * 0.05])), fill })];
  };
  const siltX = 104;
  const sandX = 306;
  const far = 176;
  s.svg.append(
    // The silt grain again, in the second drawing, and the lines that join the two.
    svg('path', { d: `M${siltX + 34},${base - 88}L${far + 2},${base - 7}`, stroke: LOOK.color.soft, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
    svg('path', { d: `M12,${base}H158M168,${base}H392`, stroke: COL.ink, 'stroke-width': 1.3 }),
    svg('ellipse', { cx: 36, cy: base - 1.6, rx: f1(3.5 * mm), ry: 1.2, fill: COL.clay }),
    ...ball(siltX, 70 * mm, '#9caa75', '#6f7d50', 0.03),
    ...ball(sandX, 1750 * small, '#d9a94a', '#a87722', 0.05),
    ...ball(far + 4, 70 * small, '#7c8a5c', '#6f7d50', 0),
    svg('path', { d: `M36,${base - 7}V${base - 30}`, stroke: COL.ink, 'stroke-width': 1 }),
    LOOK.soft(36, base - 35, '7 mm', { anchor: 'middle' }),
    LOOK.ink(siltX - 2, base - 50, '14 cm', { anchor: 'middle', color: '#222913' }),
    LOOK.ink(sandX + 4, base - 78, '3.5 m', { anchor: 'middle', as: 'title' }),
    person(206, base, 1700 * small),
    LOOK.soft(126, 18, 'the same, from'), LOOK.soft(126, 32, '16 times farther off'),
  );
  const under = (x: number, name: string, like: string[], real: string, color: string) => s.svg.append(
    LOOK.ink(x, base + 20, name, { anchor: 'middle', as: 'title', color: LOOK.deep(color) }),
    ...like.map((l, i) => LOOK.ink(x, base + 36 + i * 14, l, { anchor: 'middle', as: 'note' })), LOOK.soft(x, base + 36 + like.length * 14, real, { anchor: 'middle' }));
  under(36, 'clay', ['a pea'], '0.001 mm', COL.clay);
  under(siltX + 4, 'silt', ['a grapefruit'], '0.02 mm', COL.silt);
  under(sandX - 16, 'sand', ['a boulder twice your height'], '0.5 mm', COL.sand);
  return { node: s.node };
}

/** Someone standing at (x, y), `h` tall. */
function person(x: number, y: number, h: number): SVGElement {
  const k = h / 78;
  return svg('g', { transform: `translate(${x} ${y}) scale(${f1(k * 10)}) scale(0.1)`, fill: '#4b4a3a' },
    svg('circle', { cx: 0, cy: -71, r: 6.6 }),
    svg('path', { d: 'M-9,-60Q0,-65 9,-60L12,-34L8,-33L6,-48L6,-32L7,0H1.6L0,-28L-1.6,0H-7L-6,-32L-6,-48L-8,-33L-12,-34Z' }));
}

// ---- Surface ------------------------------------------------------------------

/** One cubic centimeter of rock cut into grains of each width (mm), and its total surface (6 cm² over the width in cm). */
const CUTS: { mm: number; name: string; color: string; like: string }[] = [
  { mm: 10, name: 'one cube, 1 cm', color: COL.mineral, like: 'a postage stamp' },
  { mm: 1, name: 'coarse sand, 1 mm', color: COL.sand, like: 'a playing card' },
  { mm: 0.01, name: 'silt, 0.01 mm', color: COL.silt, like: 'a doormat' },
  { mm: 0.001, name: 'clay, 0.001 mm', color: COL.clay, like: 'a big rug' },
];

/** A surface in square centimeters, said simply. */
const sayArea = (cm2: number): string => (cm2 >= 1000 ? `${+(cm2 / 10000).toPrecision(2)} m²` : `${Math.round(cm2)} cm²`);

/**
 * For: working out why clay holds so much more than sand. The surface of a
 * sugar cube's worth of rock at each cut, as squares to one scale: each
 * tenfold cut makes ten times the surface.
 */
export function surfaceDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 236);
  const [x0, yb] = [14, 222];
  const k = 208 / Math.sqrt(6 / 0.0001);
  const side = (c: (typeof CUTS)[number]) => Math.max(2, k * Math.sqrt(6 / (c.mm / 10)));
  const fills = ['#7d6040', '#e2b24f', '#b9c395', '#e3b096'];
  [...CUTS].reverse().forEach((c, i) => s.svg.append(svg('rect', { x: x0, y: f1(yb - side(c)), width: f1(side(c)), height: f1(side(c)), fill: fills[3 - i] })));
  CUTS.forEach((c, i) => {
    const y = 192 - i * 52;
    const [tx, z] = [242, side(c)];
    const from = i === 3 ? [x0 + z, y - 4] : [x0 + z, yb - z];
    s.svg.append(
      svg('path', { d: `M${f1(from[0])},${f1(from[1])}L${tx - 6},${y - 4}`, stroke: LOOK.deep(c.color), 'stroke-width': 1.3 }),
      LOOK.ink(tx, y, c.name, { color: LOOK.deep(c.color) }),
      LOOK.ink(tx, y + 15, sayArea(6 / (c.mm / 10)), { as: 'title' }),
      LOOK.soft(tx, y + 29, `about ${c.like}`),
    );
  });
  return { node: s.node };
}

// ---- The jar test -------------------------------------------------------------

/** The same jar of loam at the three times a gardener marks it. */
const JAR_TIMES: { t: number; when: string; down: string }[] = [
  { t: SETTLED_BY.sand, when: 'after 1 minute', down: 'sand is down' },
  { t: SETTLED_BY.silt, when: 'after 6 hours', down: 'silt is down' },
  { t: SETTLED_BY.clay, when: 'after 2 days', down: 'clay is down' },
];

/** For: knowing when to mark each layer, and that big grains land first. Three jars of one loam, each with a pencil mark at the top of what has settled. */
export function jarDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 238);
  const mix = mixOf(40, 20);
  JAR_TIMES.forEach(({ t, when, down }, i) => {
    const box: JarBox = { x: 20 + i * 130, y: 14, w: 88, h: 176 };
    s.svg.append(drawJar(box, mix, t));
    const tops = layerTops(box, mix, t);
    PARTICLES.forEach((p, j) => {
      if (t < SETTLED_BY[p]) return;
      const last = j === i;
      s.svg.append(svg('line', { x1: box.x + box.w - 4, y1: f1(tops[p]), x2: box.x + box.w + (last ? 14 : 9), y2: f1(tops[p]), stroke: COL.ink, 'stroke-width': last ? 2.4 : 1.3 }));
    });
    s.svg.append(
      LOOK.ink(box.x + box.w / 2, 209, when, { anchor: 'middle' }),
      LOOK.ink(box.x + box.w / 2, 225, down, { anchor: 'middle', color: LOOK.deep(COL[PARTICLES[i]]) }),
    );
  });
  return { node: s.node };
}
