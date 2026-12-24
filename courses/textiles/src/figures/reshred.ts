// Branch M7: why shredded cotton needs new cotton beside it. Tearing old
// cloth back into fibre breaks the fibres; here each pass leaves them 0.6
// times as long (from a 28 mm staple). A ring-spinning mill needs a mean
// fibre length of about 25 mm for a fine, strong yarn, so a blend can hold
// only as much short recycled fibre as keeps the mean above that. Round,
// illustrative numbers; real limits depend on the yarn and the machine.
// What it is for: feeling how soon short fibers spoil a good yarn. The reader
// tips shredded cotton into new cotton until the yarn breaks, then backs off to
// the most it will carry. The fibers stand in order of length, the way a mill's
// lab lays out a sample, over the yarn they make.
// Goal 'blend': a yarn broken, then the largest share that still holds.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { rnd } from './cloth-art';
import { COL, figure, slider } from './kit';
import { linen, LOOK, stitch, strand } from './look';
import { lit } from './pieces';

export const STAPLE = 28;
export const KEEP = 0.6;
export const NEED = 25;

export const shredded = (passes: number) => STAPLE * KEEP ** passes;
export const blendLength = (share: number, passes: number) => share * shredded(passes) + (1 - share) * STAPLE;
/** The largest share of recycled fibre that still spins. */
export const maxShare = (passes: number) => (STAPLE - NEED) / (STAPLE - shredded(passes));

const [W, H] = [400, 312];
const N = 48;

/** The blend's fibers, longest first: each kind spread evenly from 0.8 to 1.2 of its average, so the picture's average is the true one. */
export function fibers(share: number, passes: number, n = N): { mm: number; old: boolean }[] {
  const old = Math.round(share * n);
  const kind = (many: number, mean: number, isOld: boolean) => Array.from({ length: many }, (_, i) => ({ mm: mean * (many > 1 ? 0.8 + (0.4 * i) / (many - 1) : 1), old: isOld }));
  return [...kind(old, shredded(passes), true), ...kind(n - old, STAPLE, false)].sort((a, b) => b.mm - a.mm);
}

