// Lesson 6, crumb: a cut face of a bed whose grains gather into crumbs as
// roots, fungi and organic matter build them, or pack flat as digging and
// footsteps break them (painted in crumb-art.ts); and the slake test, two dry clods dropped in water, drawn at
// the moment they go in and five minutes later.

import { svg } from 'didactics/dom';
import { redraw, small, still } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glide } from '../../../../../models/diagram-art/src/sheet';
import { stage, stir, type Stage } from '../../../../../models/diagram-art/src/stage';
import { CREAM, span } from '../../../../../models/diagram-art/src/type';
import { pills } from 'didactics/figure';
import { mixOf } from '../../core/soil';
import { bedHydraulics, density, slaked, stability, type Bed } from '../../core/structure';
import { storm } from '../../core/water';
import { FACE_H, FACE_W, gapAt, paintFace, SKY_EDGE, type Face } from './crumb-art';
import { COL, figure, frame, slider, tint } from './kit';
import { LOOK } from './look';

const f1 = (n: number) => n.toFixed(1);
const LOAM = mixOf(40, 20);

/** What is done to the bed each year, one thing at a time, from kindest to harshest. */
const CARE: { name: string; does: Pick<Bed, 'disturbance' | 'trodden'>; harm: string }[] = [
  { name: 'No dig', does: { disturbance: 'none', trodden: false }, harm: '' },
  { name: 'Fork', does: { disturbance: 'fork', trodden: false }, harm: 'The fork snaps a few crumbs' },
  { name: 'Dig', does: { disturbance: 'dig', trodden: false }, harm: 'The spade shatters crumbs and cuts their threads' },
  { name: 'Till', does: { disturbance: 'till', trodden: false }, harm: 'The tiller grinds the crumbs to loose grains' },
  { name: 'Walk on', does: { disturbance: 'none', trodden: true }, harm: 'Footsteps squeeze the wide pores shut' },
];

/** A hard shower, for seeing what the bed can take: this many mm in an hour. */
const SHOWER = 30;

/**
 * For: working out what builds crumbs and what breaks them, and that the gaps
 * between crumbs are what let rain, air and roots in. A marquee: the same loam
 * as a cut face about 5 cm across, always under the same shower.
 */
export const crumbFigure = figure(['crumb'], (ctx, t) => {
  const bed: Bed = { roots: 4, om: 2, disturbance: 'dig', trodden: false };
  let care = 2;
  const faceOf = (): Face => {
    const h = bedHydraulics(LOAM, bed);
    const rain = storm(h, SHOWER, 1);
    return { crumb: stability(bed), wide: h.saturated - h.field, density: density(bed), ksat: h.ksat, pooled: rain.pooled, roots: bed.roots, om: bed.om };
  };
  let from = faceOf();
  let to = from;
  let now = from;
  let run = 0;
  const art: Stage = stage(FACE_W, FACE_H, (c) => paintFace(c, art, now, run), 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const over = svg('g');
  art.svg.append(over);
  const water = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 6);
  const move = glide((k) => {
    now = Object.fromEntries(Object.entries(to).map(([key, v]) => [key, from[key as keyof Face] + (v - from[key as keyof Face]) * k])) as unknown as Face;
    art.paint();
  }, 0.6);

  const bar = (x: number, name: string, v: number, color: string, say: string) => [
    LOOK.pale(x, 309, name),
    svg('rect', { x, y: 315, width: 112, height: 5, rx: 2.5, fill: 'rgba(248,240,216,0.16)' }),
    svg('rect', { x, y: 315, width: f1(112 * Math.max(0.02, Math.min(1, v))), height: 5, rx: 2.5, fill: color }),
    LOOK.cream(x, 338, say, { as: 'title' }),
  ];
  const words = () => {
    const h = bedHydraulics(LOAM, bed);
    const s = to.crumb;
    const pores = Math.round(h.saturated * 100);
    const drains = Math.round(h.ksat);
    const lost = Math.round(to.pooled);
    const gap = gapAt(to);
    const [gx, gy] = gap.at;
    redraw(over,
      LOOK.cream(12, 22, `${SHOWER} mm of rain in an hour`, { edge: SKY_EDGE }),
      LOOK.pale(12, 38, lost ? `${lost} mm pools or runs off` : 'all of it soaks in', { edge: SKY_EDGE }),
      span(348, 18, 388, 18, CREAM), LOOK.pale(368, 36, '5 mm', { anchor: 'middle', edge: SKY_EDGE }),
      svg('path', { d: `M${f1(gx)},62 V${f1(gy)}`, stroke: SKY_EDGE, 'stroke-width': 3 }), svg('path', { d: `M${f1(gx)},62 V${f1(gy)}`, stroke: CREAM, 'stroke-width': 1.2 }), svg('circle', { cx: f1(gx), cy: f1(gy), r: 2.8, fill: CREAM, stroke: SKY_EDGE }),
      LOOK.cream(gx, 57, gap.air ? 'wide gap: holds air' : 'narrow gap: stays full of water', { anchor: 'middle', edge: SKY_EDGE }),
      ...bar(14, 'crumb', s, '#c98f56', s > 0.7 ? 'strong' : s > 0.35 ? 'fair' : 'weak'),
      ...bar(144, 'pore space', (h.saturated - 0.3) / 0.35, '#a9cdd2', `${pores}%`),
      ...bar(274, 'drains', Math.log10(Math.max(1, h.ksat)) / 1.8, '#5aa5dc', `${drains} mm/h`),
    );
    const good = s > 0.7 && !bed.trodden;
    const harm = CARE[care].harm;
    f.readout.textContent = good
      ? `Roots, fungal threads and humus bind the grains into rounded crumbs. The wide gaps between them take in ${lost ? 'nearly all' : 'all'} the rain, then fill with air.`
      : harm && s <= 0.7
        ? `${harm}, faster than roots and compost rebuild them. ${lost ? `${lost} of the ${SHOWER} mm of rain can’t get in.` : 'The rain still soaks in.'}`
        : bed.trodden
          ? `The crumbs are strong, but footsteps press them together. Pore space is ${pores}%, and air and roots have less room.`
          : s < 0.35
            ? `Little holds the grains together, so they pack flat. ${lost} of the ${SHOWER} mm of rain can’t get in.`
            : `Crumbs are forming and the gaps between them are opening. ${lost ? `${lost} of the ${SHOWER} mm of rain can’t get in yet.` : 'The rain soaks in.'} More roots or compost would help.`;
    if (t.goal === 'crumb' && good) t.done();
  };
  const change = (slow: boolean) => {
    from = now;
    to = faceOf();
    words();
    water.wake();
    if (slow) return move();
    from = now = to;
    art.paint();
  };
  f.controls.append(
    slider('Months with roots', 0, 12, 1, bed.roots, (v) => `${v} a year`, (v) => { bed.roots = v; change(false); }, 'leaf').node,
    slider('Organic matter', 1, 8, 0.5, bed.om, (v) => `${v}%`, (v) => { bed.om = v; change(false); }, 'organic').node,
    pills('Each year', { options: CARE.map((c) => c.name), value: care, onInput: (i) => { care = i; Object.assign(bed, CARE[i].does); change(true); } }).node,
  );
  words();
  return f.node;
});

