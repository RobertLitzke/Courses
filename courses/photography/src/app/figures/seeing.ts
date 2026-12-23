// Figures about the decisions made with your feet: stepping aside to choose
// what is behind the subject (parallax), and walking around it to choose
// where the light comes from.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { P950, fromEquivalent, widestAperture } from '../../core/camera';
import { shoot, settingsLine } from '../../core/shot';
import { MEADOW, place, stepAside, type Placed } from '../../core/stage';
import { stagePictures } from '../stage/pictures';
import { stageRenderer, type Picture } from '../stage/render';
import { COL, distance, figure, frame, slider } from './kit';
import { H as LIGHT_H, W as LIGHT_W, paintLight } from './light-art';
import { CARD, GLOW, LOOK } from './look';
import { print } from './print';
import { rule } from './strips';

const W = 760;
const H = Math.round((W * P950.sensor.h) / P950.sensor.w);

/** How far the photographer stands from the deer, metres: as close as it will let you. */
export const DEER_AT = 40;
/** Half the deer's width, metres, and the forest's right edge before anyone moves. */
const DEER_HALF = 0.75;

/** Where the forest's edge falls against the deer after a step: + to the deer's right, metres at the deer. */
export function forestEdge(step: number): number {
  const forest = MEADOW.planes.find((p) => p.id === 'forest')!;
  const moved = stepAside(MEADOW, step, DEER_AT).planes.find((p) => p.id === 'forest')!;
  const right = (moved.x ?? 0) + forest.width / 2;
  return (right * DEER_AT) / (DEER_AT + forest.behind);
}

/** The meadow from above, to one scale both ways: the camera on the left, looking right; the lens's view in it. */
const PLAN = { x: 40, y: 72, s: 2.35, forest: 100 } as const;
function plan(step: number, halfFrame: number): SVGElement[] {
  const { x: X0, y: Y0, s } = PLAN;
  const forest: number = PLAN.forest;
  const X = (m: number) => X0 + m * s;
  const Y = (m: number) => Y0 + m * s; // to the right of the camera is down
  const { ink, soft } = LOOK;
  const edge = (forestEdge(0) * forest) / DEER_AT; // the forest's right edge, metres right of the middle
  // From the camera, through a point at the deer, on to the forest's distance.
  const reach = (at: number, to = forest) => step + ((at - step) * to) / DEER_AT;
  const [lo, hi, mid] = [reach(-halfFrame, 118), reach(halfFrame, 118), reach(0)];
  const at = forestEdge(step);
  const id = 'meadow-plan';
  const trees = Array.from({ length: 44 }, (_, i) => [forest + (i % 3) * 5.4 + ((i * 7) % 4) * 0.5, edge - 1.6 - Math.floor(i / 3) * 3.4 - (i % 3) * 1.1] as const);
  return [
    svg('defs', {}, svg('clipPath', { id }, svg('rect', { x: 10, y: 4, width: 380, height: 134, rx: 3 }))),
    svg('g', { 'clip-path': `url(#${id})` },
      svg('rect', { x: 10, y: 4, width: 380, height: 134, fill: '#d9dcc4' }),
      svg('path', { d: `M${X(0)} ${Y(step)}L${X(118)} ${Y(lo)}V${Y(hi)}Z`, fill: '#ffffff', opacity: 0.55 }),
      ...trees.flatMap(([tx, ty]) => [svg('circle', { cx: X(tx), cy: Y(ty), r: 6.4, fill: '#2c4434' }), svg('circle', { cx: X(tx) - 1.5, cy: Y(ty) - 1.8, r: 3.4, fill: '#48664d' })]),
      svg('path', { d: `M${X(0)} ${Y(step)}L${X(118)} ${Y(lo)}M${X(0)} ${Y(step)}L${X(118)} ${Y(hi)}`, stroke: COL.ink, 'stroke-width': 1, opacity: 0.55, fill: 'none' }),
      rule(X(0), Y(step), X(forest), Y(mid), CARD.time, 1.6),
      svg('path', { d: `M${X(forest)} ${Y(mid)}m-6 -4l7 4l-7 4z`, fill: CARD.time }),
      // Ten metres either way.
      rule(X(0), Y(-10), X(0), Y(10), COL.ink, 1.2, 0.5),
      ...[-10, -5, 0, 5, 10].map((m) => rule(X(0) - 4, Y(m), X(0) + 4, Y(m), COL.ink, 1.2, 0.5)),
      svg('path', { d: `M${X(0) - 11} ${Y(step) - 6}h11v3h5v6h-5v3h-11z`, fill: COL.ink }),
      // The deer, side on.
      svg('ellipse', { cx: X(DEER_AT), cy: Y(0), rx: 3.4, ry: 7, fill: '#8a5a36', stroke: '#fafaf9', 'stroke-width': 1.2 })),
    soft(16, 20, 'left'), soft(16, 132, 'right'),
    ink(X(DEER_AT), Y(0) + (step < 0 ? 26 : -16), 'deer', { anchor: 'middle', edge: '#eef0e4' }),
    ink(318, 24, 'forest', { edge: '#d9dcc4' }), soft(318, 124, 'open hills', { edge: '#d9dcc4' }),
    ink(388, Math.max(48, Math.min(104, Y(mid) + 4)), at > DEER_HALF ? 'forest behind' : at < -DEER_HALF ? 'hills behind' : 'edge behind', { anchor: 'end', color: CARD.time, edge: '#eef0e4' }),
  ];
}

