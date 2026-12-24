// Lesson 4's showpiece: a piece of cloth to take hold of. The reader should be
// able to work out that a woven cloth has directions: pulled along its threads
// it will not give, pulled off them it leans and stretches, and a knit gives
// every way. Two pegs hold a square of cloth, worked out thread by thread
// (cloth-sim.ts) and lit (cloth-gl.ts). The hand can pull any point any way. The
// two choices are the cloth, and how the square was cut from it: the same pull
// at the same corner meets the threads in one cut and misses them in the other.
// Goal 'gives': a woven cloth pulled 18% longer. The cut the figure opens with, pulled down at a corner or the middle of the hem, falls short of it.

import { redraw } from 'didactics/draw';
import { fade, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { svg } from 'didactics/dom';
import { frame, pills } from 'didactics/figure';
import { painter, project, relief, unproject, VIEW, type Dyes } from './cloth-gl';
import { hang, PEGS, type Cloth, type Cut, type Give, type Hanging } from './cloth-sim';
import { COL, figure } from './kit';
import { LIT, LOOK, yarn } from './look';

const { w: W, h: H } = VIEW;
const CLOTHS: readonly Cloth[] = ['plain', 'denim', 'knit'];
const CUTS: readonly Cut[] = ['straight', 'bias'];
const NAMES: Record<Cloth, string> = { plain: 'plain weave', denim: 'denim', knit: 'jersey' };
const DYES: Record<Cloth, Dyes> = {
  plain: { warp: LIT.warp, weft: '#e9dcc0', one: LIT.yarn },
  denim: { warp: '#3a68a8', weft: '#e9e2d0', one: LIT.yarn },
  knit: { warp: '#6d9fd2', weft: '#6d9fd2', one: LIT.yarn },
};
/** How much longer the goal asks a weave to get. */
const GOAL = 0.18;

const AT_REST: Record<Cloth, Record<Cut, string>> = {
  plain: {
    straight: 'Plain weave, cut straight: the warp hangs down and the weft runs across. A thread each way is dyed rose here and there. Take hold of the cloth anywhere and pull.',
    bias: 'The same plain weave, with the square cut at 45° to the threads. Now no thread runs down from a peg. Pull the same places again.',
  },
  denim: {
    straight: 'Denim, a 3/1 twill in heavier yarn, cut straight. It is stiffer than the plain weave and hangs in broader folds. The back shows the pale weft.',
    bias: 'Denim with the square cut at 45° to its threads. Its diagonal ribs now run straight across or straight down.',
  },
  knit: {
    straight: 'Jersey: one yarn in rows of loops, with a row in rose here and there. It is soft, and its own weight already draws the loops out a little.',
    bias: 'Jersey cut at 45° to its rows. Pull the same places again and compare.',
  },
};

/** What a pull has done, in words. */
export function say(cloth: Cloth, g: Give): string {
  const more = Math.round(g.more * 100);
  if (more < 1) return 'The cloth is still slack between your hand and the peg. Pull away from the pegs until it comes tight.';
  const angle = Math.round(g.angle);
  if (cloth === 'knit') {
    return `${angle < 12 ? `Pulled along its ${g.weft ? 'rows' : 'columns of loops'}` : `Pulled at ${angle}° to its ${g.weft ? 'rows' : 'columns of loops'}`}, the jersey is ${more}% longer. ${g.weft && angle < 12 ? 'Each loop has widened, using yarn from its height.' : 'Each loop has changed shape, and the cloth narrows as the yarn moves into its length.'}`;
  }
  if (angle < 14) return `Pulled ${angle < 4 ? 'along' : `only ${angle}° off`} its ${g.weft ? 'weft' : 'warp'}, the ${NAMES[cloth]} is ${more}% longer. The small bends in the threads have flattened, and now the yarn itself takes the load.`;
  return `Pulled at ${angle}° to its threads, the ${NAMES[cloth]} is ${more}% longer. The threads are no longer than before. They have swung toward the pull, and the squares between them lean into diamonds.`;
}

export const pullClothFigure = figure(['gives'], (ctx, t) => {
  let cloth: Cloth = 'plain';
  let cut: Cut = 'straight';
  let held: { x: number; y: number } | null = null;
  let hanging: Hanging = hang(cloth, cut);
  /** The furthest this cloth has been drawn since the last change, for the words after it is let go. */
  let best = 0;
  let touched = false;
  const paintCloth = painter(LOOK.dusk);

  const art: Stage = stage(W, H, (c) => {
    if (paintCloth) {
      const k = c.getTransform().a;
      c.drawImage(paintCloth.draw(Math.round(W * k), Math.round(H * k), hanging.sheet, cloth, DYES[cloth]), 0, 0, W, H);
    } else plainly(c, hanging, DYES[cloth]);
    line(c);
  }, 0.3);
  const f = frame({ drawing: art.node, lines: 4 });
  const marks = svg('g');
  art.svg.append(marks);
  art.svg.setAttribute('aria-label', 'A square of cloth held by two pegs on a line. Drag any point of it to pull. With the keyboard, the arrow keys pull its lower right corner and Escape lets go.');
  art.svg.setAttribute('tabindex', '0');

  const write = () => {
    const g = hanging.give();
    const k = hanging.held();
    if (g && k >= 0) {
      const { at } = hanging.sheet;
      const [hx, hy] = project(at[3 * k], at[3 * k + 1], at[3 * k + 2]);
      const [px, py] = project(...g.from);
      const more = Math.round(g.more * 100);
      const long = Math.hypot(hx - px, hy - py) || 1;
      redraw(marks,
        ...([[COL.ink, 4, 0.5], [COL.you, 2, 1]] as const).map(([stroke, wide, opacity]) => svg('path', { d: `M${px},${py} L${hx - ((hx - px) / long) * 11},${hy - ((hy - py) / long) * 11}`, stroke, 'stroke-width': wide, 'stroke-linecap': 'round', opacity: more < 1 ? opacity * 0.5 : opacity })),
        svg('circle', { cx: hx, cy: hy, r: 11, fill: 'none', stroke: COL.ink, 'stroke-width': 4, opacity: 0.5 }),
        svg('circle', { cx: hx, cy: hy, r: 11, fill: 'none', stroke: COL.you, 'stroke-width': 2.4 }),
        LOOK.cream(13, H - 30, more < 1 ? 'slack' : `+${more}%`, { as: 'figure' }),
        LOOK.pale(14, H - 13, 'from peg to hand'),
      );
      best = Math.max(best, g.more);
      f.readout.textContent = say(cloth, g);
      if (cloth !== 'knit' && g.more >= GOAL) t.done();
    } else {
      redraw(marks, touched ? null : LOOK.pale(W / 2, H - 14, 'Take hold of the cloth anywhere, and pull', { anchor: 'middle' }));
      f.readout.textContent = best < 0.005 ? AT_REST[cloth][cut] : `Let go, the ${NAMES[cloth]} takes its old shape again. The most you drew it out was ${Math.round(best * 100)}%. ${best < 0.05 && cloth !== 'knit' ? 'Try the same place in another direction.' : 'Try another direction, or another cloth.'}`;
    }
  };

  // ---- Moving, until it is still ----
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let running = false;
  let seen = false;
  let stirred = 0;
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const wake = () => {
    stirred = performance.now();
    if (calm) {
      hanging.run(held ? 0.25 : 4);
      art.paint();
      write();
      return;
    }
    if (running || !seen) return;
    running = true;
    let last = performance.now();
    let told = 0;
    const step = (now: number) => {
      if (ctx.closed.aborted || !visible()) { running = false; return; }
      hanging.run(Math.max(0.001, Math.min(1 / 30, (now - last) / 1000)));
      last = now;
      art.paint();
      const still = now - stirred > 400 && hanging.speed() < 0.012;
      if (still || held || now - told > 150) { told = now; write(); }
      if (still) { running = false; return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { seen = true; wake(); } });
  io.observe(art.node);
  ctx.closed.addEventListener('abort', () => { io.disconnect(); paintCloth?.close(); }, { once: true });

  // ---- The hand ----
  const spot = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = art.svg.getBoundingClientRect();
    return [((e.clientX - b.left) / (b.width || 1)) * W, ((e.clientY - b.top) / (b.height || 1)) * H];
  };
  /** The point of the cloth under a place on the drawing, nearest the viewer; −1 off the cloth. */
  const under = ([x, y]: [number, number]): number => {
    const { at, count } = hanging.sheet;
    let [point, low] = [-1, 1];
    for (let k = 0; k < count; k++) {
      const [px, py] = project(at[3 * k], at[3 * k + 1], at[3 * k + 2]);
      const far = Math.hypot(px - x, py - y) / 13;
      if (far < 1 && far - at[3 * k + 2] * 3 < low) [point, low] = [k, far - at[3 * k + 2] * 3];
    }
    return point;
  };
  const lead = (x: number, y: number) => {
    held = { x, y };
    hanging.pull(...unproject(Math.max(8, Math.min(W - 8, x)), Math.max(20, Math.min(H - 8, y)), 0.05), 0.05);
    wake();
  };
  const letGo = () => {
    if (!held) return;
    held = null;
    hanging.release();
    art.svg.style.cursor = 'grab';
    wake();
  };
  const take = (point: number) => { hanging.grab(point); touched = true; };
  art.svg.style.cursor = 'grab';
  // A finger on the cloth pulls it; a finger beside it scrolls the page.
  art.svg.addEventListener('touchstart', (e) => { const p = e.touches[0]; if (p && under(spot(p)) >= 0) e.preventDefault(); }, { passive: false });
  art.svg.addEventListener('pointerdown', (e) => {
    const p = spot(e);
    const point = under(p);
    if (point < 0) return;
    take(point);
    try { art.svg.setPointerCapture?.(e.pointerId); } catch { /* a pointer already gone */ }
    art.svg.style.cursor = 'grabbing';
    lead(...p);
  });
  art.svg.addEventListener('pointermove', (e) => { if (held) lead(...spot(e)); });
  for (const end of ['pointerup', 'pointercancel']) art.svg.addEventListener(end, letGo);
  art.svg.addEventListener('blur', letGo);
  art.svg.addEventListener('keydown', (e) => {
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (e.key === 'Escape' || e.key === 'Enter') { letGo(); return; }
    if (!way) return;
    e.preventDefault();
    if (!held) {
      const { at, flat, count } = hanging.sheet;
      let k = 0;
      for (let i = 0; i < count; i++) if (flat[2 * i] - flat[2 * i + 1] > flat[2 * k] - flat[2 * k + 1]) k = i;
      take(k);
      const [x, y] = project(at[3 * k], at[3 * k + 1], at[3 * k + 2]);
      held = { x, y };
    }
    lead(Math.max(8, Math.min(W - 8, held.x + way[0] * 14)), Math.max(20, Math.min(H - 8, held.y + way[1] * 14)));
  });

  const changed = () => { best = 0; art.paint(); write(); wake(); };
  const which = pills('Cloth', { options: ['Plain', 'Denim', 'Knit'], value: 0, color: COL.you, onInput: (i: number) => { cloth = CLOTHS[i]; hanging.change(cloth); changed(); } });
  const how = pills('Cut', { options: ['Straight', 'On the bias'], value: 0, color: COL.you, onInput: (i: number) => { cut = CUTS[i]; held = null; hanging = hang(cloth, cut); changed(); } });
  f.controls.append(which.node, how.node);
  write();
  return f.node;
});

/** The line and its two pegs, in front of the cloth. */
function line(c: Ctx): void {
  const y = VIEW.y - 3;
  const pegs = PEGS.map((p) => project(p[0], p[1], p[2])[0]);
  yarn(c, [[[-10, y - 9], [pegs[0], y], [200, y + 2.5], [pegs[1], y], [W + 10, y - 9]]], 3.6, '#cbbd9c', { edge: 1 });
  for (const x of pegs) {
    c.save();
    c.translate(x, y);
    c.fillStyle = fade('#070a20', 0.35);
    c.beginPath(); c.roundRect(-3, -14, 11, 36, 2.5); c.fill();
    for (const [a, b] of [[-5.5, 0.2], [0.4, 5.4]]) {
      c.fillStyle = ramp(c, a, 0, a + 5, 0, [[0, '#e6c99d'], [0.5, '#c79d6c'], [1, '#7f5b3e']]);
      c.beginPath(); c.roundRect(a, -16, b - a, 35, 1.8); c.fill();
    }
    c.strokeStyle = '#8f98a8'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-6.4, -1.4); c.lineTo(6.2, -1.4); c.moveTo(-6.4, 1); c.lineTo(6.2, 1); c.stroke();
    c.restore();
  }
}

