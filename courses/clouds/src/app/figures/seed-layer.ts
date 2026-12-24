// A layer of supercooled cloud seeded from the air. What the reader should
// work out is that more is not better: the crystals share the layer's water,
// so too few leave the cloud as it was, too many stay too small to fall, and
// only the amounts between snow a hole in it.

import { seedLayer } from '../../core/cold-cloud';
import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { fmtCount } from './cold-box';
import { flake } from './draw';
import { COL, deg, figure, slider } from './kit';
import { INK, LOOK, bands, blend, heap } from './look';
import { JUST_RIGHT, TOO_MUCH, airplane } from './seed-art';

const [W, H, TOP, BASE, GROUND, X0, X1] = [400, 312, 70, 108, 204, 130, 270];
const MID = (X0 + X1) / 2;

/** Two log scales under the layer: how many crystals, and how big each grows. */
function gauges(s: { perL: number; sizeMm: number; result: string }): SVGElement[] {
  if (s.result === 'warm') return [LOOK.cream(W / 2, 264, 'above 0 °C: no supercooled water, nothing to seed', { anchor: 'middle' })];
  const [x0, x1] = [104, 388];
  const scale = (y: number, lo: number, hi: number, v: number, zones: [number, number, string, string][], ticks: [number, string][], name: string) => {
    const at = (q: number) => x0 + ((Math.log10(q) - lo) / (hi - lo)) * (x1 - x0);
    const x = Math.max(x0, Math.min(x1, at(Math.max(v, 10 ** lo))));
    return [
      LOOK.cream(12, y + 11, name),
      ...zones.flatMap(([a, b, fill, text]) => [svg('rect', { x: at(a), y, width: at(b) - at(a), height: 16, fill }), LOOK.ink((at(a) + at(b)) / 2, y + 12, text, { anchor: 'middle', edge: 'none' })]),
      ...ticks.map(([q, text]) => LOOK.pale(at(q), y + 30, text, { anchor: 'middle' })),
      svg('path', { d: `M${x},${y + 1}l-6,-10h12Z`, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 1 }),
    ];
  };
  return [
    ...scale(228, -1, 4, s.perL, [[0.1, 0.3, '#c9c3d8', ''], [0.3, 5, '#bcd6f2', 'flurries'], [5, 3000, JUST_RIGHT, 'a hole'], [3000, 1e4, TOO_MUCH, 'veil']], [[1, '1'], [10, '10'], [100, '100'], [1000, '1,000']], 'crystals a liter'),
    ...scale(276, -1.5, 0.7, s.sizeMm, [[10 ** -1.5, 0.15, TOO_MUCH, 'too small'], [0.15, 10 ** 0.7, JUST_RIGHT, 'big enough to fall']], [[0.1, '0.1 mm'], [1, '1 mm']], 'each crystal'),
  ];
}

