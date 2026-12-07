// Branch N, lesson 304: how a glacial lake lays down one varve a year. The
// reader moves through three years month by month. In the melt season
// (April to September) meltwater streams pour silt into the lake and a pale,
// coarser layer builds up; under the winter ice (October to March) the
// inflow stops and only the finest clay settles, as a thin dark layer. Each
// pale-and-dark pair is one year. Thicknesses are illustrative.

import { svg } from 'didactics/dom';
import { label, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Whether meltwater is pouring silt into the lake in month m (0 = January). */
export const melting = (m: number): boolean => m >= 3 && m <= 8;
/** Millimetres laid down in month m: silt in the melt season, clay under the ice. */
export const laid = (m: number): number => (melting(m) ? 2.5 : 0.6);

const W = 400;
const H = 230;

export const varvesFigure = figure(['year'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let month = 0;

  const paint = () => {
    const m = month % 12;
    const year = Math.floor(month / 12) + 1;
    const melt = melting(m);
    const parts: SVGElement[] = [label(16, 18, `Year ${year}, ${MONTHS[m]}`, { bold: true })];
    // Lake with ice or open water, and a stream at the left.
    parts.push(svg('rect', { x: 20, y: 40, width: 360, height: 174, fill: COL.water, opacity: 0.25 }));
    if (!melt) parts.push(svg('rect', { x: 20, y: 36, width: 360, height: 10, fill: COL.ice, stroke: COL.ink, 'stroke-width': 0.5 }));
    else {
      parts.push(svg('path', { d: 'M0,44 Q20,46 40,52', fill: 'none', stroke: '#9a8a6a', 'stroke-width': 6 }));
      parts.push(svg('path', { d: 'M40,56 Q140,70 260,120', fill: 'none', stroke: '#9a8a6a', 'stroke-width': 10, opacity: 0.25 }));
    }
    parts.push(label(28, 62, melt ? 'meltwater pours in silt' : 'ice: no inflow, still water', { size: 'small' }));
    // Layers on the bottom, oldest at the bottom.
    const base = 214;
    let y = base;
    // Merge runs of months with the same season into one layer each.
    let k = 0;
    while (k <= month) {
      const melt0 = melting(k % 12);
      let h = 0;
      while (k <= month && melting(k % 12) === melt0) { h += laid(k % 12) * 1.8; k++; }
      y -= h;
      parts.push(svg('rect', { x: 20, y, width: 360, height: h, fill: melt0 ? '#c9b98e' : '#5a4e44' }));
    }
    parts.push(svg('rect', { x: 20, y, width: 360, height: base - y, fill: 'none', stroke: COL.ink, 'stroke-width': 0.6 }));
    parts.push(label(376, base + 12, 'lake floor', { size: 'small', soft: true, anchor: 'end' }));
    redraw(g, ...parts);
    const years = Math.floor((month + 1) / 12);
    f.readout.textContent = melt
      ? 'In the melt season, streams carry silt into the lake, and a pale, thicker layer settles.'
      : years >= 1
        ? `Under the ice only fine clay settles, making a thin dark layer. Each pale-and-dark pair is one year: ${years} so far.`
        : 'Under the ice only the finest clay settles, slowly, as a thin dark layer.';
    if (month >= 12) t.done();
  };

  const time = slider('Months since the start', { min: 0, max: 35, step: 1, value: month, show: (v) => `${MONTHS[v % 12]}, year ${Math.floor(v / 12) + 1}`, onInput: (v) => { month = v; paint(); }, color: 'ice' });
  f.controls.append(time.node);
  paint();
  guessFirst(t, f, {
    ask: 'In winter the lake is frozen over and no meltwater flows in. What settles on the lake floor?',
    options: ['Only fine clay, slowly, in a thin layer', 'Coarse sand and pebbles', 'Nothing at all'],
    answer: 0,
    why: [
      'Clay particles are so small that they stay suspended for months, and settle only once the water lies still under the ice.',
      'Sand needs a current to carry it, and with no inflow there is none.',
      'The finest clay is still sinking slowly through the still water all winter.',
    ],
    sliders: [time],
    hidden: [time.node],
    after: () => { time.set(14); month = 14; paint(); },
  });
  return f.node;
});
