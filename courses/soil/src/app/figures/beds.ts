// Lesson 10, raised beds: a freshly filled bed in cross-section and how far its
// surface sinks over three years, from the share of compost in the mix and
// the logs and branches buried under it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { blend } from '../../../../../models/diagram-art/src/tone';
import { left, sunk, type Fill } from '../../core/beds';
import { figure, slider } from './kit';
import { grit, LOOK } from './look';
import { BODY, f1, layer } from './pieces';

/**
 * For: working out which fill keeps its level, and why compost and logs do not.
 * A 30 cm bed as it stands after three years, with the slice it lost in each
 * year left as a ghost above it.
 */
export const settleFigure = figure(['firm'], (_ctx, t) => {
  const W = 400;
  const H = 238;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const [bx, bw, cm, rim] = [52, 206, 5.4, 42];
  const fill: Fill = { depth: 30, compost: 1, wood: 0 };
  const floor = rim + fill.depth * cm;
  f.svg.append(svg('path', { d: layer(-4, floor, 408, H - floor + 8, 5, 1.2), fill: '#a58a60' }), g);
  // The topsoil's grains, drawn once and cut to whatever is left of the bed.
  const cut = svg('path', {});
  const grains = svg('g', { 'clip-path': 'url(#settle-cut)' }, grit(bx, rim, bw, floor - rim, { sand: 40, silt: 40, clay: 20 }, 3));
  f.svg.insertBefore(svg('defs', {}, svg('clipPath', { id: 'settle-cut' }, cut)), f.svg.firstChild);

  const paint = () => {
    const drops = [1, 2, 3].map((y) => sunk(fill, y));
    const levels = [0, ...drops].map((d) => rim + d * cm);
    const now = levels[3];
    // What is left of the wood, at the bottom, squashed as it rots.
    const wood = fill.depth * fill.wood * left('wood', 3) * cm;
    const body = blend('#7d5c3a', BODY.humus, fill.compost);
    const shapes: SVGElement[] = [
      ...[1, 2, 3].map((k) => svg('rect', { x: bx, y: f1(levels[k - 1]), width: bw, height: f1(levels[k] - levels[k - 1]), fill: '#a5855a', opacity: [0.26, 0.4, 0.56][k - 1] })),
      svg('path', { d: layer(bx, now, bw, floor - now, 9, 1.4), fill: body }),
    ];
    cut.setAttribute('d', layer(bx, now, bw, floor - now, 9, 1.4));
    grains.setAttribute('opacity', (0.9 * (1 - fill.compost)).toFixed(2));
    shapes.push(grains);
    if (wood > 0) {
      shapes.push(svg('rect', { x: bx, y: f1(floor - wood), width: bw, height: f1(wood), fill: '#33220f' }));
      const r = Math.min(13, wood / 2 - 1);
      const n = Math.floor(bw / (r * 2.5));
      for (let i = 0; i < n; i++) {
        const x = bx + (bw * (i + 0.5)) / n;
        const y = floor - r - 1 - (i % 2 ? Math.max(0, wood - 2 * r - 2) : 0);
        shapes.push(svg('circle', { cx: f1(x), cy: f1(y), r: f1(r), fill: '#7a5533' }), svg('circle', { cx: f1(x), cy: f1(y), r: f1(r * 0.8), fill: '#b98d5c' }), svg('circle', { cx: f1(x), cy: f1(y), r: f1(r * 0.4), fill: 'none', stroke: '#8a6440', 'stroke-width': 1 }));
      }
      shapes.push(LOOK.ink(bx + bw + 20, floor - 6, 'logs, rotting'));
    }
    // The boards, and a rule up the side.
    for (const x of [bx - 12, bx + bw]) shapes.push(svg('rect', { x, y: rim - 14, width: 12, height: floor - rim + 14, fill: '#8a6440' }), svg('rect', { x, y: rim - 14, width: 12, height: 3, fill: '#c49a6c' }));
    for (const v of [0, 5, 10, 15, 20, 25, 30]) {
      const y = rim + v * cm;
      shapes.push(svg('path', { d: `M${bx - 15},${f1(y)}h-${v % 10 ? 4 : 7}`, stroke: LOOK.color.soft, 'stroke-width': 1.2 }));
      if (!(v % 10)) shapes.push(LOOK.soft(bx - 25, y + 4, String(v), { anchor: 'end' }));
    }
    shapes.push(LOOK.soft(4, 16, 'cm down'), LOOK.ink(bx + bw / 2, rim - 7, 'filled to here', { anchor: 'middle' }), svg('path', { d: `M${bx},${rim}h${bw}`, stroke: LOOK.color.ink, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
    let at = 0;
    drops.forEach((d, i) => {
      const y = levels[i + 1];
      at = Math.max(at + 17, y + 4);
      shapes.push(
        svg('path', { d: `M${bx},${f1(y)}h${bw}`, stroke: LOOK.color.ink, 'stroke-width': i === 2 ? 2.4 : 1.3 }),
        svg('path', { d: `M${bx + bw + 13},${f1(y)}L${bx + bw + 23},${f1(at - 4)}`, stroke: LOOK.color.soft, 'stroke-width': 1 }),
        i ? LOOK.soft(bx + bw + 27, at, `year ${i + 1}: ${f1(d)} cm`) : LOOK.ink(bx + bw + 27, at, `year 1: ${f1(d)} cm`),
      );
    });
    redraw(g, ...shapes);
    const first = drops[0];
    f.readout.textContent = `A 30 cm bed filled with ${Math.round(fill.compost * 100)}% compost${fill.wood ? ` over ${Math.round(fill.wood * 100)}% buried wood` : ''} sinks ${f1(first)} cm in its first year and ${f1(drops[2])} cm by the end of its third.` +
      (fill.wood ? ' Soil falls into the gaps as the logs rot, so it keeps sinking.' : first > 6 ? ' Soil life eats compost every year, so a bed made mostly of compost keeps shrinking.' : ' Mineral topsoil does not rot, so after the first season this bed barely moves.');
    if (t.goal === 'firm' && first < 5) t.done();
  };

  f.controls.append(
    slider('Compost in the mix', 0, 100, 10, 100, (v) => `${v}%, the rest topsoil`, (v) => { fill.compost = v / 100; paint(); }, 'organic').node,
    slider('Logs underneath', 0, 50, 10, 0, (v) => (v ? `${v}% of the depth` : 'none'), (v) => { fill.wood = v / 100; paint(); }, 'mineral').node,
  );
  paint();
  return f.node;
});
