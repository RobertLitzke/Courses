// The lesson's showpiece: put the focus where you touch, and watch every
// point of light in front of it and behind it open into a disc.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Ctx, type Stage } from '../../../../../models/diagram-art/src/stage';
import { fade, ramp } from '../../../../../models/diagram-art/src/paint';
import { LAYERS, discBeside, edgeAt, lens, scaleAt, sharpAt, type Lens } from '../../core/bokeh';
import { apertureLabel } from '../../core/camera';
import { lensPainter, paintFlat, type LensPainter } from './bokeh-gl';
import { EYE, HEAD_MM, TALL, makeScene, type Scene } from './bokeh-scene';
import { COL, apertureSlider, distance, figure, frame, slider } from './kit';
import { GLOW, LOOK } from './look';

const W = 400;
/** The picture's height, and the strip under it. */
const PIC = Math.round(W * TALL);
const STRIP = 76;
const H = PIC + STRIP;
const MID = PIC + STRIP / 2 + 1;
const TURN = 0.2;
const FAR = LAYERS.find((l) => l.id === 'far')!;
const BIRD = LAYERS.findIndex((l) => l.id === 'bird');

const mm = (v: number) => (v < 10 ? v.toFixed(1) : v.toFixed(0));

// What the reader should be able to work out: that the soft discs behind a
// bird are pictures of the lens's own opening. Its width against whatever is
// in focus is the opening's width, so what melts a background is an opening
// many millimeters across, and that takes the long zoom, not a small f-number.
// The scene is focused by touch, the sliders are the zoom and the aperture,
// and the strip sets the opening beside a far light's disc at the scale of
// what is in focus.
export const bokehFigure = figure(['head-wide'], (ctx, t) => {
  const units = ctx.save.units;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let eqFocal = 300;
  let n = 5.6;
  let aim = LAYERS.findIndex((l) => l.id === 'pines');
  /** Where the focus is on its way: from one layer's distance to another's. */
  let pull = { from: LAYERS[aim].behind, k: 1 };
  /** The mark on the picture, frame widths from its middle; null puts it on the thing itself. */
  let mark: { x: number; y: number } | null = { x: 0.2, y: -0.12 };
  let scene: Scene | null = null;
  let through: LensPainter | null = null;
  let quick = false;

  const view = (): Lens => {
    const to = lens({ eqFocal, n, focus: LAYERS[aim].behind });
    if (pull.k >= 1) return to;
    // The focus travels evenly in one over distance, as a lens group does.
    const s = pull.k * pull.k * (3 - 2 * pull.k);
    const at = 1 / ((1 - s) / Math.max(0.5, to.stand + pull.from) + s / to.focusAt);
    return lens({ eqFocal, n, focus: at - to.stand });
  };

  const art: Stage = stage(W, H, (c) => {
    c.fillStyle = ramp(c, 0, PIC, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
    c.fillRect(0, 0, W, H);
    const l = view();
    if (scene) {
      // Coarser while a slider or the focus moves: a phone has seven blurred layers to work out.
      const k = c.getTransform().a * (quick ? 0.7 : 1);
      const o = { round: l.round, turn: TURN };
      if (through) c.drawImage(through.draw(Math.round(W * k), Math.round(PIC * k), scene.sheets(l), o, quick), 0, 0, W, PIC);
      else paintFlat(c, W, PIC, scene.sheets(l), o);
      // Shade for the words along the top.
      c.fillStyle = ramp(c, 0, 0, 0, 46, [[0, 'rgba(14,20,20,0.62)'], [0.5, 'rgba(14,20,20,0.34)'], [1, 'rgba(14,20,20,0)']]);
      c.fillRect(0, 0, W, 46);
    }
    strip(c, l);
  }, 0.3);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  const ring = brackets();
  art.svg.append(ring, g);
  // The focus mark stands a moment and goes, as on a camera's screen.
  let gone = 0;
  const showMark = () => {
    ring.style.transition = 'none';
    ring.style.opacity = '1';
    clearTimeout(gone);
    gone = window.setTimeout(() => { ring.style.transition = 'opacity 0.5s'; ring.style.opacity = '0'; }, 1400);
  };
  const { cream, pale } = LOOK;

  let heldStop = () => {};
  const paint = () => {
    const l = view();
    heldStop();
    const thing = LAYERS[aim];
    const disc = discBeside(l, l.stand + FAR.behind);
    const birdSharp = sharpAt(l, l.stand);
    const there = thing.id === 'bird' ? 'the bird' : `the ${thing.name}`;
    const m = scaleAt(l, l.focusAt) * W / 1000;
    const spot = mark ?? { x: EYE[0] * scaleAt(l, l.stand), y: EYE[1] * scaleAt(l, l.stand) };
    const [bx, by] = [Math.max(16, Math.min(W - 16, W / 2 + spot.x * W)), Math.max(16, Math.min(PIC - 16, PIC / 2 + spot.y * W))];
    const [openAt, discAt] = [strips(l.open * m), strips(disc * m)];
    redraw(
      g,
      pale(12, 20, `${Math.round(eqFocal)} mm, ${apertureLabel(l.n)}`, { edge: 'rgba(12,16,20,0.7)' }),
      pale(W - 12, 20, `focused at ${distance(l.focusAt, units)}`, { anchor: 'end', color: GLOW.focus, edge: 'rgba(12,16,20,0.7)' }),
      pale(openAt.x, MID - 8, 'the lens opening', { color: GLOW.aperture }),
      cream(openAt.x, MID + 13, `${mm(l.open)} mm`, { as: 'title', color: GLOW.aperture }),
      pale(200 + discAt.x, MID - 8, 'a light far behind', { color: GLOW.light }),
      cream(200 + discAt.x, MID + 13, disc < 0.5 ? 'a point' : disc * m < 1.5 ? 'nearly a point' : `${mm(disc)} mm`, { as: 'title', color: GLOW.light }),
    );
    ring.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
    art.paint();
    art.svg.setAttribute('aria-label', `A bluebird on a branch, with grass in front, and bushes, pines and hills behind. The lens is at ${Math.round(eqFocal)} mm and ${apertureLabel(l.n)}, focused on ${there}. Arrow keys move the focus nearer and farther.`);
    const held = l.n > n + 0.05 ? ` The lens opens no wider than ${apertureLabel(l.n)} here.` : '';
    f.readout.textContent = thing.id !== 'bird'
      ? `The focus is on ${there}, ${distance(l.focusAt, units)} away${birdSharp ? '.' : `, and the bird, at ${distance(l.stand, units)}, is soft. Tap the bird to bring it back.`}${held}`
      : disc >= HEAD_MM
        ? `The bird is sharp, and each light in the pines is a disc wider than its head. The opening is ${mm(l.open)} mm across, and every disc is an image of it.`
        : `The bird is sharp. Beside it, a light in the far pines is a disc ${mm(disc)} mm wide, nearly as wide as the opening. The bird’s head is ${HEAD_MM} mm.${held}`;
    if (t.goal === 'head-wide' && thing.id === 'bird' && pull.k >= 1 && birdSharp && disc >= HEAD_MM) t.done();
  };

  // ---- Pulling the focus -----------------------------------------------------
  let running = false;
  const run = () => {
    if (running) return;
    running = true;
    let last = performance.now();
    const next = (now: number) => {
      if (ctx.closed.aborted) return;
      pull.k = Math.min(1, pull.k + Math.max(0, Math.min(0.05, (now - last) / 1000)) / 0.42);
      last = now;
      quick = pull.k < 1;
      paint();
      if (pull.k < 1) requestAnimationFrame(next);
      else running = false;
    };
    requestAnimationFrame(next);
  };
  const focusOn = (i: number, at: { x: number; y: number } | null) => {
    mark = at;
    showMark();
    if (i !== aim) {
      const now = view();
      aim = i;
      pull = { from: now.focusAt - now.stand, k: calm ? 1 : 0 };
      if (!calm) { run(); return; }
    }
    paint();
  };
  /** A tap that came before the scene was painted, kept for it. */
  let early: PointerEvent | null = null;
  const touch = (e: PointerEvent) => {
    if (!scene) { early = e; return; }
    const b = art.node.getBoundingClientRect();
    const [x, y] = [(e.clientX - b.left) / b.width - 0.5, ((e.clientY - b.top) / b.width) - TALL / 2];
    if (y > TALL / 2) return;
    const got = scene.touch(lens({ eqFocal, n, focus: 0 }), x, y);
    focusOn(LAYERS.indexOf(got), { x, y });
  };
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'crosshair';
  let down = false;
  /** A finger that has not lifted or moved sideways yet: it may be about to scroll the page. */
  let maybe: PointerEvent | null = null;
  art.node.addEventListener('pointerdown', (e) => {
    down = true;
    art.node.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'touch') maybe = e; else touch(e);
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!down || (maybe && Math.abs(e.clientX - maybe.clientX) < Math.max(8, Math.abs(e.clientY - maybe.clientY)))) return;
    maybe = null;
    touch(e);
  });
  art.node.addEventListener('pointerup', () => { if (maybe) touch(maybe); });
  for (const end of ['pointerup', 'pointercancel']) art.node.addEventListener(end, () => { down = false; maybe = null; });
  art.node.tabIndex = 0;
  art.node.addEventListener('keydown', (e) => {
    const by = ({ ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1 } as Record<string, number>)[e.key];
    if (!by) return;
    e.preventDefault();
    const l = view();
    const i = Math.max(0, Math.min(LAYERS.length - 1, aim + by));
    if (l.stand + LAYERS[i].behind > 1) focusOn(i, i === BIRD ? null : { x: 0.3, y: LAYERS[i].behind < 0 ? 0.3 : -0.1 });
  });

  // ---- The dials ----------------------------------------------------------------
  let rest = 0;
  /** Fewer samples while a slider moves, the full number when it stops. */
  const turned = () => {
    while (scene?.ready(view()));
    // Stepping forward can leave the near grass behind you.
    if (view().stand + LAYERS[aim].behind < 0.8) { aim = BIRD; mark = null; }
    quick = true;
    paint();
    clearTimeout(rest);
    rest = window.setTimeout(() => { quick = false; if (!ctx.closed.aborted) art.paint(); }, 140);
  };
  const stops = apertureSlider(n, (v) => { n = v; turned(); });
  /** The dial shows the opening the lens really has: zoomed in, it opens no wider than f/6.5. */
  heldStop = () => { const out = stops.node.querySelector('output, b, .value'); if (out) out.textContent = apertureLabel(view().n); };
  f.controls.append(
    slider('Zoom', { min: 200, max: 2000, scale: 'log', step: 1, value: eqFocal, show: (v) => `${Math.round(v)} mm`, onInput: (v) => { eqFocal = v; turned(); }, color: 'subject' }).node,
    stops.node,
  );

  const later = () => new Promise<void>((done) => requestAnimationFrame(() => done()));
  t.waitFor((async () => {
    if (!document.createElement('canvas').getContext?.('2d')) return;
    await later();
    if (ctx.closed.aborted) return;
    through = lensPainter();
    const made = makeScene();
    while (made.ready(view())) { await later(); if (ctx.closed.aborted) return; }
    scene = made;
    paint();
    if (early) touch(early);
    // The closer pictures, one a frame, so the zoom finds them painted.
    void (async () => { do await later(); while (!ctx.closed.aborted && made.ahead()); })();
  })());
  ctx.closed.addEventListener('abort', () => { clearTimeout(rest); clearTimeout(gone); through?.close(); }, { once: true });
  paint();
  return f.node;
});

