// Lesson 18's showpiece: the sky behind a black hole.
//
// What the reader should be able to work out: what a black hole does to light
// is what its mass does, and it does it to all the light that comes near, not
// only the light it swallows. The sky behind is spread out round it, a star
// straight behind is a ring, the dark disc is 2.6 times as wide as the horizon
// inside it, and a neutron star of the same mass bends the same sky the same
// way. Light rays are followed backward from the eye through curved space
// (hole-rays.ts). The reader turns the sky by hand, comes nearer, and changes
// what is there.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, pills, reducedMotion, slider as anySlider } from 'didactics/figure';
import { stage } from '../../../../models/diagram-art/src/stage';
import { CRITICAL, horizonKm } from './hole-rays';
import { ANTARES } from './hole-stars';
import { Eye, view, type Scene, type V3 } from './hole-view';
import { COL, figure } from './kit';
import { GOLD, INKS, LOOK } from './look';

const W = 400;
const H = 384;
const DEG = Math.PI / 180;
/** Two Suns: as much as a neutron star can hold, near enough, and so what both can weigh. */
const RS = horizonKm(2);
/** A neutron star's radius, km. */
const STAR = 12;
const THINGS = ['empty', 'neutron star', 'black hole'] as const;
const EDGE = 'rgba(4,7,24,0.85)';
const km = (x: number) => `${Math.round(x)} km`;

