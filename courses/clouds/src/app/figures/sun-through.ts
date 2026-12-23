// How sunlight gets through cloud: a lump that shades its own underside as it
// thickens, and the Sun behind three sheets, thin to thick.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { mix } from '../../../../../models/diagram-art/src/paint';
import { redraw } from './draw';
import { lump } from './floors';
import { COL, figure, slider, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, TONES, blend, lobes, type Pt } from './look';
import { bend, flow, rainfall } from './storm-art';

// ---- A cloud that shades itself -------------------------------------------------------
// What the reader should work out: the thicker the lump, the more sunlight it
// bounces back up and the less is left for its underside.

/** The share of sunlight that comes out of the bottom of a cloud `deep` meters thick: about 45 optical depths a kilometer, most of it scattered onward. */
const through = (deep: number) => 1 / (1 + 0.1 * 0.045 * deep);

export const shadowFigure = figure(['shade'], (_ctx, t) => {
  const [W, H, BASE, CX] = [400, 300, 200, 124];
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const sky = blend([0, 0, 0, 1], [[0, '#5d72b4'], [1, '#8a86bd']]);
  const EYE: Pt = [312, 128];
  f.svg.append(sky.node, svg('clipPath', { id: 'shadow-eye' }, svg('circle', { cx: EYE[0], cy: EYE[1], r: 66 })), g);
  const rays = [-60, -36, -12, 12, 36, 60];
  const paint = (deep: number) => {
    const tall = 8 + deep * 0.1;
    const out = through(deep);
    const dark = Math.min(1, Math.max(0, (deep - 160) / 900));
    const all = lobes(CX, BASE, tall, 80, 5);
    const belly = mix(TONES.lit, '#4f4482', Math.min(1, dark * 1.05));
    const body = blend([0, BASE - tall - 8, 0, BASE], [[0, '#fff8ec'], [0.35, mix('#fff8ec', TONES.mid, dark)], [0.68, mix(TONES.lit, '#a48fc2', dark)], [1, belly]], true);
    const lit = blend([0.8, 0, 0.3, 0.9], [[0, '#fffaf0', 0.9], [0.4, '#fff3e4', 0.5], [0.8, '#fff3e4', 0]]);
    const top = (x: number) => Math.min(BASE - 6, ...all.filter(([cx, , r]) => Math.abs(cx - x) < r).map(([cx, cy, r]) => cy - Math.sqrt(r * r - (cx - x) ** 2)));
    redraw(g,
      body.node, lit.node,
      // Sunlight down to the lump, some of it bounced back, and what is left below.
      ...rays.map((x) => line(CX + x, 44, CX + x, top(CX + x) + 5, NIGHT.sun, 5, { opacity: 0.9 })),
      ...rays.map((x) => line(CX + x, BASE - 3, CX + x, 262, NIGHT.sun, 5 * out, { opacity: 0.35 + 0.6 * out })),
      svg('clipPath', { id: 'shadow-base' }, svg('rect', { x: 0, y: 0, width: 240, height: BASE })),
      svg('g', { 'clip-path': 'url(#shadow-base)' },
        svg('g', { fill: body.fill }, svg('rect', { x: CX - 66, y: BASE - Math.min(tall * 0.6, 40), width: 132, height: 60, rx: Math.min(tall * 0.3, 18) }), ...all.map(([x, y, r]) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1) }))),
        ...all.filter(([, y]) => y < BASE - tall * 0.45).map(([x, y, r]) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), fill: lit.fill }))),
      ...([-1, 1] as const).map((s) => { const y = top(CX + s * 48) - 2; return flow(bend([CX + s * 48, y], [CX + s * 60, y - 34], [CX + s * 96, Math.max(38, y - 42)]), NIGHT.sun, 2 + 7 * (1 - out), '#54457f'); }),
      // Looking up at it.
      svg('g', { 'clip-path': 'url(#shadow-eye)' }, svg('rect', { x: EYE[0] - 70, y: EYE[1] - 70, width: 140, height: 140, fill: sky.fill }), lump(EYE[0], EYE[1], 104, dark, 12)),
      svg('circle', { cx: EYE[0], cy: EYE[1], r: 66, fill: 'none', stroke: INK.cream, 'stroke-width': 2 }),
      LOOK.cream(CX, 28, 'sunlight', { anchor: 'middle', color: NIGHT.sun }),
      LOOK.cream(CX, 282, out > 0.6 ? 'most gets through' : out > 0.3 ? 'less gets through' : 'little gets through', { anchor: 'middle', color: NIGHT.sun }),
      LOOK.cream(EYE[0], 214, 'the same lump', { anchor: 'middle' }), LOOK.pale(EYE[0], 230, 'seen from below', { anchor: 'middle' }),
    );
    const kind = deep < 200 ? 'cirrocumulus' : deep < 700 ? 'altocumulus' : 'stratocumulus';
    f.readout.textContent = kind === 'cirrocumulus'
      ? 'Thin lumps let the light through: pure white, no shading at all. High cloud never has self-shadows.'
      : kind === 'altocumulus'
        ? 'Thicker lumps bounce more of the light back: gray shading on their undersides. Altocumulus is usually shaded on part of each lump.'
        : 'Thick lumps bounce most of the light back: dark gray bellies. Low, thick cloud such as stratocumulus has the darkest shading.';
    if (t.goal === 'shade' && deep >= 700) t.done();
  };
  f.controls.append(slider('Thickness', 50, 1400, 10, 100, (v) => `${v.toLocaleString('en-US')} m deep`, paint, 'sun').node);
  paint(100);
  return f.node;
});

