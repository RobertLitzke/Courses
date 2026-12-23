// Lesson 6, crumb: a cut face of a bed whose grains gather into crumbs as
// roots, fungi and organic matter build them, or pack flat as digging and
// footsteps break them (painted in crumb-art.ts); and the slake test, two dry clods dropped in water, drawn at
// the moment they go in and five minutes later.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glide } from '../../../../../models/diagram-art/src/sheet';
import { stage, stir, type Stage } from '../../../../../models/diagram-art/src/stage';
import { CREAM, span } from '../../../../../models/diagram-art/src/type';
import { pills } from 'didactics/figure';
import { mixOf } from '../../core/soil';
import { bedHydraulics, density, slaked, stability, type Bed } from '../../core/structure';
import { storm } from '../../core/water';
import { FACE_H, FACE_W, gapAt, paintFace, SKY_EDGE, type Face } from './crumb-art';
import { blend } from '../../../../../models/diagram-art/src/tone';
import { COL, figure, frame, slider } from './kit';
import { grain, LOOK, pathOf } from './look';
import { BODY, lump } from './pieces';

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

/** For: telling strong crumbs from weak by what a dry clod does in water. Each bed's clod on a mesh in its glass, just dropped in and five minutes later. */
export function slakeDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 252);
  const [top, floor, mesh] = [34, 174, 104];
  SLAKE_BEDS.forEach((b, i) => {
    const mid = 100 + i * 200;
    const rich = b.bed.om > 3;
    for (const [k, secs] of [[0, 0], [1, 300]] as const) {
      const x = mid - 46 + k * 92;
      const whole = slaked(stability(b.bed), secs);
      const lost = 1 - whole;
      const rng = makeRng(20 + i);
      const r = 27 * Math.sqrt(whole);
      const mud = blend(rich ? BODY.rich : BODY.poor, '#1b110a', 0.1);
      let falling = '';
      for (let n = 0; n < lost * 46; n++) falling += pathOf(grain(x + (rng() - 0.5) * 50 * (0.5 + lost / 2), mesh + 4 + rng() * 52, 0.8 + rng() * 1.3, rng));
      const heap = 4 + 20 * lost;
      s.svg.append(
        svg('rect', { x: x - 40, y: top + 10, width: 80, height: floor - top - 10, fill: COL.waterPale }),
        ...(lost > 0.02 ? [
          svg('rect', { x: x - 40, y: mesh, width: 80, height: floor - mesh, fill: mud, opacity: (0.42 * lost).toFixed(2) }),
          svg('path', { d: falling, fill: mud }),
          svg('path', { d: `M${x - 36},${floor - 2}C${x - 20},${floor - 3 - heap * 0.5} ${x - 14},${floor - 2 - heap} ${x},${floor - 2 - heap}C${x + 14},${floor - 2 - heap} ${x + 20},${floor - 3 - heap * 0.5} ${x + 36},${floor - 2}Z`, fill: mud }),
        ] : []),
        svg('path', { d: `M${x - 39},${mesh}H${x + 39}`, stroke: COL.ink, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }),
        ...(whole > 0.05 ? [lump(x, mesh - r * 0.86, r, r * 0.86, 30 + i, { body: rich ? BODY.rich : BODY.poor, humus: rich ? 0.8 : 0.1 })] : []),
        svg('path', { d: `M${x - 41},${top}V${floor - 5}Q${x - 41},${floor + 1} ${x - 35},${floor + 1}H${x + 35}Q${x + 41},${floor + 1} ${x + 41},${floor - 5}V${top}`, fill: 'none', stroke: '#6d7f7a', 'stroke-width': 2 }),
        LOOK.soft(x, 24, secs ? 'after 5 min' : 'dropped in', { anchor: 'middle' }),
        ...(secs ? [LOOK.ink(x, floor + 17, whole < 0.01 ? 'all mud' : `${Math.round(whole * 100)}% whole`, { anchor: 'middle' })] : []),
      );
    }
    const cut = b.name.indexOf(', ');
    const [name, rest] = [b.name.slice(0, cut), b.name.slice(cut + 2)];
    s.svg.append(LOOK.ink(mid, floor + 40, name, { anchor: 'middle', as: 'title' }), LOOK.soft(mid, floor + 56, rest, { anchor: 'middle' }));
  });
  return { node: s.node };
}