/**
 * The deer in the meadow from 40 m. Stepping sideways (the camera turning to
 * keep the deer in the middle) slides the forest edge across behind it: a
 * few metres decide whether the deer stands against dark trees or open
 * hills. Zooming in narrows how much background the frame shows at all.
 */
export const stepAsideFigure = figure(['dark-behind'], (ctx, t) => {
  const units = ctx.save.units;
  const canvas = el('canvas.shot', { width: W, height: H, role: 'img', 'aria-label': 'A deer in a meadow, a forest edge and open hills behind' }) as HTMLCanvasElement;
  const view = print(canvas, { strip: 142 });
  const { caption } = view;
  const f = frame({ drawing: view.node, lines: 3 });
  f.node.classList.add('shot-body');
  const renderer = stageRenderer(canvas);
  let pictures: ReadonlyMap<string, Picture> = new Map();
  let planes = MEADOW.planes;
  let eqFocal = 300;
  let step = -6;
  let frameId = 0;
  let latest: Placed[] = [];

  const paint = () => {
    const focal = fromEquivalent(P950, eqFocal);
    const n = widestAperture(P950, focal);
    const placed = place(stepAside({ ...MEADOW, planes }, step, DEER_AT), { focal, n, stand: DEER_AT, focusAt: DEER_AT });
    latest = placed;
    if (!frameId) frameId = requestAnimationFrame(() => { frameId = 0; renderer.draw(latest, pictures); });
    caption.textContent = `${settingsLine(shoot({ subjectAt: DEER_AT, near: DEER_AT, far: null, ev: 13 }, { eqFocal, aperture: n }))} · ${step === 0 ? 'where you started' : `${distance(Math.abs(step), units)} to the ${step > 0 ? 'right' : 'left'}`}`;
    const edge = forestEdge(step);
    const halfFrame = (DEER_AT * P950.sensor.w) / focal / 2; // half the frame's width at the deer, metres
    redraw(view.strip, ...plan(step, halfFrame));
    const behind = edge > DEER_HALF ? 'forest' : edge < -DEER_HALF ? 'hills' : 'edge';
    const say = behind === 'forest'
      ? (edge > halfFrame ? 'Dark forest fills the whole background: the deer stands out like a portrait.' : 'Dark forest behind the deer, with open country at the side of the frame.')
      : behind === 'hills'
        ? (-edge > halfFrame ? 'Open hills fill the background: the deer is part of a landscape.' : 'Open hills behind the deer, with the forest at the side of the frame.')
        : 'The forest edge cuts right behind the deer: a line through its back.';
    f.readout.textContent = `${say} Stepping ${distance(5, units)} slides the forest edge ${distance((5 * 60) / (DEER_AT + 60), units)} across behind it.`;
    if (t.goal === 'dark-behind' && edge > halfFrame && eqFocal >= 400) t.done();
  };

  f.controls.append(
    slider('Step sideways', { min: -10, max: 10, step: 0.5, value: step, show: (v) => (v === 0 ? 'where you started' : `${distance(Math.abs(v), units)} ${v > 0 ? 'right' : 'left'}`), onInput: (v) => { step = v; paint(); }, color: 'subject' }).node,
    slider('Zoom', { min: 150, max: 1500, scale: 'log', value: eqFocal, show: (v) => `${Math.round(v)} mm`, onInput: (v) => { eqFocal = v; paint(); }, color: 'aperture' }).node,
  );
  t.waitFor(stagePictures(MEADOW).then((got) => { pictures = got.pictures; planes = got.planes; paint(); }));
  paint();
  return f.node;
});