let shades = new Float32Array(0);
/** Where there is no WebGL: the same cloth in plain shaded triangles, far ones first. */
function plainly(c: Ctx, hanging: Hanging, dyes: Dyes): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  const s = hanging.sheet;
  if (shades.length !== s.count * 9) shades = new Float32Array(s.count * 9);
  relief(s, shades);
  const faces = Array.from({ length: s.tri.length / 3 }, (_, i) => [s.tri[3 * i], s.tri[3 * i + 1], s.tri[3 * i + 2]]);
  const deep = (q: number[]) => q.reduce((z, k) => z + s.at[3 * k + 2], 0);
  for (const q of faces.sort((a, b) => deep(a) - deep(b))) {
    const light = q.reduce((sum, k) => sum + (-0.6 * shades[9 * k + 3] + 0.53 * shades[9 * k + 4] + 0.6 * shades[9 * k + 5]) / 3, 0);
    c.fillStyle = c.strokeStyle = mix(dyes.warp, '#0d1130', 0.65 - 0.6 * Math.abs(light));
    c.lineWidth = 0.6;
    c.beginPath();
    for (const k of q) { const [x, y] = project(s.at[3 * k], s.at[3 * k + 1], s.at[3 * k + 2]); c.lineTo(x, y); }
    c.closePath(); c.fill(); c.stroke();
  }
}
