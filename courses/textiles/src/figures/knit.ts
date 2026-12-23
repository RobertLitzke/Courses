// Lesson 4, a marquee: why a weave holds its shape and a knit does not. The
// reader should be able to work out that the way the yarn is laid decides how
// far a cloth gives, because the yarn itself never gets longer. One pull, by
// slider or by hand on the cloth, and three ways to lay the same yarn: woven
// and pulled along its threads, woven and pulled on the bias, knitted. One
// yarn is dyed rose, and lies by itself under the cloth so its path can be
// followed. The geometry is in knit-art.ts.
// Goal 'both': the weave and the knit each pulled hard.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { frame, pills } from 'didactics/figure';
import { COL, figure, slider } from './kit';
import { CX, CY, H, REST, STRETCH, W, cloth, ground, lean, rods, single, size, type Kind } from './knit-art';
import { LOOK, stitch } from './look';

export { STRETCH };

const CREAM = '#f5f0e2';

const KINDS: readonly Kind[] = ['woven', 'bias', 'knitted'];
const NAMES: Record<Kind, [string, string]> = {
  woven: ['Plain weave', 'pulled along its threads'],
  bias: ['The weave on the bias', 'pulled along its diagonal'],
  knitted: ['Plain knit (jersey)', 'pulled along its rows'],
};
const AT_REST: Record<Kind, string> = {
  woven: 'The rose yarn is a weft thread. It already runs almost straight across, bending a little over and under each warp thread. Pull and see how much that leaves.',
  bias: 'The same cloth, turned 45°. Now no thread runs along the pull: the rose yarn slopes across it, and meets the other set at a right angle.',
  knitted: 'One yarn runs along each row in loops, each loop pulled through one in the row below. Most of its length goes up and down, not across.',
};

function say(kind: Kind, pull: number): string {
  const { strain, tall } = size(kind, pull);
  const more = Math.max(1, Math.round(strain * 100));
  if (pull < 0.03) return AT_REST[kind];
  if (kind === 'woven') return `${strain < 0.01 ? 'Under 1' : more}% longer. The pull has only the small bends in the weft to flatten. After that the yarn itself takes the load, so the cloth keeps its shape.`;
  if (kind === 'bias') return `${more}% longer and ${Math.round((1 - tall) * 100)}% narrower in the middle. The threads swing toward the pull, and the square mesh leans into diamonds with ${Math.round(2 * lean(strain))}° corners.`;
  return `${more}% longer and ${Math.round((1 - tall) * 100)}% narrower in the middle. Yarn from the height of each loop moves into its width. Let go and the loops spring most of the way back.`;
}

export const knitFigure = figure(['both'], (_ctx, t) => {
  let kind: Kind = 'woven';
  let pull = 0;
  /** The pull as drawn: it runs up from nothing when the cloth is changed, so each is seen stretching. */
  let shown = 0;
  const pulled = new Set<Kind>();
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', ground);
    cloth(c, kind, shown);
    single(c, kind, shown);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  const draw = () => {
    const { strain } = size(kind, shown);
    const [l, r] = rods(kind, shown);
    const [x0, y0] = [CX - REST.w / 2, CY - REST.h / 2];
    const pct = strain * 100;
    const arrow = (x: number, way: 1 | -1) => svg('path', { d: `M${x},${CY} h${way * (5 + 9 * shown)} m0,-5.5 l${way * 8},5.5 l${-way * 8},5.5 Z`, fill: COL.you, stroke: COL.you, 'stroke-width': 2.8, 'stroke-linejoin': 'round' });
    redraw(g,
      LOOK.cream(12, 21, NAMES[kind][0], { as: 'title' }),
      LOOK.pale(388, 21, NAMES[kind][1], { anchor: 'end' }),
      ...(shown > 0.02 ? [[COL.ink, 3.4, 0.55], [CREAM, 1.7, 1]] as const : []).map(([dye, wide, opacity]) => stitch([[x0, y0], [x0 + REST.w, y0], [x0 + REST.w, y0 + REST.h], [x0, y0 + REST.h]], dye, { closed: true, wide, opacity })),
      ...(shown > 0.02 ? [arrow(l - 12, -1), arrow(r + 12, 1)] : []),
      LOOK.cream(12, 226, !pct ? 'At rest' : pct < 1 ? 'Under 1% longer' : `${Math.round(pct)}% longer`, { as: 'title' }),
      ...(shown > 0.02 ? [LOOK.pale(388, 226, 'stitched line: size at rest', { anchor: 'end' })] : []),
      LOOK.pale(12, 252, { woven: 'The rose yarn from the side, enlarged', bias: 'The rose yarn and warp, enlarged', knitted: 'The rose yarn by itself, enlarged' }[kind]),
      LOOK.pale(388, 252, 'its length: no change', { anchor: 'end' }),
    );
    art.paint();
  };

  const settle = () => {
    f.readout.textContent = say(kind, pull);
    if (pull >= 0.8) pulled.add(kind);
    if (pulled.has('woven') && pulled.has('knitted')) t.done();
  };
  let [from, to] = [0, 0];
  const run = glide((k) => { shown = from + (to - from) * k; draw(); }, 0.8);

  const which = pills('Cloth', { options: ['Woven', 'Bias', 'Knitted'], value: 0, color: COL.you, onInput: (i) => {
    kind = KINDS[i];
    [from, to] = [0, pull];
    run();
    settle();
  } });
  const s = slider('Pull', { min: 0, max: 100, step: 1, value: 0, show: (v) => (v === 0 ? 'none' : v === 100 ? 'as far as it goes' : `${v}%`), color: 'you', onInput: (v) => {
    pull = v / 100;
    // Any run still going ends here too.
    from = to = shown = pull;
    draw();
    settle();
  } });
  hand(art.svg, () => pull, (v) => s.set(Math.round(v * 100)));
  // First to the eye, last in the page, so the sliders keep the places readers' saved positions know them by.
  which.node.style.order = '-1';
  f.controls.append(s.node, which.node);
  draw();
  settle();
  return f.node;
});

/** Pull the cloth itself: a drag away from its middle, on either side, over 90 units. */
function hand(on: SVGSVGElement, now: () => number, to: (pull: number) => void): void {
  let grip: { x: number; way: number; pull: number } | null = null;
  const x = (e: PointerEvent) => ((e.clientX - on.getBoundingClientRect().left) / (on.getBoundingClientRect().width || 1)) * W;
  on.style.touchAction = 'pan-y';
  on.style.cursor = 'ew-resize';
  on.addEventListener('pointerdown', (e) => {
    grip = { x: x(e), way: x(e) < CX ? -1 : 1, pull: now() };
    on.setPointerCapture?.(e.pointerId);
  });
  on.addEventListener('pointermove', (e) => { if (grip) to(Math.max(0, Math.min(1, grip.pull + ((x(e) - grip.x) * grip.way) / 90))); });
  for (const end of ['pointerup', 'pointercancel']) on.addEventListener(end, () => { grip = null; });
}
