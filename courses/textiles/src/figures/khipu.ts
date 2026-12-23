// Lesson 11, a marquee: how a khipu cord holds a number. The reader should be
// able to read a cord, and to work out why an empty space has to count: four
// cords tied with the numbers under them, and a fifth to tie, by tapping it in
// the thousands, hundreds, tens or units. Clusters of single knots are
// thousands, hundreds and tens; the units are one long knot with a turn for
// each, or a figure eight for one, since a long knot needs two turns.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { LOOK, stitch, yarn, type Pt } from './look';

/** The knots on one pendant cord for a whole number, as Inca accountants tied them (units as a long knot, 1 as a figure eight). */
export function knotsFor(n: number): { place: number; count: number; kind: 'single' | 'long' | 'eight' }[] {
  const digits = String(n).split('').map(Number).reverse();
  return digits.map((d, place) => ({ place, count: d, kind: place > 0 ? 'single' : d === 1 ? 'eight' : 'long' } as const)).filter((k) => k.count > 0);
}

const [W, H] = [400, 338];
const VALUES = [352, 41, 1203, 7];
const XS = [112, 170, 228, 286];
const MINE = 352;
/** The middle of each place, units first. */
const TIERS = [246, 192, 138, 84];
const PLACES = ['units', 'tens', 'hundreds', 'thousands'];
const DYES = ['#b9824e', '#c0697b', '#e6dcc2', '#7f9a62'];
const [MAIN, FOOT, WIDE] = [38, 286, 7];

/** One knot tied in a cord: a short fat wrap lying across it, lit like the cord. */
function wrap(c: Ctx, x: number, y: number, dye: string, tall: number, wide = 8.5, lean = 2.2): void {
  c.lineCap = 'round';
  for (const [color, w, off] of [[fade('#0a0d26', 0.65), tall + 2, 0], [mix(dye, '#0d1130', 0.4), tall, 0], [dye, tall * 0.7, -0.4], [mix(dye, '#ffffff', 0.5, 0.8), tall * 0.22, -tall * 0.2]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x - wide * 0.62, y + lean + off);
    c.quadraticCurveTo(x, y + off - 0.6, x + wide * 0.62, y - lean + off);
    c.stroke();
  }
}

function knots(c: Ctx, x: number, n: number, dye: string): void {
  for (const k of knotsFor(n)) {
    const y = TIERS[k.place];
    // Nine to a place still leaves a clear space before the next.
    const gap = Math.min(9.6, 42 / k.count);
    if (k.kind === 'eight') {
      yarn(c, [Array.from({ length: 41 }, (_, i): Pt => { const q = (i / 40) * 2 * Math.PI; return [x + 6.5 * Math.sin(2 * q), y - 9 * Math.cos(q)]; })], 5.4, dye);
      wrap(c, x, y, dye, 5);
      continue;
    }
    for (let j = 0; j < k.count; j++) {
      const at = y + (j - (k.count - 1) / 2) * (k.kind === 'long' ? Math.min(6, gap) : gap);
      // Single knots stand apart, each a small lump; the turns of a long knot lie tight together, along one core.
      if (k.kind === 'long') wrap(c, x, at, dye, Math.min(5.6, gap * 0.95), 10, 1.4);
      else wrap(c, x, at, dye, Math.min(6, gap * 0.68), 8, 2);
    }
  }
}

function cord(c: Ctx, x: number, n: number, dye: string): void {
  // A soft shadow on the ground, the cord, and the loop that ties it to the main cord.
  c.strokeStyle = fade('#070a20', 0.35);
  c.lineWidth = WIDE + 1;
  c.beginPath(); c.moveTo(x + 5, MAIN + 8); c.lineTo(x + 6, FOOT + 3); c.stroke();
  yarn(c, [Array.from({ length: 13 }, (_, i): Pt => [x + Math.sin(i * 1.3 + x) * 0.9, MAIN + (i / 12) * (FOOT - MAIN)])], WIDE, dye, { twist: 'S' });
  c.strokeStyle = dye;
  c.lineWidth = 1.1;
  c.beginPath();
  for (const d of [-3, -1, 1.4, 3.4]) { c.moveTo(x + d * 0.6, FOOT); c.quadraticCurveTo(x + d, FOOT + 5, x + d * 1.7, FOOT + 9); }
  c.stroke();
  knots(c, x, n, dye);
}