// ---- The slake test -----------------------------------------------------------

const SLAKE_BEDS: { name: string; bed: Bed }[] = [
  { name: 'Dug every year, bare in winter', bed: { roots: 5, om: 2, disturbance: 'dig', trodden: false } },
  { name: 'No dig, mulched, cover crop', bed: { roots: 11, om: 5, disturbance: 'none', trodden: false } },
];

/** A dry clod sitting on a mesh in a glass of water: an intact lump, crumbling to a heap of mud below as it slakes. */
function clod(x: number, base: number, whole: number, rng: () => number, scale = 1): SVGElement[] {
  const out: SVGElement[] = [];
  const r = 26 * scale * Math.sqrt(Math.max(0.02, whole));
  // The heap of fallen grains on the bottom grows as the clod shrinks.
  const heap = 1 - whole;
  const hw = 40 * scale * heap;
  out.push(svg('path', { d: `M${f1(x - hw - 6)},${base + 60} q${f1(hw + 6)},${f1(-22 * scale * heap - 2)} ${f1(2 * hw + 12)},0 z`, fill: '#7a5a3a' }));
  if (whole > 0.03) {
    let d = '';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rr = r * (0.8 + rng() * 0.3);
      d += `${i ? 'L' : 'M'}${f1(x + Math.cos(a) * rr)},${f1(base - rr * 0.8 + Math.sin(a) * rr * 0.8)}`;
    }
    out.push(svg('path', { d: d + 'Z', fill: COL.soil }));
  }
  // Cloudy water when grains are falling.
  if (scale === 1 && heap > 0.02 && whole > 0.02) out.push(svg('ellipse', { cx: x, cy: base + 22, rx: 22 * scale, ry: 16 * scale, fill: tint('#7a5a3a', 0.12 * Math.min(1, heap * 3)) }));
  return out;
}

/** Each bed's clod in its glass, just dropped in and five minutes later. */
export function slakeDiagram(): { node: HTMLElement } {
  const W = 400;
  const H = 224;
  const s = still(W, H);
  s.svg.append(svg('rect', { x: 0, y: 0, width: W, height: H, fill: COL.paper }));
  const rng = makeRng(2);
  SLAKE_BEDS.forEach((b, i) => {
    const mid = 100 + i * 200;
    for (const [k, secs] of [[0, 0], [1, 300]] as const) {
      const x = mid - 46 + k * 92;
      const base = 96;
      s.svg.append(
        svg('rect', { x: x - 42, y: 40, width: 84, height: 128, rx: 6, fill: tint(COL.water, 0.18), stroke: COL.soft }),
        svg('line', { x1: x - 34, y1: base + 2, x2: x + 34, y2: base + 2, stroke: COL.soft, 'stroke-width': 2, 'stroke-dasharray': '2 3' }),
        ...clod(x, base, slaked(stability(b.bed), secs), rng, 0.8),
        small(x, 32, secs ? 'after 5 min' : 'dropped in', { anchor: 'middle', soft: true }),
      );
    }
    s.svg.append(small(mid, 186, b.name.split(',')[0], { anchor: 'middle', bold: true }), small(mid, 199, b.name.split(',').slice(1).join(',').trim(), { anchor: 'middle', soft: true }));
  });
  return { node: s.node };
}