export const seedLayerFigure = figure(['hole'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  let lb = 0.001;
  let tempC = -10;
  let age = 9;
  const rng = makeRng(11);

  // The layer: rolls of cloud, made once. The patch goes by thinning the rolls in it.
  const rolls = Array.from({ length: 19 }, (_, i) => {
    const x = -8 + i * 23;
    const node = heap(x, BASE, 24 + rng() * 9, 15 + rng() * 3, 3 + (i % 5));
    return { x, node };
  });
  const veil = blend([0, TOP, 0, BASE], [[0, '#ffffff', 0.55], [1, '#a9b9e4', 0.5]], true);
  const silk = svg('g', { opacity: 0 }, veil.node, svg('rect', { x: X0 - 12, y: TOP + 6, width: X1 - X0 + 24, height: BASE - TOP - 8, rx: 14, fill: veil.fill }),
    ...Array.from({ length: 17 }, (_, i) => svg('path', { d: `M${X0 - 4 + i * 9},${TOP + 12}q10,8 6,${BASE - TOP - 22}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4, opacity: 0.8 })));
  const flakes = Array.from({ length: 44 }, () => ({ x: X0 + 4 + rng() * (X1 - X0 - 8), s: rng(), node: flake(0, 0, 1, LOOK.deep(COL.ice), 0.34) }));
  const snow = svg('g', {}, ...flakes.map((k) => k.node));
  const pellets = Array.from({ length: 12 }, (_, i) => ({ x: X0 + 4 + i * 12, node: svg('rect', { width: 4, height: 4, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 0.8 }) }));
  const plane = airplane();
  const live = svg('g');
  const dark = blend([0, 214, 0, H], [[0, '#3a3064'], [1, '#2a2350']], true);
  f.svg.append(
    bands(W, GROUND), svg('rect', { x: 0, y: GROUND, width: W, height: 12, fill: '#6f5f93' }), dark.node, svg('rect', { x: 0, y: GROUND + 10, width: W, height: H - GROUND - 10, fill: dark.fill }),
    line(X0, 48, X1, 48, INK.ink, 1.2, { 'stroke-dasharray': '4 4' }), line(X0, 43, X0, 53, INK.ink, 1.2), line(X1, 43, X1, 53, INK.ink, 1.2),
    LOOK.ink(MID, 18, 'seeded from here to here', { anchor: 'middle' }),
    snow, ...rolls.map((r) => r.node), silk, ...pellets.map((p) => p.node), plane, live);

  /** Place everything for this moment. Only positions and see-throughness change. */
  const place = () => {
    const s = seedLayer(lb, tempC);
    const k = Math.min(1, Math.max(0, (age - 1.6) / 3.2)); // how far the seeded patch has gone
    const eaten = s.result === 'hole' || s.result === 'overseeded' ? k : 0;
    for (const r of rolls) {
      const inside = Math.max(0, Math.min(1, ((X1 - X0) / 2 + 14 - Math.abs(r.x - MID)) / 20));
      r.node.setAttribute('opacity', (1 - inside * Math.min(1, eaten * 1.3)).toFixed(2));
    }
    silk.setAttribute('opacity', s.result === 'overseeded' ? k.toFixed(2) : '0');
    const n = k <= 0 ? 0 : s.result === 'hole' ? flakes.length : s.result === 'flurries' ? 5 : 0;
    const size = Math.max(2.6, Math.min(6.5, 2.4 + s.sizeMm * 2));
    const fall = GROUND - BASE + 14;
    flakes.forEach((q, i) => {
      const y = (age * 46 + q.s * fall * 3) % fall;
      const show = i < n && (age - 1.6) * 46 > y;
      q.node.setAttribute('transform', show ? `translate(${(q.x + y * 0.2).toFixed(1)} ${(BASE - 14 + y).toFixed(1)}) scale(${size.toFixed(1)})` : 'translate(-50 0) scale(0)');
    });
    // The airplane goes over once, at the pace of anything that travels here, and the pellets fall behind it.
    const px = Math.min(W + 60, -40 + age * 280);
    plane.setAttribute('transform', `translate(${px.toFixed(1)} 48)`);
    pellets.forEach((p, i) => {
      const since = age - (p.x + 40) / 280;
      const y = 54 + since * 90;
      p.node.setAttribute('transform', lb > 0.005 && since > 0 && y < TOP + 18 && i % (lb > 0.3 ? 1 : 3) === 0 ? `translate(${p.x} ${y.toFixed(1)})` : 'translate(-50 0)');
    });
  };
  const show = () => {
    const s = seedLayer(lb, tempC);
    const size = `${s.sizeMm >= 1 ? s.sizeMm.toFixed(1) : s.sizeMm.toFixed(2)} mm`;
    const count = fmtCount(s.perL).replace(/^./, (a) => a.toUpperCase());
    redraw(live,
      LOOK.ink(12, TOP - 6, 'a layer at'), LOOK.ink(78, TOP - 6, deg(tempC), { color: LOOK.deep(tempC < 0 ? COL.ice : COL.parcel) }),
      ...(s.result === 'hole' ? [LOOK.ink(X1 + 26, 160, 'snow')] : s.result === 'flurries' ? [LOOK.ink(X1 + 26, 160, 'a few flurries')] : s.result === 'overseeded' ? [LOOK.ink(MID, BASE + 20, 'a veil of ice too fine to fall', { anchor: 'middle' })] : []),
      ...gauges(s));
    f.readout.textContent = s.result === 'warm'
      ? `At ${deg(tempC)} the layer is not supercooled: the dry ice chills a trail for a moment, and the cloud closes behind it. Nothing changes.`
      : s.result === 'nothing'
        ? `Hardly any ice: ${fmtCount(s.perL)}. The supercooled layer carries on as it was.`
        : s.result === 'flurries'
          ? `${count}: each crystal has plenty of water to itself and grows to ${size}, but there are too few to empty the layer. A few flurries; the cloud stays.`
          : s.result === 'hole'
            ? `${count}, each growing to about ${size}: big enough to fall. In half an hour the crystals have taken the layer’s water and snowed out of it, leaving a hole.`
            : `${count}: so many that each gets only a speck of water and stays ${size} across, too small to fall. The layer turns to a veil of ice that hangs there: overseeded.`;
    if (t.goal === 'hole' && s.result === 'hole') t.done();
  };
  const motion = stir(f.node, ctx, (dt) => { age += dt; place(); }, 9);
  const restart = () => {
    age = 0;
    if (!motion.wake()) age = 9;
    show();
    place();
  };
  f.controls.append(
    slider('Dry ice', -3, 2, 0.05, -3, (v) => { const n = 10 ** v; return `${n < 0.1 ? n.toFixed(3) : n < 10 ? n.toFixed(1) : n.toFixed(0)} lb a mile`; }, (v) => { lb = 10 ** v; restart(); }, 'ice').node,
    slider('Layer temperature', -15, 3, 1, tempC, (v) => deg(v), (v) => { tempC = v; restart(); }, 'ice').node,
  );
  show();
  place();
  return f.node;
});
