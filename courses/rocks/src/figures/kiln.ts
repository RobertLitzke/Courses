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
import { redraw } from 'didactics/draw';
import { COL, figure, slider } from './kit';
import { CREAM, DUSK, cream, fade, frame, pale } from './art';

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
const H = 264;

export const kilnFigure = figure(['porcelain'], (ctx, t) => {
  const f = frame(W, H, 3, DUSK);
  const g = svg('g');
  f.svg.append(g);
  let feld = 0.1;
  let temp = 1200;
  /** Every firing tried, and how it came out. */
  const tried = new Map<string, { feld: number; temp: number; body: Body }>();
  const imperial = ctx.save.units === 'imperial';
  const sayT = (c: number) => (imperial ? `${Math.round((c * 9) / 5 + 32)} °F` : `${c} °C`);

  const paint = () => {
    const body = bodyOf(feld, temp);
    const m = meltShare(feld, temp);
    tried.set(`${feld}-${temp}`, { feld, temp, body });
    const parts: SVGElement[] = [];
    // The cup, with a candle behind it that shows through only porcelain.
    const [cx, cy] = [98, 96];
    const sag = body === 'slumped' ? Math.min(26, (m - 0.3) * 110 + 9) : 0;
    const clear = body !== 'porous';
    const rim = (x: number) => cy - 30 + sag * (x < cx ? 0.7 : 1.15);
    const cup = `M${cx - 68 - sag * 0.4},${rim(0)} Q${cx - 62},${cy + 34 + sag * 0.5} ${cx - 22},${cy + 44} L${cx + 22},${cy + 44} Q${cx + 62},${cy + 34 + sag * 0.5} ${cx + 68 + sag * 0.5},${rim(400)} Z`;
    parts.push(
      svg('ellipse', { cx, cy: cy + 48, rx: 74, ry: 9, fill: '#120a16', opacity: 0.45 }),
      ...[46, 34, 23, 14].map((q) => svg('ellipse', { cx, cy: cy - 52, rx: q, ry: q * 0.8, fill: fade('#ffd98a', 0.09) })),
      svg('rect', { x: cx - 6, y: cy - 44, width: 12, height: 50, fill: '#f3ead6' }), svg('path', { d: `M${cx},${cy - 66} q8,11 0,20 q-8,-8 0,-20 Z`, fill: '#ffd05a' }),
      svg('path', { d: cup, fill: clear ? '#f4f1ea' : '#cdbb9f' }),
      ...(body === 'porcelain' ? [svg('ellipse', { cx, cy: cy + 2, rx: 38, ry: 30, fill: fade('#ffcf6a', 0.55) }), svg('ellipse', { cx, cy: cy - 4, rx: 20, ry: 20, fill: fade('#fff0b8', 0.8) })] : []),
      ...(clear ? [svg('path', { d: `M${cx - 56},${cy - 14 + sag * 0.8} Q${cx - 50},${cy + 22} ${cx - 30},${cy + 34}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 4, 'stroke-linecap': 'round' })] : []),
      ...(body === 'porous' ? Array.from({ length: 46 }, (_, i) => svg('circle', { cx: cx - 50 + ((i * i * 7.31) % 101), cy: cy - 16 + ((i * i * 3.77 + i * 5.1) % 47), r: 1.1, fill: '#7d6a50', opacity: 0.8 })) : []),
      svg('ellipse', { cx: cx + sag * 0.05, cy: (rim(0) + rim(400)) / 2, rx: 68 + sag * 0.45, ry: 9, fill: clear ? '#dcd6cb' : '#b09d80', transform: `rotate(${sag * 0.38} ${cx} ${cy - 30})` }),
      cream(cx, 174, { porous: 'chalky and porous', porcelain: 'porcelain', slumped: 'slumped' }[body], { as: 'title', anchor: 'middle', color: body === 'porcelain' ? '#a5e0a8' : CREAM }),
      pale(cx, 191, `${Math.round(m * 100)}% of the body melted`, { anchor: 'middle', color: '#ffb59a' }),
    );
    // What the body is made of, as one bar.
    const kaolin = (1 - feld) * 0.66;
    const shares: [string, number, string][] = [['kaolin', kaolin, '#efe9dc'], ['quartz', 1 - feld - kaolin, '#aab4bb'], ['feldspar', feld, COL.feldspar]];
    let x = 14;
    for (const [, share, color] of shares) {
      const w = share * 168;
      parts.push(svg('rect', { x, y: 206, width: w, height: 13, fill: color }));
      x += w;
    }
    parts.push(pale(14, 235, 'kaolin', { color: '#efe9dc' }), pale(68, 235, 'quartz', { color: '#c5ced4' }), pale(182, 235, 'feldspar', { anchor: 'end', color: '#f3b7a2' }));
    // Every firing so far on a chart of the two settings: chalky low and left, slumped high and right.
    const [L, R, T, B] = [236, 386, 42, 204];
    const fx = (v: number) => L + 8 + (v / 0.5) * (R - L - 16);
    const ty = (v: number) => B - 8 - ((v - 900) / 550) * (B - T - 16);
    const TONE = { porous: '#cdbb9f', porcelain: '#8fe0a0', slumped: '#ff8f78' };
    parts.push(cream(L - 20, 22, 'your firings', { as: 'title' }), svg('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#171322', opacity: 0.4 }));
    for (const q of tried.values()) parts.push(svg('circle', { cx: fx(q.feld), cy: ty(q.temp), r: 4.6, fill: TONE[q.body] }));
    parts.push(svg('circle', { cx: fx(feld), cy: ty(temp), r: 8, fill: 'none', stroke: CREAM, 'stroke-width': 2 }),
      pale(L, B + 16, 'none'), pale(R, B + 16, 'half feldspar', { anchor: 'end' }),
      pale(L - 6, T + 10, 'hot', { anchor: 'end' }), pale(L - 6, B - 2, 'cool', { anchor: 'end' }));
    (['porous', 'porcelain', 'slumped'] as const).forEach((k, i) => parts.push(svg('circle', { cx: [202, 257, 331][i], cy: 250, r: 4.6, fill: TONE[k] }), pale([210, 265, 339][i], 254, ['chalky', 'porcelain', 'slumped'][i])));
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
