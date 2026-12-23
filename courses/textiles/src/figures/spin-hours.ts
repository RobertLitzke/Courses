// Lesson 3: how many hours of spinning a piece of cloth needs, estimated from
// first principles. An everyday chart: the reader should be able to work out
// how much of a cloth's labor is spinning, and how many spinners it takes to
// keep one weaver at the loom. Spinning is a bar of yarn and weaving a bar of
// cloth, on one plain scale of hours, so one can be laid along the other; the
// spindles count the answer. Below, all three pieces on one scale show how
// far the sail is from anything a household wore.
// A square metre of plain cloth with n threads per
// centimetre each way holds n × 100 warp threads a metre long and as many
// weft threads a metre wide: 200 × n metres of yarn. Divide by how many
// metres a spinner makes in an hour. Weaving the same square metre takes one
// pass of the weft (a pick) per weft thread. The ratio of the two is how many
// spinners one weaver needs. Goal 'sail': the reader has looked at the sail.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { pills } from 'didactics/figure';
import { COL, figure, slider } from './kit';
import { linen, LOOK, stitch, strand, threads, woven } from './look';

export interface Piece {
  name: string;
  /** The name inside a sentence. */
  phrase: string;
  /** Area of cloth in square metres. */
  area: number;
  /** Threads per centimetre, each way. */
  threads: number;
}

export const PIECES: Piece[] = [
  { name: 'Linen shirt', phrase: 'a linen shirt', area: 2, threads: 20 },
  { name: 'Wool cloak', phrase: 'a wool cloak', area: 4, threads: 10 },
  { name: 'Viking sail', phrase: 'a Viking sail', area: 120, threads: 10 },
];

/** Metres of yarn in a piece. */
export const yarnMetres = (area: number, threads: number) => area * threads * 200;
/** Hours to spin it at `rate` metres an hour. */
export const spinHours = (area: number, threads: number, rate: number) => yarnMetres(area, threads) / rate;
/** Picks (weft passes, each with its change of shed and beat) a hand weaver makes in an hour on a loom without a flying shuttle: a round figure for the estimate. */
export const PICKS_PER_HOUR = 150;
/** Hours to weave it: one pick per weft thread across a metre-wide cloth. */
export const weaveHours = (area: number, threads: number) => (area * threads * 100) / PICKS_PER_HOUR;

const W = 400;
const H = 286;
const X0 = 82;
const X1 = 384;
const n0 = (v: number) => Math.round(v).toLocaleString('en-US');

/** The round number of hours a scale runs to, from `most` up to two and a half times it. */
export function scaleTop(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return [1, 2.5, 5, 10].map((k) => k * ten).find((v) => v >= most)!;
}