/**
 * Where the light comes from, on a bird drawn as two rounded shapes. The sun
 * is walked around it: behind the photographer (front light: flat, every
 * feather lit, a bright catchlight in the eye), to the side (half lit, half
 * shadow, the most shape), and behind the bird (the body dark, its outline
 * glowing). None is right; each makes a different picture.
 */
export const lightFigure = figure(['all-three'], (_ctx, t) => {
  let angle = 0; // degrees: 0 the sun behind you, 90 to the side, 180 behind the bird
  const tried = new Set<string>();
  const art: Stage = stage(LIGHT_W, LIGHT_H, (c) => paintLight(c, art, angle), LOOK.grain);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  const paint = () => {
    const a = (angle * Math.PI) / 180;
    const kind = angle <= 35 ? 'front' : angle >= 145 ? 'back' : angle >= 60 && angle <= 120 ? 'side' : 'between';
    if (kind !== 'between') tried.add(kind);
    const { cream, pale } = LOOK;
    const [x, y, r] = [340, 262, 31];
    const [sx, sy] = [x - r * Math.sin(a), y + r * Math.cos(a)];
    art.paint();
    redraw(
      g,
      kind !== 'between' && cream(14, 26, `${kind} light`, { as: 'title', edge: 'rgba(20,24,22,0.6)' }),
      // From above: the bird in the middle, you below it, the sun walked round.
      svg('rect', { x: 288, y: 204, width: 106, height: 120, rx: 4, fill: '#242528', opacity: 0.86 }),
      svg('circle', { cx: x, cy: y, r, fill: 'none', stroke: LOOK.color.pale, 'stroke-width': 1 }),
      pale(296, 219, 'from above'),
      svg('path', { d: `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(x - 11 * Math.sin(a)).toFixed(1)} ${(y + 11 * Math.cos(a)).toFixed(1)}`, stroke: GLOW.light, 'stroke-width': 2.4 }),
      svg('circle', { cx: sx, cy: sy, r: 7.5, fill: COL.light, stroke: '#fff1d2', 'stroke-width': 1.5 }),
      svg('path', { d: `M${x - 9} ${y}c3 -6 11 -6 15 -1l7 1l-7 1c-4 5 -12 5 -15 -1z`, fill: '#7fa6de' }),
      svg('path', { d: `M${x} ${y + r + 10}l-7 12h14z`, fill: LOOK.color.cream }),
      cream(x + 12, y + r + 22, 'you'),
    );
    f.readout.textContent = {
      front: 'The sun behind you: every feather lit, a catchlight in the eye, but flat, with little sense of shape.',
      side: 'The sun to the side: one half lit and one in shadow. The most shape and texture, and the hardest exposure.',
      back: 'The sun behind the bird: the body goes dark and the outline glows. Expose for the rim.',
      between: 'Between the three: a bit of each.',
    }[kind];
    if (t.goal === 'all-three' && tried.size === 3) t.done();
  };

  f.controls.append(slider('Where the sun is', { min: 0, max: 180, step: 5, value: angle, show: (v) => (v <= 35 ? 'behind you' : v >= 145 ? 'behind the bird' : v >= 60 && v <= 120 ? 'to the side' : `${v}°`), onInput: (v) => { angle = v; paint(); }, color: 'warm' }).node);
  paint();
  tried.clear();
  return f.node;
});
