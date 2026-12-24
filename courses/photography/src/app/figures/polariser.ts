// The polarizer: a filter that turns, and what it does to a sky and to the
// glare on a lake.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { blend } from '../../../../../models/diagram-art/src/tone';
import { COL, figure, slider } from './kit';
import { CARD, LOOK } from './look';
import { rule } from './strips';

const SCENE = { x: 14, y: 14, w: 248, h: 170, water: 98 } as const;

const patch = (d: string, fill: string, opacity = 1) => svg('path', { d, fill, opacity });
/** Rocks on the lake's bed: across, down, half width, color. */
const ROCKS = [[44, 128, 20, '#8f8063'], [98, 150, 26, '#7d7059'], [150, 122, 15, '#9a8b6d'], [196, 146, 28, '#87795f'], [232, 120, 14, '#94866a'], [66, 172, 24, '#a29376'], [150, 176, 30, '#8b7c62'], [18, 156, 16, '#7a6e58']] as const;

/** The lake as the picture has it: its sky this blue, and this much glare on the water (0 to 1). */
function scene(blue: string, glare: number): SVGElement[] {
  const { x, y, w, h, water } = SCENE;
  const id = 'polariser-scene';
  return [
    svg('defs', {},
      svg('clipPath', { id }, svg('rect', { x: 0, y: 0, width: w, height: h })),
      svg('linearGradient', { id: `${id}-sky`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': blue }), svg('stop', { offset: 1, 'stop-color': blend(blue, '#e8f0f4', 0.55) })),
      svg('linearGradient', { id: `${id}-bed`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': '#28474a' }), svg('stop', { offset: 1, 'stop-color': '#4e6d5e' })),
      svg('linearGradient', { id: `${id}-glare`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': '#f6f8f9' }), svg('stop', { offset: 1, 'stop-color': '#d3dde2' }))),
    svg('rect', { x, y, width: w, height: h, fill: 'none', stroke: '#fafaf9', 'stroke-width': 6 }),
    svg('g', { transform: `translate(${x} ${y})`, 'clip-path': `url(#${id})` },
      svg('rect', { x: 0, y: 0, width: w, height: water, fill: `url(#${id}-sky)` }),
      // Clouds stay white: their light is not polarized.
      ...[[52, 34, 1], [186, 24, 0.8]].map(([cx, cy, s]) => svg('g', { transform: `translate(${cx} ${cy}) scale(${s})` },
        patch('M-38 8C-40 -2 -26 -6 -20 -3C-16 -16 4 -18 9 -7C20 -12 32 -5 30 3C38 4 38 10 32 11H-32C-36 11 -38 10 -38 8Z', '#f6f8fa'), patch('M-37 9C-20 5 10 8 35 7C36 10 34 11 32 11H-32C-35 11 -37 10 -37 9Z', '#c6ced8'))),
      patch(`M0 74C24 58 40 50 58 56C74 44 90 48 106 62C128 54 150 42 172 52C196 48 214 58 ${w} 50V${water}H0Z`, '#6d8296'),
      patch(`M0 88C30 78 60 82 90 86C130 76 180 82 ${w} 74V${water}H0Z`, '#3f5a4b'),
      svg('rect', { x: 0, y: water, width: w, height: h - water, fill: `url(#${id}-bed)` }),
      ...ROCKS.flatMap(([rx, ry, r, c]) => [svg('ellipse', { cx: rx + 2, cy: ry + 3, rx: r, ry: r * 0.42, fill: '#1c3335', opacity: 0.6 }), svg('ellipse', { cx: rx, cy: ry, rx: r, ry: r * 0.4, fill: c }), svg('ellipse', { cx: rx - r * 0.2, cy: ry - r * 0.12, rx: r * 0.55, ry: r * 0.16, fill: '#c9bc9c', opacity: 0.5 })]),
      svg('rect', { x: 0, y: water, width: w, height: h - water, fill: `url(#${id}-glare)`, opacity: (0.93 * glare).toFixed(3) }),
      ...Array.from({ length: 9 }, (_, i) => svg('rect', { x: (i * 61) % 210, y: water + 5 + i * 7.4, width: 26 + i * 4, height: 1 + i * 0.15, rx: 1, fill: '#ffffff', opacity: (0.75 * glare).toFixed(3) }))),
  ];
}

/**
 * A polariser on a lake scene with the sun low and to one side. The sky's
 * light is partly polarised, most strongly 90° from the sun; glare off the
 * water is polarised across the other way. Turning the filter darkens one
 * or cuts the other, and facing toward the sun leaves the sky as it was.
 */
export const polariserFigure = figure(['both-ways'], (_ctx, t) => {
  const f = LOOK.frame(400, 236, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let facing = 90; // degrees from the sun
  let turn = 0; // the filter's axis, degrees from horizontal
  let darkSky = false;
  let clearWater = false;

  const paint = () => {
    const th = (facing * Math.PI) / 180;
    const p = (0.75 * Math.sin(th) ** 2) / (1 + Math.cos(th) ** 2); // how polarised the sky is
    const a = (turn * Math.PI) / 180;
    const sky = (1 - p) + 2 * p * Math.sin(a) ** 2; // against no filter (both halved by the filter anyway)
    const glare = (0.2 + 1.6 * Math.cos(a) ** 2) / 1.8;
    const blue = blend('#16365f', '#a9cdf0', Math.min(1, 0.12 + 0.72 * sky));
    const level = (y: number, name: string, v: number, color: string) => [
      ink(SCENE.x, y, name),
      svg('rect', { x: 76, y: y - 9, width: 186, height: 9, rx: 2, fill: '#2b2d31', opacity: 0.22 }),
      svg('rect', { x: 76, y: y - 9, width: (186 * Math.min(1, v)).toFixed(1), height: 9, rx: 2, fill: color }),
    ];
    const [cx, cy] = [334, 70];
    redraw(
      g,
      ...scene(blue, glare),
      ...level(204, 'the sky', sky / 1.75, blue),
      ...level(224, 'the glare', glare, '#ffffff'),
      // From above: you in the middle, the sun, and the way you face.
      soft(cx, 14, 'from above', { anchor: 'middle' }),
      svg('circle', { cx, cy, r: 38, fill: '#ffffff', opacity: 0.45 }),
      svg('path', { d: `M${cx} ${cy}V${cy - 22}A22 22 0 0 1 ${(cx + 22 * Math.sin(th)).toFixed(1)} ${(cy - 22 * Math.cos(th)).toFixed(1)}Z`, fill: COL.warm, opacity: 0.25 }),
      rule(cx, cy, cx, cy - 34, CARD.light, 1.2, 0.8, '3 3'),
      svg('circle', { cx, cy: cy - 40, r: 8, fill: COL.light, stroke: '#fafaf9', 'stroke-width': 1.5 }),
      soft(cx + 13, cy - 36, 'sun', { color: CARD.light }),
      svg('g', { transform: `translate(${cx} ${cy}) rotate(${facing})` },
        rule(0, 0, 0, -28, COL.ink, 2.2), svg('path', { d: 'M0 -38l-6 11h12z', fill: COL.ink }), svg('circle', { cx: 0, cy: 0, r: 4, fill: COL.ink })),
      ink(cx, 126, `you face ${Math.round(facing)}° off`, { anchor: 'middle' }),
      // The filter in its ring; the lines are the way it lets light through.
      svg('circle', { cx, cy: 176, r: 34, fill: '#6f7780', stroke: '#2b2d31', 'stroke-width': 5 }),
      svg('g', { transform: `rotate(${-turn} ${cx} 176)` },
        ...[-20, -10, 0, 10, 20].map((dy) => { const w = Math.sqrt(29 ** 2 - dy ** 2); return rule(cx - w, 176 + dy, cx + w, 176 + dy, '#dfe6ec', dy ? 1 : 2, dy ? 0.55 : 1); }),
        svg('path', { d: `M${cx + 38} 176l9 -5v10z`, fill: CARD.time })),
      ink(cx, 228, `filter turned ${Math.round(turn)}°`, { anchor: 'middle' }),
    );
    const skySays = sky < 0.6 ? 'the sky is a deep blue' : sky > 1.15 ? 'the sky is paler than without the filter' : 'the sky is about as it was';
    const waterSays = glare < 0.3 ? 'the glare is gone and you can see the rocks on the bottom' : glare > 0.8 ? 'the water is a sheet of reflected light' : 'the glare is partly cut';
    f.readout.textContent = `Facing ${Math.round(facing)}° from the sun, the filter turned ${Math.round(turn)}°: ${skySays}, and ${waterSays}.`;
    if (sky < 0.6) darkSky = true;
    if (glare < 0.3) clearWater = true;
    if (t.goal === 'both-ways' && darkSky && clearWater) t.done();
  };

  f.controls.append(
    slider('Facing, from the sun', { min: 0, max: 180, step: 5, value: facing, show: (v) => `${v}°`, onInput: (v) => { facing = v; paint(); }, color: 'warm' }).node,
    slider('Turn the filter', { min: 0, max: 90, step: 5, value: turn, show: (v) => `${v}°`, onInput: (v) => { turn = v; paint(); }, color: 'cool' }).node,
  );
  paint();
  darkSky = false;
  return f.node;
});