function paint(c: Ctx, mine: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, 200, 130, 260, '#6f86d6', 0.34, 0.75);
  VALUES.forEach((v, i) => cord(c, XS[i], v, DYES[i]));
  cord(c, MINE, mine, COL.you);
  // The main cord over them all, and the hitch of each pendant round it.
  const main: Pt[] = Array.from({ length: 41 }, (_, i) => [8 + i * 9.6, MAIN + 2 * Math.sin(i / 13)]);
  yarn(c, [main], 13, '#cdb48a', { twist: 'Z', edge: 3 });
  [...XS, MINE].forEach((x, i) => { for (const d of [-4, 4]) yarn(c, [[[x + d, MAIN - 8], [x + d * 0.5, MAIN + 11]]], 5.4, i < 4 ? DYES[i] : COL.you); });
}

/** A number said as its places: 1,203 is "1 thousand, 2 hundreds, 0 tens, 3 units". */
const spell = (n: number) => String(n).split('').map(Number).map((d, i, all) => { const p = all.length - 1 - i; return `${d} ${d === 1 ? PLACES[p].slice(0, -1) : PLACES[p]}`; }).join(', ');

export function khipuStill(): { node: HTMLElement } {
  let digits = [0, 0, 0, 0];
  const value = () => digits.reduce((a, d, i) => a + d * 10 ** i, 0);
  const art = stage(W, H, (c) => paint(c, value()), 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const draw = (last = -1) => {
    const n = value();
    redraw(g,
      ...TIERS.flatMap((y, i) => [LOOK.pale(12, y + 4, PLACES[i]), stitch([[12, y + 27], [388, y + 27]], LOOK.color.pale, { wide: 0.9, opacity: 0.32 })]),
      ...VALUES.map((v, i) => LOOK.cream(XS[i], 318, v.toLocaleString('en-US'), { anchor: 'middle', as: 'title' })),
      LOOK.cream(MINE, 318, n.toLocaleString('en-US'), { anchor: 'middle', as: 'title', color: LOOK.lit(COL.you) }),
      LOOK.pale(12, 318, 'reads'), LOOK.pale(MINE, 333, 'yours', { anchor: 'middle' }),
      LOOK.pale(12, 20, 'main cord', { edge: LOOK.dusk[0] }), LOOK.pale(388, 20, 'tap the orange cord to tie a knot', { anchor: 'end', edge: LOOK.dusk[0] }),
    );
    art.paint();
    f.readout.textContent = !n
      ? 'The orange cord is bare, which reads as nothing. Tap it beside a place to tie a knot there; after nine, the place is empty again.'
      : `Your cord reads ${n.toLocaleString('en-US')}: ${spell(n)}. ${last === 0 && digits[0] === 1 ? 'One is a figure eight, because a long knot needs at least two turns.' : last === 0 && digits[0] > 1 ? `The units are one long knot with ${digits[0]} turns.` : digits.slice(0, String(n).length).includes(0) ? 'The empty space is a zero: it keeps the other knots in their places.' : ''}`;
  };
  // A tap anywhere level with a place on the orange cord ties one more knot there.
  TIERS.forEach((y, i) => {
    const hit = svg('rect', { x: MINE - 34, y: y - 26, width: 68, height: 52, fill: 'transparent', role: 'button', tabindex: 0, style: 'cursor:pointer', 'aria-label': `Tie a knot in the ${PLACES[i]}` });
    const tie = () => { digits = digits.map((d, k) => (k === i ? (d + 1) % 10 : d)); draw(i); };
    hit.addEventListener('click', tie);
    hit.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); tie(); } });
    art.svg.append(hit);
  });
  draw();
  return { node: f.node };
}
