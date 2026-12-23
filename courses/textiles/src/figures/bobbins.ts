// Branch K2: the two moves of bobbin lace. Four bobbins hang in two pairs.
// A cross puts the left middle bobbin over the right middle one; a twist
// puts the right bobbin of each pair over the left. Cross, twist, cross
// (a cloth stitch) carries the left pair right through the right pair, as a
// weft passes through the warp: so the traveling pair is drawn in weft
// colour and the hanging pair in warp colour.
// A marquee and a playground: the reader should be able to find for themselves
// that two moves, each only a swap of neighbors, are enough to weave. Four real
// threads hang from pins on a lace pillow, and each move adds a row.
// Goal 'cloth': a cloth stitch made, with the traveling pair ending on the right.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { figure } from './kit';
import { LIT, LOOK, yarn, type Pt } from './look';

export type Move = 'cross' | 'twist';

/** Bobbin ids by position after a move. Ids 0 and 1 start as the left (traveling) pair. */
export const apply = (pos: readonly number[], m: Move): number[] =>
  m === 'cross' ? [pos[0], pos[2], pos[1], pos[3]] : [pos[1], pos[0], pos[3], pos[2]];

export const travelled = (pos: readonly number[]) => pos[2] < 2 && pos[3] < 2;

const [W, H] = [400, 344];
const ROWS = 7;
const X = [92, 138, 184, 230];
const [Y0, DY] = [50, 27];
const [TAN, BLUE] = ['#ecd2a0', '#5b95d2'];
const dye = (id: number) => (id < 2 ? TAN : BLUE);

/** The pillow, its pricked card and the pins the threads hang from. */
function pillow(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, 150, 120, 230, '#7088d8', 0.4);
  // The pricking: a strip of card with the pattern's holes.
  c.fillStyle = fade('#0a0d26', 0.34);
  c.fillRect(62, 34, 198, H - 34);
  c.fillStyle = fade(LOOK.color.pale, 0.3);
  for (let r = 1; r <= ROWS; r++) for (const x of [76, 246]) { c.beginPath(); c.arc(x, Y0 + r * DY, 1.7, 0, 7); c.fill(); }
}

function pins(c: Ctx): void {
  for (const x of X) {
    c.strokeStyle = '#c9cfe0';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, Y0 + 2);
    c.lineTo(x + 5, Y0 - 11);
    c.stroke();
    c.fillStyle = ramp(c, x, Y0 - 18, x + 10, Y0 - 8, [[0, '#ffffff'], [0.5, LIT.yarn], [1, '#7c2f42']]);
    c.beginPath();
    c.arc(x + 5, Y0 - 13, 4.6, 0, 7);
    c.fill();
  }
}

/** A turned wooden bobbin hanging from (x, y), with thread wound on its neck and a bead at its foot. */
function bobbin(c: Ctx, x: number, y: number, color: string): void {
  const wood = ramp(c, x - 7, 0, x + 7, 0, [[0, '#8a6040'], [0.35, '#e6c394'], [0.6, '#bd8d5e'], [1, '#5a3b27']]);
  c.fillStyle = fade('#060818', 0.35);
  c.beginPath(); c.roundRect(x - 3, y + 8, 14, 66, 6); c.fill();
  c.fillStyle = wood;
  c.beginPath(); c.roundRect(x - 5.5, y, 11, 6, 2.5); c.fill();
  c.fillStyle = ramp(c, x - 6, 0, x + 6, 0, [[0, mix(color, '#0d1130', 0.4)], [0.35, mix(color, '#ffffff', 0.35)], [1, mix(color, '#0d1130', 0.5)]]);
  c.beginPath(); c.roundRect(x - 5.5, y + 6, 11, 18, 3); c.fill();
  c.strokeStyle = mix(color, '#0d1130', 0.5, 0.6);
  c.lineWidth = 0.9;
  c.beginPath();
  for (let k = 1; k < 6; k++) { c.moveTo(x - 5, y + 6 + k * 3); c.lineTo(x + 5, y + 5 + k * 3); }
  c.stroke();
  c.fillStyle = wood;
  c.beginPath();
  c.moveTo(x - 6, y + 24); c.lineTo(x + 6, y + 24);
  c.bezierCurveTo(x + 3, y + 32, x + 7, y + 44, x + 5.5, y + 62);
  c.lineTo(x - 5.5, y + 62);
  c.bezierCurveTo(x - 7, y + 44, x - 3, y + 32, x - 6, y + 24);
  c.fill();
  c.fillStyle = ramp(c, x - 4, y + 62, x + 4, y + 72, [[0, '#ffffff'], [0.4, color], [1, mix(color, '#0d1130', 0.5)]]);
  c.beginPath(); c.arc(x, y + 67, 4.4, 0, 7); c.fill();
}