export const blackHoleFigure = figure(['ring'], (ctx, t) => {
  let away = 130;
  let what = 2;
  let last: 'start' | 'turn' | 'near' | 'what' = 'start';
  const eye = new Eye([Math.cos(-9 * DEG) * Math.cos(-9 * DEG), Math.cos(-9 * DEG) * Math.sin(-9 * DEG), Math.sin(-9 * DEG)] as V3, 38 * DEG);
  /** What is drawn, which follows what is picked. */
  const now = { mass: 1, body: 0 };
  const scene = (): Scene => ({ far: away / RS, body: now.body / RS, mass: now.mass, shine: now.body > RS * now.mass ? ((1 - (RS * now.mass) / now.body) / (1 - RS / STAR)) ** 2 : 0 });

  const look = view(W, H);
  const art = stage(W, H, (c) => look.paint(c, eye, scene()), 0.25);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  // Antares itself: a finger on it moves the sky any way at once, where elsewhere a stroke up or down scrolls the page.
  const star = svg('circle', { r: 26, fill: 'transparent' });
  star.style.touchAction = 'none';
  art.svg.append(g, star);
  art.svg.setAttribute('aria-label', 'The sky behind a black hole, seen from close by. Drag, or use the arrow keys, to move the sky round behind it.');

  const words = () => {
    const [cx, cy] = [W / 2, H / 2];
    const { near, round, angle } = look.images(eye, ANTARES);
    const ringed = what > 0 && angle < 0.5 * DEG;
    star.style.display = near && !ringed ? '' : 'none';
    if (near) { star.setAttribute('cx', near[0].toFixed(1)); star.setAttribute('cy', near[1].toFixed(1)); }
    const parts: SVGElement[] = [
      LOOK.cream(12, 26, ['Empty space', 'A neutron star', 'A black hole'][what], { as: 'title', edge: EDGE }),
      LOOK.pale(12, 43, what ? 'the mass of two Suns' : 'the sky as it is', { edge: EDGE }),
    ];
    if (what === 2 && now.body <= RS && now.mass > 0.99) {
      const [r, dark] = [look.straight(away / RS), look.disc()];
      parts.push(svg('circle', { cx, cy, r: r.toFixed(1), fill: 'none', stroke: INKS.cream, 'stroke-width': 1.3, 'stroke-dasharray': '4 3.5', opacity: 0.85 }));
      if (dark > 44) parts.push(LOOK.cream(cx, cy + Math.min(r + 15, dark - 6), 'horizon', { anchor: 'middle' }));
    }
    const tag = (p: [number, number], name: string) => {
      // Away from the hole, unless that runs off the picture.
      const right = p[0] < 90 || (p[0] > cx - 12 && p[0] < W - 96);
      if (p[0] < 4 || p[0] > W - 4 || p[1] < 6 || p[1] > H - 4 || (p[1] < 56 && p[0] < 210)) return;
      parts.push(LOOK.cream(p[0] + (right ? 13 : -13), Math.max(16, p[1] + 4), name, { anchor: right ? 'start' : 'end', color: GOLD, edge: EDGE }));
    };
    if (ringed) parts.push(LOOK.cream(cx, cy - look.ring() - 12, 'Antares, from every side', { anchor: 'middle', color: GOLD, edge: EDGE }));
    else {
      if (near) tag(near, 'Antares');
      if (round && what && Math.hypot(round[0] - cx, round[1] - cy) > look.disc() + 7) tag(round, 'Antares again');
    }
    redraw(g, ...parts);
    say(angle, ringed);
  };

  const say = (angle: number, ringed: boolean) => {
    const off = `${Math.max(1, Math.round(angle / DEG))}°`;
    const disc = Math.round(2 * CRITICAL * RS);
    f.readout.textContent =
      !what ? `With nothing here, starlight comes straight and every star is in its true place. Antares is ${angle < 0.5 * DEG ? 'exactly in the middle' : `${off} from the middle`}.`
      : last === 'near' && what === 2 ? (away < 45 ? `From ${km(away)} the dark disc is ${Math.round((2 * Math.atan(look.disc() / look.unitsPer)) / DEG)}° wide, yet you could still turn round and leave. The way back closes only at the horizon, ${km(RS)} from the center.` : `The horizon (dashed) is ${km(2 * RS)} across, but the dark disc is ${disc} km, 2.6 times as wide. Light aimed that near is bent into the hole and never reaches you.`)
      : ringed ? `Antares is exactly behind. Its light is bent in round every side at once, so you see one star as a ring. ${what === 1 ? 'The neutron star makes the same ring as the black hole: only the mass counts.' : 'The light that makes the ring passes well outside the horizon.'}`
      : last === 'what' && what === 1 ? 'The same two Suns as a neutron star, 24 km across. Its own light bends too: the violet rim is its far side. The sky round it is exactly the sky round the black hole.'
      : last !== 'start' && angle < 14 * DEG ? `Antares is ${off} from exactly behind. Some of its light passes one side of the ${THINGS[what]} and some the other, so you see it twice.`
      : last === 'near' ? `From ${km(away)}, the sky round the neutron star is the sky you would see round a black hole of the same mass. The violet rim is the star’s far side, seen by light bent round to you.`
      : `Antares is ${off} from exactly behind the ${THINGS[what]}. Every star here looks pushed outward, because its light was bent on its way past.${last === 'start' ? ' The dashed circle is the horizon.' : ''}`;
  };
  const paint = () => { art.paint(); words(); };
  const place = () => { look.set(scene()); paint(); };

  // ---- Turning the sky by hand ----
  const aligned = () => eye.off(ANTARES).angle;
  const check = () => { if (what === 2 && t.goal === 'ring' && aligned() < 0.5 * DEG) t.done(); };
  let run = 0;
  /** Run `step` each frame (seconds since the last) until it says stop, or something else moves. */
  const move = (step: (dt: number) => boolean) => {
    const id = ++run;
    let then = performance.now();
    const tick = (at: number) => {
      if (id !== run || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(0.05, (at - then) / 1000));
      then = at;
      if (step(dt)) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  /** Close to exactly behind, the sky settles there. */
  const settle = (within: number) => {
    if (!what || aligned() > within) return false;
    const go = (share: number) => {
      const o = eye.off(ANTARES);
      eye.turn(-o.x * o.angle * share, -o.y * o.angle * share);
      if (o.angle * (1 - share) < 0.02 * DEG) { paint(); check(); return false; }
      paint();
      return true;
    };
    if (reducedMotion()) { run++; go(1); } else move((dt) => go(1 - Math.exp(-dt * 11)));
    return true;
  };
  const turn = (x: number, y: number) => { last = 'turn'; eye.turn(x, y); paint(); };

  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  art.node.tabIndex = 0;
  let grip: { x: number; y: number; at: number; vx: number; vy: number } | null = null;
  const scale = () => W / (art.node.clientWidth || W) / look.unitsPer;
  art.node.addEventListener('pointerdown', (e) => {
    run++;
    grip = { x: e.clientX, y: e.clientY, at: performance.now(), vx: 0, vy: 0 };
    art.node.setPointerCapture?.(e.pointerId);
    art.node.style.cursor = 'grabbing';
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!grip) return;
    const k = scale();
    const [dx, dy, dt] = [(e.clientX - grip.x) * k, (grip.y - e.clientY) * k, Math.max(0.004, (performance.now() - grip.at) / 1000)];
    const keep = Math.exp(-dt * 25);
    grip = { x: e.clientX, y: e.clientY, at: performance.now(), vx: grip.vx * keep + (dx / dt) * (1 - keep), vy: grip.vy * keep + (dy / dt) * (1 - keep) };
    turn(dx, dy);
  });
  const release = () => {
    if (!grip) return;
    let { vx, vy } = grip;
    if (performance.now() - grip.at > 80) vx = vy = 0;
    grip = null;
    art.node.style.cursor = 'grab';
    if (settle(3 * DEG) || reducedMotion() || Math.hypot(vx, vy) < 0.15) return;
    const cap = Math.min(1, 2.2 / Math.hypot(vx, vy));
    [vx, vy] = [vx * cap, vy * cap];
    // It glides on and slows; passing close to exactly behind, it settles there.
    move((dt) => {
      turn(vx * dt, vy * dt);
      const slow = Math.exp(-dt * 3.2);
      [vx, vy] = [vx * slow, vy * slow];
      if (Math.hypot(vx, vy) < 0.5 && settle(3 * DEG)) return false;
      return Math.hypot(vx, vy) > 0.02;
    });
  };
  for (const end of ['pointerup', 'pointercancel']) art.node.addEventListener(end, release);
  art.node.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!way) return;
    e.preventDefault();
    run++;
    turn(way[0] * 1.5 * DEG, way[1] * 1.5 * DEG);
    settle(1.1 * DEG);
  });

  // ---- How near, and what is there ----
  const near = anySlider('Your distance', { value: away, min: 25, max: 400, scale: 'log', show: km, color: COL.light, onInput: (v) => { away = v; last = 'near'; place(); } });
  let swaps = 0;
  const swap = (i: number) => {
    const from = { ...now };
    const to = { mass: i ? 1 : 0, body: i === 1 ? STAR : 0 };
    // Things grow out of nothing and shrink back to it. A neutron star and a hole change into each other by size alone, their mass and so their sky the same.
    const [a, b] = [from.mass < 0.01 ? 0 : from.body || RS, to.mass ? to.body || (from.mass < 0.01 ? 0 : RS) : 0];
    [what, last] = [i, 'what'];
    let k = 0;
    // On a count of its own: a finger that takes hold of the sky meanwhile must not leave it half changed.
    const id = ++swaps;
    const step = (dt: number) => {
      k = Math.min(1, k + dt / 0.8);
      const e = k * k * (3 - 2 * k);
      now.mass = from.mass + (to.mass - from.mass) * e;
      now.body = k === 1 ? to.body : a + (b - a) * e;
      place();
      if (k === 1) check();
      return k < 1;
    };
    if (reducedMotion() || !art.node.clientWidth) { step(9); return; }
    let then = performance.now();
    const tick = (at: number) => {
      if (id !== swaps || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(0.05, (at - then) / 1000));
      then = at;
      if (step(dt)) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const things = pills('In the middle', { options: THINGS, value: what, color: COL.light, onInput: swap }).node;
  // The pills say it all, and without the label they fit one row.
  things.style.display = 'block';
  (things.firstElementChild as HTMLElement).style.display = 'none';
  for (const p of things.querySelectorAll<HTMLElement>('.fig-pill')) p.style.paddingInline = 'clamp(7px, 2.4vw, 13px)'; // one row on a phone 360 px wide too
  f.controls.append(near.node, things);
  ctx.closed.addEventListener('abort', () => { run++; look.close(); }, { once: true });
  place();
  return f.node;
});
