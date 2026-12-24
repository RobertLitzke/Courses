// Lesson 9's showpiece: the common-emitter stage as a landscape, where height
// is voltage. What the reader should be able to work out: why the collector
// swings the other way and Rc / Re times as far, and that the wave goes flat
// where the collector runs out of height, against the 9 V shelf when the
// transistor shuts and on the emitter when it is fully open, so the resting
// height decides which end goes first. The reader lifts the base by hand or
// runs a wave through it; the two sliders are the size of the wave and where
// the base rests. Seen from above it is the schematic again.
// Goal 'ends': a wave flat only at the top, then one flat only at the bottom.
// The wave it opens with is whole.

import { el, svg } from 'didactics/dom';
import { frame } from 'didactics/figure';
import { e12 } from 'circuit-kit/parts';
import { glow, ramp } from '../../../../../models/diagram-art/src/paint';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { ohms } from '../circuit/units';
import { atBottom, atTop, makeAmp, RC, RE, SUPPLY, type Moment } from './amp-sim';
import { figure, slider } from './kit';
import { LIT_VOLTS, LOOK, voltWord } from './look';
import { plainly, Quads, reliefPainter } from './relief-gl';
import { ABOVE, EDGE, H, hold, layOut, PAST, project, RELIEF, W, type P3, type View } from './relief-scene';

/** Seconds on the screen to one wave, and what that makes of a 1 kHz tone. */
const WAVE = 1.6;
/** One step of the model, seconds on the screen, and how fast the records run back, plan units a second. */
const STEP = 1 / 60;
const RUN = 0.86;
/** How far a hand can move the base from rest, volts. */
const REACH = 1.2;
/** The wave runs this long after the last touch, seconds, then rests. */
const LINGER = 24;
const KEEP = Math.ceil(PAST.long / RUN / STEP) + 4;

const v2 = (v: number) => `${Math.max(0, v).toFixed(2)} V`;
const mA = (a: number) => `${(a * 1000).toFixed(2)} mA`;