/** A drop spindle with its cop of yarn, hanging at x; `part` of it when less than a whole spinner is needed. */
function spindle(x: number, y: number, part: number): SVGElement {
  return svg('g', { transform: `translate(${x} ${y})`, opacity: part < 0.95 ? 0.4 : 1 },
    svg('path', { d: 'M0,-3 V27', stroke: '#8a6a4c', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    svg('path', { d: 'M-1.5,4 C-7,9 -6.5,16 -4,19 H4 C6.5,16 7,9 1.5,4 Z', fill: COL.yarn }),
    svg('path', { d: 'M-4,9 L4,7 M-5.4,13 L5.4,10.5 M-5,17 L5,14.5', stroke: '#ffffff', 'stroke-width': 0.9, opacity: 0.5 }),
    svg('rect', { x: -6.5, y: 19.5, width: 13, height: 3.6, rx: 1.8, fill: '#6d5240' }));
}

/** A weighted loom, small: a frame, its warp, and cloth at the top. */
const loom = (x: number, y: number): SVGElement => svg('g', { transform: `translate(${x} ${y})` },
  svg('path', { d: 'M-9,11 V25 M-5,11 V25 M-1,11 V25 M3,11 V25 M7,11 V25', stroke: COL.warp, 'stroke-width': 1.1 }),
  svg('rect', { x: -11, y: 0, width: 22, height: 11, fill: COL.cloth }),
  svg('path', { d: 'M-14,-1 H14 M-13,-3 V28 M13,-3 V28', stroke: '#6d5240', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));

export const spinHoursFigure = figure(['sail'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const [yarns, cloth] = [threads(COL.yarn), woven(COL.cloth)];
  const g = svg('g');
  f.svg.append(linen(W, H), yarns.defs, cloth.defs, g);
  let piece = PIECES[0];
  let threadsPerCm = piece.threads;
  let rate = 60;

  const paint = () => {
    const spin = spinHours(piece.area, threadsPerCm, rate);
    const weave = weaveHours(piece.area, threadsPerCm);
    const ratio = spin / weave;
    const many = ratio.toFixed(1).replace('.0', '');
    const top = scaleTop(Math.max(spin, weave) * 1.22);
    const x = (hours: number) => X0 + ((X1 - X0) * hours) / top;
    const metres = yarnMetres(piece.area, threadsPerCm);
    const parts: SVGElement[] = [
      LOOK.ink(16, 25, piece.name, { as: 'title' }),
      LOOK.soft(X1, 25, `${n0(metres)} m of yarn in ${piece.area} m² of cloth`, { anchor: 'end' }),
    ];
    // The scale: plain hours, from nothing.
    for (let i = 0; i <= 5; i++) {
      const v = (top * i) / 5;
      parts.push(svg('line', { x1: x(v), y1: 38, x2: x(v), y2: 104, stroke: '#1f2540', opacity: 0.16 }));
      if (i === 0 || i === 2 || i === 5) parts.push(LOOK.soft(x(v), 119, i ? `${v.toLocaleString('en-US')}${i === 5 ? ' hours' : ''}` : '0', { anchor: i === 5 ? 'end' : 'middle' }));
    }
    const bar = (y: number, name: string, hours: number, fill: string, dye: string) => {
      const w = Math.max(2, x(hours) - X0);
      return [
        LOOK.ink(X0 - 8, y + 16, name, { anchor: 'end' }),
        svg('rect', { x: X0, y, width: w, height: 22, fill, stroke: dye, 'stroke-width': 1 }),
        LOOK.ink(X0 + w + 7, y + 16, `${n0(hours)} h`),
      ];
    };
    parts.push(...bar(43, 'Spinning', spin, yarns.url, '#8c4152'), ...bar(76, 'Weaving', weave, cloth.url, '#1f3f61'));
    // The weaving time, stitched off along the spinning.
    for (let k = 1; k < ratio - 0.02; k++) parts.push(stitch([[x(k * weave), 41], [x(k * weave), 67]], '#ffffff', { wide: 1.8 }));

    // What that asks for: spinners for each weaver.
    const count = Math.ceil(ratio - 0.02);
    parts.push(LOOK.ink(16, 146, `${many} spinners keep 1 weaver busy`, { as: 'title' }));
    for (let k = 0; k < count; k++) parts.push(spindle(24 + k * 19, 159, Math.min(1, ratio - k)));
    parts.push(strand(`M${24 + (count - 1) * 19 + 12},172 H338`, 3.2, COL.yarn), svg('path', { d: 'M338,166.5 L347,172 L338,177.5 Z', fill: '#8c4152' }), loom(366, 158));

    // All three pieces on one scale, the picked one as the sliders have it.
    const all = PIECES.map((p) => spinHours(p.area, p === piece ? threadsPerCm : p.threads, rate));
    const most = Math.max(...all);
    parts.push(LOOK.soft(16, 210, 'Spinning for all three, on one scale'));
    PIECES.forEach((p, i) => {
      const y = 227 + i * 20;
      const [w, on] = [Math.max(1.5, ((X1 - 172) * all[i]) / most), p === piece];
      parts.push((on ? LOOK.ink : LOOK.soft)(16, y + 4, p.name), strand(`M104,${y} h${w}`, on ? 7 : 5, COL.yarn), (on ? LOOK.ink : LOOK.soft)(104 + w + 9, y + 4, `${n0(all[i])} h`));
    });
    redraw(g, ...parts);

    const days = spin / 10;
    f.readout.textContent = `Spinning ${piece.phrase} takes about ${n0(spin)} hours, or ${days >= 365 ? `${(days / 300).toFixed(1)} working years` : `${n0(days)} ten-hour days`}, at ${rate} m an hour. Weaving it takes about ${n0(weave)} hours, so one weaver needs about ${many} spinners to keep busy.`;
    if (piece === PIECES[2]) t.done();
  };

  const pick = pills('Cloth', { options: PIECES.map((p) => p.name), value: 0, color: COL.cloth, onInput: (i) => { piece = PIECES[i]; threadsPerCm = piece.threads; dens.set(threadsPerCm); } });
  const dens = slider('Threads per cm', { min: 4, max: 40, step: 1, value: threadsPerCm, show: (v) => `${v} each way`, onInput: (v) => { threadsPerCm = v; paint(); }, color: 'cloth' });
  const speed = slider('Spinning speed', { steps: [20, 30, 40, 60, 80, 100, 150, 200], value: rate, show: (v) => `${v} m an hour`, onInput: (v) => { rate = v; paint(); }, color: 'yarn' });
  // First to the eye, last in the page, so the sliders keep the places readers' saved positions know them by.
  pick.node.style.order = '-1';
  f.controls.append(dens.node, speed.node, pick.node);
  paint();
  return f.node;
});
