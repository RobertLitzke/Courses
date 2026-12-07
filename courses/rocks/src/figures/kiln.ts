// Lesson 6: porcelain from three minerals. The reader sets the share of
// feldspar in a clay body (kaolin and quartz making up the rest) and the kiln
// temperature. Feldspar is the flux: from about 1,150 °C it starts to melt,
// and the melt glues the clay and quartz grains together and fills the pores.
// The model counts the melt as the feldspar share times how far the kiln is
// above that point (full by about 1,350 °C). Too little melt leaves a porous,
// chalky body that soaks up water; enough (roughly 12 to 30 percent of the
// body) gives hard, white, translucent porcelain; more and the cup sags in
// the kiln. Classic hard-paste porcelain is about half kaolin, a quarter
// feldspar and a quarter quartz, fired near 1,350 °C. The thresholds are
// rounded for the figure.
// Goal 'porcelain': make a translucent cup that holds its shape.

import { svg } from 'didactics/dom';
import { label, redraw } from 'didactics/draw';
import { COL, figure, frame, slider, tint } from './kit';

/** Share of the body that is melt, from the feldspar share (0 to 1) and the kiln temperature (°C). */
export function meltShare(feldspar: number, temp: number): number {
  return feldspar * Math.min(1.2, Math.max(0, (temp - 1150) / 200));
}

export type Body = 'porous' | 'porcelain' | 'slumped';
export const bodyOf = (feldspar: number, temp: number): Body => {
  const m = meltShare(feldspar, temp);
  return m < 0.12 ? 'porous' : m <= 0.3 ? 'porcelain' : 'slumped';
};

const W = 400;
const H = 190;

export const kilnFigure = figure(['porcelain'], (ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let feld = 0.1;
  let temp = 1200;
  const imperial = ctx.save.units === 'imperial';
  const sayT = (c: number) => (imperial ? `${Math.round((c * 9) / 5 + 32)} °F` : `${c} °C`);

  const paint = () => {
    const body = bodyOf(feld, temp);
    const m = meltShare(feld, temp);
    const parts: SVGElement[] = [];
    // A candle behind the cup, which shows through only porcelain.
    parts.push(svg('rect', { x: 285, y: 60, width: 10, height: 70, fill: '#f3ead6', stroke: COL.soft }), svg('path', { d: 'M290,46 q6,8 0,14 q-6,-6 0,-14 Z', fill: COL.light }));
    const sag = body === 'slumped' ? Math.min(30, (m - 0.3) * 120 + 8) : 0;
    const cup = `M220,${60 + sag} Q225,${130 + sag / 2} 290,140 Q355,${130 + sag / 2} 360,${60 + sag * 1.3} Z`;
    const fill = body === 'porous' ? '#e8dfcf' : body === 'porcelain' ? '#fbfbf7' : '#f1efe6';
    parts.push(svg('path', { d: cup, fill, stroke: COL.ink, 'stroke-width': 1.5 }));
    if (body === 'porcelain') parts.push(svg('ellipse', { cx: 290, cy: 95, rx: 22, ry: 30, fill: tint(COL.light, 0.35) }), svg('path', { d: 'M240,72 Q245,110 270,128', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.9 }));
    if (body === 'porous') for (let i = 0; i < 40; i++) parts.push(svg('circle', { cx: 235 + ((i * 37) % 110), cy: 70 + ((i * 53) % 55), r: 0.9, fill: COL.soft, opacity: 0.6 }));
    parts.push(svg('ellipse', { cx: 290, cy: 60 + sag * 0.6, rx: 70, ry: 8 + sag * 0.1, fill: 'none', stroke: COL.ink, 'stroke-width': 1.2 }));
    // The body's make-up.
    const kaolin = (1 - feld) * 0.66;
    const quartz = 1 - feld - kaolin;
    const bar = (y: number, name: string, share: number, color: string) => [
      svg('rect', { x: 20, y, width: Math.max(1, share * 90), height: 10, fill: color, stroke: COL.ink, 'stroke-width': 0.5 }),
      label(116, y + 9, `${name} ${Math.round(share * 100)}%`, { size: 'small' }),
    ];
    parts.push(label(20, 22, 'The clay body', { bold: true }), ...bar(34, 'kaolin', kaolin, '#efe9dc'), ...bar(52, 'quartz', quartz, COL.quartz), ...bar(70, 'feldspar', feld, COL.feldspar));
    parts.push(label(20, 104, `Melt in the kiln: ${Math.round(m * 100)}%`, { size: 'small', fill: COL.hot }), label(20, 118, `Kiln at ${sayT(temp)}`, { size: 'small', soft: true }));
    redraw(g, ...parts);
    f.readout.textContent = body === 'porous'
      ? 'Too little melt: the grains barely stick, the cup is chalky and soaks up water, and no light comes through.'
      : body === 'porcelain'
        ? 'Porcelain: melted feldspar has glued the grains and filled the pores. The cup rings, holds water and glows with the candle behind it.'
        : 'Too much melt: the cup softened in the kiln and sagged out of shape.';
    if (body === 'porcelain') t.done();
  };

  const sF = slider('Feldspar in the body', { min: 0, max: 0.5, step: 0.05, value: feld, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { feld = v; paint(); }, color: 'feldspar' });
  const sT = slider('Kiln temperature', { min: 900, max: 1450, step: 25, value: temp, show: sayT, onInput: (v) => { temp = v; paint(); }, color: 'hot' });
  f.controls.append(sF.node, sT.node);
  paint();
  return f.node;
});