export const ampReliefFigure = figure(['ends'], (ctx, t) => {
  const amp = makeAmp();
  let size = 0.2;
  let [r2, r2Now] = [10_000, 10_000];
  /** The input's displacement by hand, while held, and what is left of it after. */
  let hand: number | null = null;
  let left = 0;
  let waving = true;
  let turning = 0;
  let input = 0;
  let now: Moment = amp.rest();
  /** Newest first is `log[head]`, one entry a step. */
  const log: { x: number; m: Moment }[] = [];
  let since = 1e9;
  let clock = 0;
  const gone = { main: 0.2, side: 0 };
  const view: View = { ...RELIEF };
  let above = false;
  const got = { top: false, bottom: false };

  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const painter = reliefPainter({ volts: LIT_VOLTS, ground: ['#0b3a2b', '#125340'], edge: EDGE });
  const quads = new Quads();
  let part = 0;
  const past = (k: number) => {
    const at = (k / PAST.n) * (PAST.long / RUN / STEP);
    const i = Math.min(log.length - 2, Math.floor(at));
    const f = Math.min(1, at - i);
    const [a, b] = [log[i].m, log[i + 1].m];
    return { c: a.c + (b.c - a.c) * f, e: a.e + (b.e - a.e) * f, flat: atTop(a) || atBottom(a) };
  };

  const art: Stage = stage(W, H, (c) => {
    c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#071d18'], [0.6, '#0a2a21'], [1, '#05130f']]);
    c.fillRect(0, 0, W, H);
    glow(c, 210, 210, 250, '#1c6a50', 0.34, 0.8);
    layOut(quads, { view, now, past, gone, rush: now.main * 800 });
    const k = c.getTransform().a;
    if (painter) c.drawImage(painter.draw(Math.round(W * k), Math.round(H * k), quads, clock), 0, 0, W, H);
    else plainly(c, W, H, quads);
  }, 0.35);
  const f = frame({ drawing: art.node, lines: 4 });
  art.svg.setAttribute('aria-label', 'The amplifier laid out on a board as its schematic, with every wire raised to the height of its voltage. The 9 volt supply runs along the back, ground along the front. Up and down arrows lift and lower the base; left and right arrows turn the board.');
  art.svg.setAttribute('tabindex', '0');

  // ---- Words that ride on the wires ----
  const say = (as: 'name' | 'note', anchor: 'start' | 'middle' | 'end' = 'middle') => {
    const node = LOOK.cream(0, 0, '', { as, anchor, edge: 'rgba(4,20,15,0.85)' });
    const second = svg('tspan', { dy: 14 });
    const first = svg('tspan');
    node.append(first, second);
    art.svg.append(node);
    return (p: P3, dx: number, dy: number, text: string, color?: string, value = '') => {
      const [x, y] = project(view, p);
      node.setAttribute('x', (x + dx).toFixed(1));
      node.setAttribute('y', (y + dy).toFixed(1));
      second.setAttribute('x', (x + dx).toFixed(1));
      if (first.textContent !== text) first.textContent = text;
      if (second.textContent !== value) second.textContent = value;
      if (color) node.setAttribute('fill', color);
    };
  };
  const tags = {
    supply: say('name', 'start'), ground: say('name', 'start'), collector: say('name', 'end'), base: say('name', 'start'), emitter: say('name', 'start'),
    r1: say('note', 'end'), r2: say('note', 'end'), rc: say('note', 'start'), re: say('note', 'end'),
  };
  const grip = svg('g', { style: 'cursor: ns-resize' },
    svg('circle', { r: 22, fill: 'transparent' }),
    svg('path', { d: 'M-5,-15 L0,-21 L5,-15 M-5,15 L0,21 L5,15', fill: 'none', stroke: '#04140f', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.7 }),
    svg('path', { d: 'M-5,-15 L0,-21 L5,-15 M-5,15 L0,21 L5,15', fill: 'none', stroke: '#f4f3e2', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    svg('circle', { r: 9.5, fill: '#f4f3e2', stroke: '#04140f', 'stroke-width': 1.6 }),
    svg('circle', { r: 4.6, fill: '#c2657c', stroke: '#04140f', 'stroke-width': 1 }));
  art.svg.append(grip);

  const label = () => {
    const word = (v: number) => voltWord(v, SUPPLY);
    tags.supply([2.6, SUPPLY, 0], 0, -11, '9 V supply', word(9));
    tags.ground([2.5, 0, 3], 0, 18, '0 V, ground', word(0));
    // When the collector comes down near the base, its name stays above the hand.
    const over = project(view, hold(now))[1] - 44 - project(view, [1.5, now.c, 1.38])[1];
    tags.collector([1.5, now.c, 1.38], -10, Math.min(6, over) * view.lay - 20 * (1 - view.lay), 'collector', word(now.c), v2(now.c));
    tags.base([0.78, now.b, 1.5], -24, 34, 'base', word(now.b), v2(now.b));
    tags.emitter([1.9, now.e, 1.95], 16, 26, `emitter ${v2(now.e)}`, word(now.e));
    tags.r1([0, (SUPPLY + now.b) / 2, 0.8], -14, 0, 'R1');
    tags.r2([0, now.b / 2, 2.25], -16, 6, 'R2');
    tags.rc([1.9, (SUPPLY + now.c) / 2, 0.5], 14, 0, 'Rc');
    tags.re([1.9, now.e / 2, 2.5], -18, 6, 'Re');
    const [gx, gy] = project(view, hold(now));
    grip.setAttribute('transform', `translate(${gx.toFixed(1)} ${gy.toFixed(1)})`);
    grip.setAttribute('opacity', view.lay.toFixed(2));
  };

  // ---- What it says ----
  const tell = () => {
    const wave = log.slice(0, Math.round(WAVE / STEP) + 1).map((l) => l.m);
    const [top, bottom] = [wave.some(atTop), wave.some(atBottom)];
    // A wave has to do it: a base held down by hand flattens the record too.
    if (since >= WAVE && waving && hand === null) {
      if (top && !bottom) got.top = true;
      if (bottom && !top) got.bottom = true;
      if (got.top && got.bottom) t.done();
    }
    if (hand !== null) {
      const x = input;
      f.readout.textContent = atTop(now)
        ? 'Too low: the transistor is shut and no current flows. Rc has no slope, so the collector lies level with the supply, however much lower you take the base.'
        : atBottom(now)
          ? 'The collector has come down to the emitter, with no fall left between them. Lifting the base further cannot bring it any lower.'
          : `The base moved ${v2(Math.abs(x))} ${x < 0 ? 'down' : 'up'} and the emitter ${v2(Math.abs(now.e - amp.rest().e))}, which makes the current ${mA(now.main)}. Rc has 4.7 times the resistance of Re, so the collector ${x < 0 ? 'rose' : 'fell'} ${v2(Math.abs(now.c - amp.rest().c))}.`;
      return;
    }
    const half = (of: 'c' | 'e') => (Math.max(...wave.map((m) => m[of])) - Math.min(...wave.map((m) => m[of]))) / 2;
    const next = got.top && got.bottom ? '' : got.top && !bottom ? ' Now flatten only the bottoms.' : got.bottom && !top ? ' Now flatten only the tops.' : '';
    f.readout.textContent = top && bottom
      ? 'Both ends are flat: the input is too large. The collector stops at the supply when the transistor shuts, and at the emitter when it is fully open.'
      : top ? `The tops are flat. A low base shuts the transistor, and with no current Rc has no slope: the collector lies level with the supply.${next}`
      : bottom ? `The bottoms are flat. A high base brings the collector down to the emitter, and with no fall left between them it can go no lower.${next}`
      : half('e') < 0.01 ? `At rest, ${mA(now.main)} runs down Rc, falls through the transistor and runs down Re to ground. Lift the base, or run a wave through it.`
      : `The base moves ${v2(size)} each way, and the emitter with it. The same current crosses Rc, ${RC / RE} times as large as Re, so the collector moves ${v2(half('c'))}, the other way.`;
  };

  // ---- Time ----
  const signal = (at: number) => (waving ? size * Math.sin((2 * Math.PI * at) / WAVE) : 0);
  let turnsAt = 0;
  const tick = () => {
    turnsAt += STEP;
    since += STEP;
    left *= Math.exp(-STEP / 0.09);
    if (Math.abs(left) < 1e-4) left = 0;
    if (r2Now !== r2) { r2Now += (r2 - r2Now) * (1 - Math.exp(-STEP / 0.12)); if (Math.abs(r2Now - r2) < 4) r2Now = r2; amp.bias(r2Now); }
    // The base follows the hand within a few hundredths of a second, so the record shows no steps between one touch event and the next.
    input = hand !== null ? input + (hand - input) * (1 - Math.exp(-STEP / 0.045)) : signal(turnsAt) + left;
    now = amp.at(input);
    log.unshift({ x: input, m: now });
    if (log.length > KEEP) log.pop();
    // Twice the current, twice the speed, as everywhere in the course: 1.5 plan units a second at a milliamp.
    gone.main += now.main * 1500 * STEP;
    gone.side += now.side * 1500 * STEP;
  };
  /** Fill the records as if this wave had been running all along. */
  const settle = () => {
    r2Now = r2;
    amp.bias(r2);
    left = 0;
    log.length = 0;
    const from = WAVE * 0.3;
    turnsAt = from - KEEP * STEP;
    for (let k = 0; k < KEEP; k++) tick();
    since = 1e9;
  };
  const show = () => { art.paint(); label(); };

  let on = false;
  let running = false;
  let idle = 0;
  let tilt = 1;
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  /** Is there anything still to move? A hand's push runs on until it has left the records. */
  const busy = () => on || hand !== null || left !== 0 || tilt < 1 || (!waving && since < KEEP * STEP);
  const from: View = { ...ABOVE };
  const loop = () => {
    if (running) return;
    running = true;
    let last = performance.now();
    let told = 0;
    const step = (time: number) => {
      if (ctx.closed.aborted || !visible() || !busy()) { running = false; tell(); return; }
      const dt = Math.max(0, Math.min(0.05, (time - last) / 1000));
      last = time;
      idle += dt;
      clock += dt;
      if (tilt < 1) {
        tilt = Math.min(1, tilt + dt / 1.5);
        const k = tilt * tilt * (3 - 2 * tilt);
        const to = above ? ABOVE : RELIEF;
        for (const key of ['turn', 'pitch', 'lay'] as const) view[key] = from[key] + (to[key] - from[key]) * k;
      }
      if (on || hand !== null || left || !waving) {
        part += dt;
        while (part >= STEP) { part -= STEP; tick(); }
      }
      if (on && hand === null && idle > LINGER) { on = false; press(); }
      show();
      if (time - told > 180) { told = time; tell(); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const lean = (to: boolean) => {
    above = to;
    Object.assign(from, view);
    tilt = 0;
    look.textContent = above ? 'In relief' : 'From above';
    if (calm) { Object.assign(view, above ? ABOVE : RELIEF); tilt = 1; show(); } else loop();
  };

  // ---- Controls ----
  const go = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  const look = el('button.btn.btn-ghost', { type: 'button' }, 'From above') as HTMLButtonElement;
  const press = () => { go.textContent = on ? 'Pause' : 'Run the wave'; };
  go.addEventListener('click', () => { on = !on; if (!waving) turnsAt = 0; waving = true; idle = 0; press(); if (on) loop(); });
  look.addEventListener('click', () => lean(!above));
  const changed = () => {
    idle = 0;
    since = 0;
    if (!on && hand === null) { waving = true; settle(); show(); }
    tell();
  };
  f.controls.append(el('div.fig-row', {}, go, look),
    slider('Input', 0, 1, 0.05, size, (v) => `±${v.toFixed(2)} V`, (v) => { size = v; changed(); }, 'voltage').node,
    slider('R2', { steps: e12(4700, 15_000), value: r2, show: (r) => `${ohms(r)}, base at ${makeAmp(r).rest().b.toFixed(1)} V`, onInput: (r) => { r2 = r; changed(); }, color: 'resistance' }).node);

  // ---- The hand: on the base it lifts, anywhere else it turns the board ----
  const spot = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = art.svg.getBoundingClientRect();
    return [((e.clientX - b.left) / (b.width || 1)) * W, ((e.clientY - b.top) / (b.height || 1)) * H];
  };
  const onBase = ([x, y]: [number, number]) => {
    if (view.lay < 0.5) return false;
    const [gx, gy] = project(view, hold(now));
    return Math.hypot(x - gx, y - gy) < 34;
  };
  const perVolt = () => { const p = hold(now); return project(view, [p[0], 0, p[2]])[1] - project(view, [p[0], 1, p[2]])[1]; };
  let grab: { y: number; x: number; from: number } | null = null;
  let way: 'lift' | 'turn' | null = null;
  const take = () => { if (hand === null) { hand = input; since = 0; } idle = 0; };
  const move = (x: number) => { hand = Math.max(-REACH, Math.min(REACH, x)); if (calm) { for (let k = 0; k < 12; k++) tick(); show(); tell(); } else loop(); };
  const drop = () => {
    if (hand === null) return;
    waving = on;
    left = input - signal(turnsAt);
    hand = null;
    since = 0;
    if (calm) { for (let k = 0; k < KEEP; k++) tick(); show(); tell(); } else loop();
  };
  art.node.style.touchAction = 'pan-y';
  art.svg.style.cursor = 'grab';
  art.svg.addEventListener('touchstart', (e) => { const p = e.touches[0]; if (p && onBase(spot(p))) e.preventDefault(); }, { passive: false });
  art.svg.addEventListener('pointerdown', (e) => {
    const p = spot(e);
    way = onBase(p) ? 'lift' : 'turn';
    try { art.svg.setPointerCapture?.(e.pointerId); } catch { /* a pointer already gone */ }
    if (way === 'lift') take();
    grab = { x: p[0], y: p[1], from: hand ?? 0 };
    turning = view.turn;
  });
  art.svg.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const p = spot(e);
    if (way === 'lift') move(grab.from + (grab.y - p[1]) / perVolt());
    else if (!above && tilt >= 1) {
      view.turn = Math.max(-50, Math.min(50, turning - (p[0] - grab.x) * 0.35));
      idle = 0;
      show();
    }
  });
  for (const end of ['pointerup', 'pointercancel']) art.svg.addEventListener(end, () => { if (way === 'lift') drop(); grab = way = null; });
  art.svg.addEventListener('keydown', (e) => {
    const lift = ({ ArrowUp: 0.05, ArrowDown: -0.05 } as Record<string, number>)[e.key];
    const spin = ({ ArrowLeft: 5, ArrowRight: -5 } as Record<string, number>)[e.key];
    if (e.key === 'Escape' || e.key === 'Enter') { drop(); return; }
    if (lift === undefined && spin === undefined) return;
    e.preventDefault();
    if (lift) { take(); move(hand! + lift); } else if (!above) { view.turn = Math.max(-50, Math.min(50, view.turn + spin)); show(); }
  });
  art.svg.addEventListener('blur', drop);

  // It opens as the schematic the reader knows, and rises.
  let seen = false;
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    if (!seen) {
      seen = true;
      if (!calm) { Object.assign(view, ABOVE); on = true; lean(false); press(); }
      return;
    }
    if (busy()) loop();
  }, { threshold: 0.4 });
  io.observe(art.node);
  ctx.closed.addEventListener('abort', () => { io.disconnect(); painter?.close(); }, { once: true });

  settle();
  press();
  show();
  tell();
  return f.node;
});