/** Where a shape `wide` units across sits in its half of the strip, and where its words start. */
const strips = (wide: number) => { const r = Math.max(6, Math.min(34, wide / 2)); return { at: 14 + Math.max(r, 16), x: 14 + Math.max(r, 16) + r + 12 }; };

/** The opening and a far light's disc, side by side, at the scale of what is in focus. */
function strip(c: Ctx, l: Lens): void {
  const m = (scaleAt(l, l.focusAt) * W) / 1000;
  const disc = discBeside(l, l.stand + FAR.behind);
  const hole = (x: number, r: number) => {
    c.beginPath();
    for (let i = 0; i <= 72; i++) { const a = (i / 72) * 2 * Math.PI; const e = r * edgeAt(a, l.round, TURN); c.lineTo(x + Math.cos(a) * e, MID + Math.sin(a) * e); }
    c.closePath();
  };
  c.save();
  c.beginPath(); c.rect(0, PIC, W, STRIP); c.clip();
  const [a, b] = [strips(l.open * m).at, 200 + strips(disc * m).at];
  const r = Math.max(0.8, (l.open * m) / 2);
  // The iris: a ring of blades round the hole.
  c.save();
  c.beginPath(); c.arc(a, MID, r + 5, 0, 7);
  c.fillStyle = ramp(c, 0, MID - r - 5, 0, MID + r + 5, [[0, '#2b8b8f'], [1, '#124f53']]); c.fill();
  c.clip();
  c.strokeStyle = 'rgba(5,30,32,0.75)'; c.lineWidth = 0.9;
  for (let i = 0; i < 6; i++) { const q = TURN + (i * Math.PI) / 3; c.beginPath(); c.moveTo(a + Math.cos(q) * r, MID + Math.sin(q) * r); c.lineTo(a + Math.cos(q + 0.7) * (r + 9), MID + Math.sin(q + 0.7) * (r + 9)); c.stroke(); }
  c.restore();
  hole(a, r); c.fillStyle = '#121315'; c.fill(); c.strokeStyle = GLOW.aperture; c.lineWidth = 1.3; c.stroke();
  hole(b, Math.max(0.9, (disc * m) / 2)); c.fillStyle = fade(COL.light, 0.92); c.fill(); c.strokeStyle = '#ffdf9f'; c.lineWidth = 1; c.stroke();
  c.restore();
}

/** The camera's focus mark. */
function brackets(): SVGElement {
  const [r, s] = [14, 5];
  const d = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => `M${i * r} ${j * (r - s)}V${j * r}H${i * (r - s)}`).join('');
  return svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
    svg('path', { d, stroke: 'rgba(8,20,10,0.6)', 'stroke-width': 3.6 }), svg('path', { d, stroke: GLOW.focus, 'stroke-width': 1.8 }));
}
