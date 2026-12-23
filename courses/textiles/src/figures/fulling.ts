// Branch K1: felting a mat of loose wool. Each rub jostles the fibers; wet
// and warm, with soap, the scales let each fiber creep root-first and not
// back, so the mat draws in on itself and thickens. Cold water felts slowly;
// dry wool hardly at all, because dry scales do not slide. Round,
// illustrative rates: the mat's area falls towards 45 percent of the start
// in hot soapy water, 80 percent in cold.
// A marquee and a playground: the reader should be able to work out that
// rubbing alone does nothing, and that heat, water and soap let it shrink and
// thicken the wool. Rub by hand or by button; the chart keeps every bath tried.
// Goal 'felt': the mat felted to 70 percent of its area or less in hot soapy
// water, after dry rubbing has been tried.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage } from '../../../../models/diagram-art/src/stage';
import { H, SIDE, W, mat, slab, tray } from './fulling-art';
import { COL, figure, pills } from './kit';
import { LIT, LOOK } from './look';

export const BATHS: readonly { name: string; floor: number; rate: number; say: string }[] = [
  { name: 'Dry', floor: 1, rate: 0, say: 'Dry fibers are stiff and their scales grip, so rubbing just pushes the mat around. Nothing locks.' },
  { name: 'Cold water', floor: 0.8, rate: 40, say: 'Wet fibers soften and swell, and the scales begin to ratchet them together, but slowly in the cold.' },
  { name: 'Hot soapy water', floor: 0.45, rate: 25, say: 'Heat softens the fibers, soap lets them slide, and every rub carries them a little further root-first into the tangle.' },
];

/** The mat's area, as a share of the start, after this many rubs in this bath. */
export const area = (bath: number, rubs: number) => {
  const b = BATHS[bath];
  return b.rate === 0 ? 1 : b.floor + (1 - b.floor) * Math.exp(-rubs / b.rate);
};

/** The most rubs the chart holds; by then the wool has gone about as far as it will. */
const MOST = 100;
const DYES = ['#d8c49a', '#8cc0ec', LIT.yarn] as const;

export const fullingFigure = figure(['felt'], (_ctx, t) => {
  let bath = 2;
  let rubs = 0;
  /** The mat's area as drawn, and how far the hand has pushed it aside. */
  let shown = 1;
  let push = 0;
  let triedDry = false;
  const far = BATHS.map(() => 0);
  const art = stage(W, H, (c) => {
    art.still(c, 'tray', (d) => tray(d, bath), { key: bath });
    mat(c, shown, push);
    slab(c, shown);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const a = axes(LOOK, { x: 274, y: 66, w: 112, h: 112, dusk: true, across: { from: 0, to: MOST, marks: [0, 50, 100], name: 'rubs' }, up: { from: 0.4, to: 1, marks: [[0.4, '40'], [0.7, '70'], [1, '100']] } });

  const draw = () => {
    const now = area(bath, rubs);
    redraw(g,
      LOOK.cream(12, 22, rubs === 0 ? 'Loose wool' : now > 0.99 ? 'Nothing locks' : now > 0.7 ? 'Starting to felt' : 'Felt', { as: 'title' }),
      LOOK.cream(SIDE - 12, 22, `${rubs} rubs`, { anchor: 'end' }),
      LOOK.pale(12, H - 12, 'stitched line: the mat at the start'),
      LOOK.cream(252, 22, 'Its area', { as: 'title' }), LOOK.pale(252, 38, '% of the start'),
      ...a.ground,
      ...BATHS.flatMap((_, i) => (far[i] ? [a.curve(Array.from({ length: 41 }, (_, j) => { const v = (far[i] * j) / 40; return [v, area(i, v)] as const; }), DYES[i], i === bath ? 2.6 : 1.6)] : [])),
      ...BATHS.flatMap((_, i) => (far[i] >= 20 ? [LOOK.cream(a.X(far[i]) + (far[i] > 60 ? -2 : 5), a.Y(area(i, far[i])) + [15, 15, -8][i], ['dry', 'cold', 'hot'][i], { anchor: far[i] > 60 ? 'end' : 'start', color: DYES[i], edge: '#1a2150' })] : [])),
      a.dot(rubs, now, COL.you, 5.6),
      LOOK.cream(252, 238, 'From the side', { as: 'title' }),
      LOOK.cream(252, 324, now > 0.99 ? 'as thick as before' : `${(1 / now).toFixed(1)} times as thick`));
    art.paint();
  };
  let [from, to] = [1, 1];
  const work = glide((k) => { shown = from + (to - from) * k; push = Math.sin(k * Math.PI * 4) * 9 * (1 - k); draw(); }, 0.7);

  const settle = () => {
    f.readout.textContent = rubs === 0 ? 'A loose mat of carded wool. Choose a bath and rub it, with the button or by hand.' : BATHS[bath].say;
    if (bath === 0 && rubs >= 10) triedDry = true;
    if (triedDry && bath === 2 && area(bath, rubs) <= 0.7) t.done();
  };
  const rub = (more: number) => {
    rubs = Math.min(MOST, rubs + more);
    far[bath] = Math.max(far[bath], rubs);
    [from, to] = [shown, area(bath, rubs)];
    settle();
  };
  const fresh = () => { rubs = 0; from = to = shown = 1; push = 0; draw(); settle(); };

  // By hand: every 30 units the finger travels on the mat is a rub.
  let grip: { x: number; y: number; far: number } | null = null;
  const at = (e: PointerEvent) => { const r = art.svg.getBoundingClientRect(); const k = W / (r.width || 1); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k] as const; };
  art.svg.style.touchAction = 'pan-y';
  art.svg.style.cursor = 'grab';
  art.svg.addEventListener('pointerdown', (e) => { const [x, y] = at(e); if (x < SIDE) { grip = { x, y, far: 0 }; art.svg.setPointerCapture?.(e.pointerId); } });
  art.svg.addEventListener('pointermove', (e) => {
    if (!grip) return;
    const [x, y] = at(e);
    grip.far += Math.hypot(x - grip.x, y - grip.y);
    push = Math.max(-10, Math.min(10, push * 0.7 + (x - grip.x) * 0.8));
    [grip.x, grip.y] = [x, y];
    if (grip.far >= 30) { rub(Math.floor(grip.far / 30)); grip.far %= 30; }
    shown = area(bath, rubs);
    draw();
  });
  for (const end of ['pointerup', 'pointercancel']) art.svg.addEventListener(end, () => { grip = null; push = 0; draw(); });

  f.controls.append(
    pills('Bath', { options: BATHS.map((b) => b.name), value: bath, color: COL.water, onInput: (i) => { bath = i; fresh(); } }).node,
    el('div.row', {}, el('button.btn.btn-small', { type: 'button', onclick: () => { rub(10); work(); } }, 'Rub ten times'), el('button.btn.btn-small', { type: 'button', onclick: fresh }, 'New mat')));
  fresh();
  return f.node;
});
