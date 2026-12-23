// Branch N, lesson 304: how a glacial lake lays down one varve a year. The
// reader moves through three years month by month. In the melt season
// (April to September) meltwater streams pour silt into the lake and a pale,
// coarser layer builds up; under the winter ice (October to March) the
// inflow stops and only the finest clay settles, as a thin dark layer. Each
// pale-and-dark pair is one year. Thicknesses are illustrative.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { line, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { frame, ink, soft, words } from './art';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Whether meltwater is pouring silt into the lake in month m (0 = January). */
export const melting = (m: number): boolean => m >= 3 && m <= 8;
/** Millimetres laid down in month m: silt in the melt season, clay under the ice. */
export const laid = (m: number): number => (melting(m) ? 2.5 : 0.6);

const W = 400;
const H = 292;

export const varvesFigure = figure(['year'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let month = 0;

  const paint = () => {
    const m = month % 12;
    const year = Math.floor(month / 12) + 1;
    const melt = melting(m);
    const [surface, base] = [72, 286];
    const rng = makeRng(304);
    const parts: SVGElement[] = [ink(12, 24, `Year ${year}, ${MONTHS[m]}`, { as: 'title' })];
    // Sky, the ice front at the left, and the lake.
    parts.push(svg('rect', { x: 0, y: 36, width: W, height: surface - 36, fill: melt ? '#cfe6ee' : '#d9dce3' }), svg('rect', { x: 0, y: surface, width: W, height: base - surface + 6, fill: melt ? '#8fbccb' : '#7fa0b3' }),
      svg('path', { d: `M0,36 L38,40 L52,54 L60,${surface} L56,${surface + 26} L0,${surface + 40} Z`, fill: '#e9f5fa', stroke: '#93b6c6', 'stroke-width': 1.4 }), svg('path', { d: `M14,40 L22,${surface + 30} M34,42 L44,${surface + 24}`, stroke: '#b4d3e0', 'stroke-width': 2 }));
    if (melt) {
      // Silt pours in under the ice front and spreads through the water.
      parts.push(svg('path', { d: `M52,${surface + 6} C120,${surface + 4} 210,${surface + 34} 400,${surface + 40} L400,${surface + 82} C230,${surface + 74} 120,${surface + 44} 52,${surface + 22} Z`, fill: '#c9a45f', opacity: 0.55 }), ink(76, 58, 'the ice melts: silt pours in'));
      for (let i = 0; i < 60; i++) parts.push(svg('circle', { cx: 66 + rng() * 328, cy: surface + 16 + rng() * 84, r: 1 + rng() * 1.2, fill: '#8d6b33' }));
    } else {
      parts.push(svg('rect', { x: 50, y: surface - 5, width: 350, height: 11, fill: '#f4fbff', stroke: '#93b6c6', 'stroke-width': 1.2 }), ink(76, 58, 'frozen over: nothing flows in'));
      for (let i = 0; i < 44; i++) parts.push(svg('circle', { cx: 60 + rng() * 334, cy: surface + 16 + rng() * 88, r: 1, fill: '#2f3338' }));
    }
    // The lake floor: every run of melt months a pale layer, every run of ice months a dark one.
    let y = base;
    let k = 0;
    // A year's pair runs from the foot of its pale layer to the top of the dark one over it.
    const pairs: { top: number; foot: number }[] = [];
    let foot = base;
    while (k <= month) {
      const melt0 = melting(k % 12);
      let h = 0;
      while (k <= month && melting(k % 12) === melt0) {
        const step = laid(k % 12) * 1.9;
        h += step;
        k++;
      }
      y -= h;
      if (k % 12 === 3 && k > 3) pairs.push({ top: y, foot });
      if (k % 12 === 3) foot = y;
      parts.push(svg('rect', { x: 0, y, width: W, height: h + 0.5, fill: melt0 ? '#ecd6a0' : '#4b3f3a' }));
      if (melt0) for (let q = 4; q < h; q += 4) parts.push(line(0, y + q, W, y + q, '#d3b777', 0.7));
    }
    // Each full year, bracketed.
    pairs.forEach(({ top, foot }, i) => {
      parts.push(svg('rect', { x: 318, y: (top + foot) / 2 - 10, width: 58, height: 19, rx: 5, fill: '#fbf3e2' }), words(347, (top + foot) / 2 + 4, `year ${i + 1}`, { edge: 'none', anchor: 'middle', color: COL.ink }), svg('path', { d: `M384,${top + 1.5} h5 V${foot - 1.5} h-5`, fill: 'none', stroke: COL.you, 'stroke-width': 3 }));
    });
    parts.push(svg('rect', { x: 0, y: base, width: W, height: 6, fill: '#7a736a' }));
    if (month < 12) parts.push(soft(388, y - 6, 'the lake floor', { anchor: 'end', color: '#1f2b33' }));
    redraw(g, ...parts);
    const years = Math.floor((month - 2) / 12);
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