// ---- The Sun through three sheets -------------------------------------------------------

export const sunThroughDiagram: FigureFactory = () => {
  const [W, H, SKY, GROUND, WIDE] = [400, 296, 176, 212, 400 / 3];
  const d = LOOK.still(W, H, LOOK.dusk);
  const sheets = [
    { name: 'cirrostratus', says: ['a sharp sun, a halo,', 'and shadows'], sky: ['#6f86c6', '#a8a6d2'], land: '#7d6a8f' },
    { name: 'altostratus', says: ['as through frosted', 'glass: no halo,', 'no shadows'], sky: ['#8c86ae', '#aba0bd'], land: '#66587c' },
    { name: 'nimbostratus', says: ['no sun at all,', 'steady rain or', 'snow'], sky: ['#4a426f', '#6d5f86'], land: '#443a60' },
  ] as const;
  sheets.forEach((s, i) => {
    const [x, cx] = [i * WIDE, i * WIDE + WIDE / 2];
    const sky = blend([0, 0, 0, 1], [[0, s.sky[0]], [1, s.sky[1]]]);
    const id = `sheet-${i}`;
    const [sunY, pole] = [70, cx - 14];
    const disc = (r: number, fill: string, opacity = 1) => svg('circle', { cx, cy: sunY, r, fill, opacity });
    const bandsOf = (color: string, alpha: number) => [0, 1, 2, 3, 4].map((k) => svg('path', { d: `M${x - 4},${14 + k * 36} C${x + 40},${4 + k * 36 + (i + k) * 2} ${x + 90},${26 + k * 36 - i * 3} ${x + WIDE + 4},${12 + k * 36} v14 C${x + 90},${42 + k * 36} ${x + 44},${22 + k * 36} ${x - 4},${30 + k * 36}Z`, fill: color, opacity: alpha }));
    d.svg.append(sky.node,
      svg('clipPath', { id }, svg('rect', { x, y: 0, width: WIDE, height: GROUND })),
      svg('g', { 'clip-path': `url(#${id})` },
        svg('rect', { x, y: 0, width: WIDE, height: SKY, fill: sky.fill }),
        ...(i === 0
          ? [...bandsOf('#ffffff', 0.13), disc(50, '#5f74b4', 0.35), svg('circle', { cx, cy: sunY, r: 52, fill: 'none', stroke: '#ffffff', 'stroke-width': 4, opacity: 0.85 }), svg('circle', { cx, cy: sunY, r: 49.4, fill: 'none', stroke: '#ffc9ab', 'stroke-width': 1.6, opacity: 0.9 }), disc(20, NIGHT.sun, 0.35), disc(9, '#fffbe6')]
          : i === 1
            ? [disc(46, '#f3e3cf', 0.16), disc(34, '#f8e6cd', 0.22), disc(24, '#fdecd0', 0.3), disc(15, '#fff3dc', 0.42), ...bandsOf('#7c739f', 0.2)]
            : [...bandsOf('#332b58', 0.34), rainfall(x + 4, x + WIDE + 6, 92, SKY + 6, { step: 11, slant: -8, color: NIGHT.rain })]),
        svg('rect', { x, y: SKY, width: WIDE, height: GROUND - SKY, fill: s.land }),
        // A post, and the shadow it throws only under the first sheet.
        ...(i === 0 ? [svg('path', { d: `M${pole - 2.5},${SKY + 12} L${pole + 2.5},${SKY + 12} L${pole + 44},${SKY + 30} L${pole + 35},${SKY + 31}Z`, fill: '#2c2458', opacity: 0.75 })] : []),
        svg('rect', { x: pole - 3, y: SKY - 30, width: 6, height: 43, rx: 1.5, fill: i === 2 ? '#2c2458' : COL.ground }),
        ...(i < 2 ? [line(pole + 2, SKY - 29, pole + 2, SKY + 11, i ? '#a895b8' : '#ffd9a8', 1.6)] : [])),
      LOOK.cream(cx, GROUND + 22, s.name, { anchor: 'middle' }),
      ...s.says.map((w, k) => LOOK.pale(cx, GROUND + 39 + k * 15, w, { anchor: 'middle' })),
    );
  });
  d.svg.append(...[1, 2].map((i) => line(i * WIDE, 0, i * WIDE, GROUND, INK.cream, 2)));
  return { node: d.node };
};