export const bobbinsFigure = figure(['cloth'], (_ctx, t) => {
  let moves: Move[] = [];
  /** How far the last move has got, 0 to 1. */
  let part = 1;

  const scene = (c: Ctx) => {
    art.still(c, 'pillow', pillow);
    let pos = [0, 1, 2, 3];
    let places = X.map((x, p) => ({ x, id: pos[p] }));
    const rows = moves.length - 1 + part;
    moves.forEach((m, r) => {
      const next = apply(pos, m);
      const k = r === moves.length - 1 ? part : 1;
      const [ya, now] = [Y0 + r * DY, pos];
      const run = (p: number, upto: number): Pt[] => {
        const q = next.indexOf(now[p]);
        const n = Math.max(1, Math.round(14 * upto));
        return Array.from({ length: n + 1 }, (_, i): Pt => { const u = (i / n) * upto; return [X[p] + (X[q] - X[p]) * (3 * u * u - 2 * u ** 3), ya + u * DY]; });
      };
      // The thread that goes under first, so the one going over lies on top.
      for (const p of m === 'cross' ? [0, 3, 2, 1] : [0, 2, 1, 3]) yarn(c, [run(p, k)], 6.4, dye(now[p]), { edge: 3 });
      if (r === moves.length - 1) places = now.map((id, p) => ({ x: run(p, k).at(-1)![0], id }));
      pos = next;
    });
    const y = Y0 + Math.max(0, rows) * DY;
    for (const { x, id } of places) { yarn(c, [[[x, y], [x, y + 12]]], 6.4, dye(id)); bobbin(c, x, y + 12, dye(id)); }
    pins(c);
  };
  const art = stage(W, H, scene, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);

  /** A move as a small plan: four places, two of them trading, the one that goes over drawn whole. */
  const plan = (y: number, m: Move): SVGElement[] => {
    const at = [292, 316, 340, 364];
    const pairs = m === 'cross' ? [[1, 2]] : [[1, 0], [3, 2]];
    const still = m === 'cross' ? [0, 3] : [];
    const line = (p: number, q: number, wide: number, color: string) => svg('path', { d: `M${at[p]},${y} C${at[p]},${y + 14} ${at[q]},${y + 14} ${at[q]},${y + 28}`, fill: 'none', stroke: color, 'stroke-width': wide, 'stroke-linecap': 'round' });
    return [...still.map((p) => line(p, p, 2.4, LOOK.color.pale)), ...pairs.flatMap(([over, under]) => [line(under, over, 2.4, LOOK.color.pale), line(over, under, 7, '#202c60'), line(over, under, 3.4, LOOK.color.cream)])];
  };

  const draw = () => {
    const pos = moves.reduce<number[]>(apply, [0, 1, 2, 3]);
    const done = moves.length > 0 && travelled(pos);
    redraw(g,
      LOOK.cream(12, 22, done && part > 0.9 ? 'The tan pair has passed through' : 'Tan pair travels, blue pair hangs', { as: 'title' }),
      ...moves.map((m, r) => LOOK.pale(56, Y0 + r * DY + DY / 2 + 4, m, { anchor: 'end' })),
      LOOK.cream(284, 74, 'Cross', { as: 'title' }), ...plan(84, 'cross'), LOOK.pale(284, 132, 'middle two swap,'), LOOK.pale(284, 146, 'left over right'),
      LOOK.cream(284, 192, 'Twist', { as: 'title' }), ...plan(202, 'twist'), LOOK.pale(284, 250, 'each pair swaps,'), LOOK.pale(284, 264, 'right over left'));
    art.paint();
  };
  const work = glide((k) => { part = k; draw(); }, 0.5);

  const say = () => {
    const done = moves.length > 0 && travelled(moves.reduce<number[]>(apply, [0, 1, 2, 3]));
    f.readout.textContent = moves.length === 0
      ? 'Four bobbins in two pairs. Every bobbin lace stitch is made from just two moves.'
      : done
        ? moves.join() === 'cross,twist,cross'
          ? 'Cross, twist, cross: a cloth stitch. The tan pair has gone through the blue pair, over and under, as a weft goes through the warp. Repeated across a row of pairs, it makes a woven-looking cloth.'
          : 'The tan pair now hangs on the right: it has gone through the blue pair, over and under, as a weft goes through the warp.'
        : moves.at(-1) === 'cross'
          ? 'Cross: the left middle bobbin passes over the right middle bobbin.'
          : 'Twist: in each pair, the right bobbin passes over the left.';
    if (done) t.done();
  };

  const add = (m: Move) => () => { if (moves.length < ROWS) { moves = [...moves, m]; work(); say(); } else f.readout.textContent = 'The pricking is full. Start again to try another order.'; };
  const button = (text: string, onclick: () => void) => el('button.btn.btn-small', { type: 'button', onclick }, text);
  f.controls.append(el('div.row', {}, button('Cross', add('cross')), button('Twist', add('twist')), button('Start again', () => { moves = []; part = 1; draw(); say(); })));
  draw();
  say();
  return f.node;
});