export const reshredFigure = figure(['blend'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const [tan, olive] = [lit(COL.fibre, { up: true }), lit(COL.recycled, { up: true })];
  const a = axes(LOOK, { x: 30, y: 62, w: 354, h: 150, across: { from: 0, to: N, marks: [] }, up: { from: 0, to: 36, marks: [0, 10, 20, 30], name: `${N} fibers from the blend, longest first, mm` } });
  f.svg.append(linen(W, H), tan.defs, olive.defs, ...a.ground, g);
  let share = 0;
  let passes = 1;
  let broken = false;

  const paint = () => {
    const L = blendLength(share, passes);
    const ok = L >= NEED;
    /** One more step of the slider would break it. */
    const most = ok && blendLength(share + 0.05, passes) < NEED;
    const [mine, need] = [LOOK.deep(COL.you), LOOK.color.ink];
    const near = Math.abs(a.Y(L) - a.Y(NEED)) < 15;
    const parts: SVGElement[] = [
      LOOK.ink(16, 25, ok ? (share ? 'The yarn holds' : 'New cotton, a good yarn') : 'The yarn breaks', { as: 'title', color: ok ? LOOK.deep(COL.good) : LOOK.deep(COL.bad) }),
      LOOK.ink(384, 25, `average ${L.toFixed(1)} mm`, { anchor: 'end', color: mine }),
      ...fibers(share, passes).map(({ mm, old }, i) => svg('rect', { x: (a.X(i) + 1.2).toFixed(1), y: a.Y(mm).toFixed(1), width: 5, height: (a.Y(0) - a.Y(mm)).toFixed(1), rx: 2.4, fill: old ? olive.url : tan.url })),
      svg('line', { x1: 30, y1: a.Y(L), x2: 384, y2: a.Y(L), stroke: '#ffffff', 'stroke-width': 4.4 }), svg('line', { x1: 30, y1: a.Y(L), x2: 384, y2: a.Y(L), stroke: COL.you, 'stroke-width': 2.6 }),
      stitch([[30, a.Y(NEED)], [384, a.Y(NEED)]], '#ffffff', { wide: 3.6 }), stitch([[30, a.Y(NEED)], [384, a.Y(NEED)]], need),
      LOOK.ink(381, a.Y(NEED) - 7 - (near && ok ? a.Y(NEED) - a.Y(L) : 0), 'needed on average: 25 mm', { anchor: 'end', edge: '#f1f3ee' }),
      ...(near ? [] : [LOOK.ink(381, a.Y(L) + 16, 'average of this blend', { anchor: 'end', color: mine, edge: '#f1f3ee' })]),
      svg('rect', { x: 30, y: 220, width: 11, height: 11, rx: 2, fill: COL.fibre }), LOOK.soft(46, 230, `new cotton, ${STAPLE} mm`),
      svg('rect', { x: 196, y: 220, width: 11, height: 11, rx: 2, fill: COL.recycled }), LOOK.soft(212, 230, `shredded, about ${shredded(passes).toFixed(0)} mm`),
      LOOK.ink(16, 258, ok ? 'The yarn: even and firm' : 'The yarn: its short fibers slide apart'),
    ];
    // The yarn it makes: the shorter the fibers, the more it thins, swells and sheds loose ends.
    const poor = Math.max(0, Math.min(1, (NEED - L) / 10));
    const [top, foot]: [string[], string[]] = [[], []];
    for (let x = 16; x <= 384; x += 8) {
      const r = 6 - (ok ? 0 : (1.2 + 3 * poor) * (0.5 + 0.5 * Math.sin(x / 13 + 2 * Math.sin(x / 41))));
      top.push(`${x},${(282 - r).toFixed(1)}`);
      foot.unshift(`${x},${(282 + r).toFixed(1)}`);
    }
    for (let i = 0; i < (ok ? 8 : 18 + 40 * poor); i++) {
      const x = 20 + rnd(i) * 356;
      const s = i % 2 ? 1 : -1;
      parts.push(svg('path', { d: `M${x.toFixed(1)},${282 + s * 3} q${5 + rnd(i + 50) * 7},${s * 3} ${7 + rnd(i + 90) * 6},${s * (8 + rnd(i + 20) * 7)}`, fill: 'none', stroke: rnd(i + 7) < share ? COL.recycled : COL.fibre, 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
    }
    const body = strand('M16,282 H384', 13, share > 0.5 ? COL.recycled : COL.fibre);
    const clip = `yarn-${++clips}`;
    body.setAttribute('clip-path', `url(#${clip})`);
    // Broken, it parts in the middle, its fibers drawn out of each end.
    const gap = ok ? 0 : 20 + 26 * poor;
    const [l, r] = [200 - gap / 2, 200 + gap / 2];
    const outline = `M${[...top, ...foot].join('L')}Z`;
    parts.push(svg('defs', {}, svg('clipPath', { id: `${clip}b` }, svg('rect', { x: 0, y: 262, width: l, height: 40 }), svg('rect', { x: r, y: 262, width: W - r, height: 40 })), svg('clipPath', { id: clip, 'clip-path': `url(#${clip}b)` }, svg('path', { d: outline }))), body);
    if (!ok) for (let i = 0; i < 9; i++) for (const [x, s] of [[l, 1], [r, -1]] as const) parts.push(svg('path', { d: `M${x - s * 6},${277 + i * 1.3} q${s * 6},0 ${s * (9 + rnd(i + 40) * 8)},${(i - 4) * 2}`, fill: 'none', stroke: i % 3 ? COL.recycled : COL.fibre, 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
    redraw(g, ...parts);
    f.readout.textContent = share === 0
      ? 'New cotton alone: its fibers are long enough to overlap and grip each other. Tip in shredded cotton until the yarn breaks.'
      : ok
      ? most ? `This is the most it will carry: ${passes === 1 ? 'about one fiber in four can be' : `about ${Math.round(share * 100)}% can be`} cotton shredded ${passes === 1 ? 'once' : `${passes} times`}. The long new fibers hold the short ones.`
        : `${Math.round(share * 100)}% shredded cotton, and the long new fibers still hold the short ones. ${broken ? 'Find the most it will carry.' : 'Tip in more.'}`
      : `With ${Math.round(share * 100)}% shredded fiber at about ${shredded(passes).toFixed(0)} mm, too few fibers reach far enough to grip. The yarn turns hairy and pulls apart. Take some back out.`;
    if (!ok) broken = true;
    else if (broken && most) t.done();
  };

  const sS = slider('Shredded cotton in the blend', { min: 0, max: 1, step: 0.05, value: share, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { share = v; paint(); }, color: 'recycled' });
  const sP = slider('Times shredded', { min: 1, max: 3, step: 1, value: passes, show: (v) => `${v}`, onInput: (v) => { passes = v; paint(); }, color: 'fibre' });
  f.controls.append(sS.node, sP.node);
  paint();
  return f.node;
});
let clips = 0;
