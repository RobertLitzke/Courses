// Lesson 10's showpiece: a pan of mushroom slices to cook by hand. The reader
// should be able to work out what each slice needs before it turns golden: its
// own patch of bare hot metal, and time for that patch to boil its juice away.
// Every handful costs the pan heat and brings more water, so twenty golden
// slices is a matter of when to add, how far to spread, and when to turn.
//
// Where `crowded-pan` charts one load from start to end, here every slice has
// its own water, temperature and browning on each face (pan-heat.ts), lies
// where it was pushed (pan-pieces.ts), and is drawn from that (pan-gl.ts).
// Drag to push, tap to turn one over. `By heat` shows the same pan by its
// temperatures: a cold print under every wet slice.
// Goal 'golden': twenty slices lie golden face up at once, none of them burnt.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { pills } from 'didactics/figure';
import { fade, glow, mix } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { COL, figure, frame, slider } from './kit';
import { gasFlame, gouache, heat, heatGradient, INK, LOOK } from './look';
import { BURNT, CELL, GOLD, makePan, N, type Pan } from './pan-heat';
import { panPainter } from './pan-gl';
import { project, unproject, VIEW } from './pan-mesh';
import { makeHeap, MOST, R, sizeOf, THICK, type Heap, type Piece } from './pan-pieces';
import { say, type Deed } from './mushroom-pan-words';

const { w: W, h: H } = VIEW;
/** Slices in a handful, and golden faces the task asks for. */
export const HANDFUL = 8;
export const WANTED = 20;
/** Seconds of cooking to a second of watching, and how long the pan cooks on with nobody at it. */
const PACE = 10;
const LEFT_ALONE = 45;
const READY = 205;
const { cream, pale } = LOOK;
let count = 0;

/** Golden side up, and not burnt underneath either. */
export const golden = (p: Piece): boolean => p.faces[1 - p.down].brown >= GOLD && p.faces.every((f) => f.brown < BURNT);

/** The first handful, laid loosely by hand. */
function first(heap: Heap): void {
  heap.add(HANDFUL, [0, 0]);
  const places = [[-6.4, 4.6], [-0.6, 6.6], [5.4, 4.8], [-7.6, -1.6], [-1.6, 0.9], [4, -0.6], [-3.4, -5.6], [2.6, -6.4]];
  heap.list.forEach((p, i) => { [p.x, p.y] = places[i]; p.air = 0; });
  for (let i = 0; i < 20; i++) heap.settle(0.1);
}

export const mushroomPanFigure = figure(['golden'], (ctx, t) => {
  let watts = 1200;
  let byHeat = false;
  let shown = 0;
  let pan: Pan = makePan(READY);
  let heap = makeHeap();
  first(heap);
  let started = false;
  let clock = 0;
  let deed: Deed | null = null;
  const painter = panPainter();
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- The picture ----
  interface Puff { x: number; y: number; age: number; life: number; drift: number; big: number }
  const puffs: Puff[] = [];
  let owed = 0;
  const art: Stage = stage(W, H, (c: Ctx) => {
    art.still(c, 'stove', stove);
    const strong = (watts - 300) / 2100;
    // From above, a gas ring's flames show as soft tongues licking out from under the pan.
    const n = 38;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.08 + (0.84 * (i + 0.5)) / n);
      const [x, y] = project(Math.cos(a) * 12.4, Math.sin(a) * 12.4, -1.6);
      c.save();
      c.translate(x, y);
      c.rotate(-a + Math.PI / 2);
      c.translate(0, 5);
      gasFlame(c, 15 + 17 * strong + 2 * Math.sin(i * 5.1) + 1.4 * Math.sin(clock * 11 + i * 2.4), 1.6 * Math.sin(clock * 7 + i));
      c.restore();
    }
    glow(c, VIEW.x, H - 26, 210, '#e58a2e', 0.1 + 0.24 * strong, 0.3);
    if (painter) {
      const k = c.getTransform().a;
      c.drawImage(painter.draw(Math.round(W * k), Math.round(H * k), pan, heap.list, { time: clock, heat: shown, glow: 0.35 + strong }), 0, 0, W, H);
    } else plainly(c, pan, heap.list, byHeat);
    const veil = Math.min(1, pan.steam / 50) * (1 - 0.8 * shown);
    if (veil > 0.1) glow(c, VIEW.x, 150, 215, '#eef0e2', 0.34 * veil, 0.72);
    for (const p of puffs) glow(c, p.x, p.y, p.big * (0.5 + p.age / p.life), '#f4f3e6', 0.3 * Math.sin((Math.PI * p.age) / p.life) * (1 - 0.8 * shown), 1.2);
  }, 0.3);
  const f = frame({ drawing: art.node, lines: 4 });
  const id = `pan-key-${++count}`;
  const [over, key] = [svg('g'), svg('g')];
  art.svg.append(svg('defs', {}, heatGradient(id, [14, 0], [104, 0], (k) => k)), key, over);
  art.svg.setAttribute('tabindex', '0');
  art.svg.setAttribute('aria-label', 'An iron pan of mushroom slices seen from above. Drag to push the slices about, and tap one to turn it over. With the keyboard, A adds a handful, T turns them all and S spreads them out.');

  const steamUp = (dt: number) => {
    for (const p of puffs) { p.age += dt; p.y -= dt * (34 + p.big * 0.7); p.x += dt * p.drift; }
    for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i].age >= puffs[i].life) puffs.splice(i, 1);
    owed += dt * Math.min(24, pan.steam * 0.65);
    for (; owed > 1; owed--) {
      // Steam rises where the boiling is: the busiest of a few squares picked at random.
      let best = 0;
      let at = -1;
      for (let i = 0; i < 6; i++) {
        const j = Math.floor(Math.random() * N * N);
        if (pan.boil[j] > best) [best, at] = [pan.boil[j], j];
      }
      if (at < 0 || puffs.length > 46) continue;
      const [x, y] = project(((at % N) + 0.5 - N / 2) * CELL, (Math.floor(at / N) + 0.5 - N / 2) * CELL, 1);
      puffs.push({ x, y, age: 0, life: 1.1 + Math.random() * 0.9, drift: (Math.random() - 0.4) * 16, big: 13 + Math.random() * 20 });
    }
  };

  // ---- The words ----
  const write = () => {
    const mean = pan.mean();
    const good = heap.list.filter(golden).length;
    const s = pan.seconds;
    redraw(over,
      cream(13, 32, `${Math.round(mean)} °C`, { as: 'figure', color: heat(Math.max(0.36, Math.min(0.76, (mean - 20) / 230))) }),
      pale(14, 49, `pan, ${Math.round(mean * 1.8 + 32)} °F`),
      cream(W - 13, 28, `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`, { as: 'title', anchor: 'end' }),
      pale(W - 13, 45, `${heap.list.length} slices`, { anchor: 'end' }),
      cream(13, H - 28, String(good), { as: 'figure', color: good ? '#f0c08e' : INK.cream }),
      pale(14, H - 12, 'golden side up'),
    );
    f.readout.textContent = say({ pan, list: heap.list, started, deed, good, wanted: WANTED, resting: started && !running });
    if (good >= WANTED) t.done();
    more.disabled = heap.list.length + HANDFUL > MOST;
  };
  const legend = () => redraw(key, ...(byHeat ? [
    svg('rect', { x: 14, y: 60, width: 90, height: 7, rx: 3.5, fill: `url(#${id})` }),
    pale(14, 81, '20'), pale(14 + 90 * 0.348, 81, '100', { anchor: 'middle' }), pale(104, 81, '250 °C', { anchor: 'middle' }),
  ] : []));

  // ---- Time ----
  let running = false;
  let touched = -1e9;
  let holding = false;
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const wake = () => {
    touched = performance.now();
    if (running) return;
    running = true;
    let last = performance.now();
    let told = 0;
    const step = (now: number) => {
      const alone = (now - touched) / 1000;
      if (ctx.closed.aborted || !visible()) { running = false; return; }
      const dt = Math.max(0.001, Math.min(1 / 24, (now - last) / 1000));
      last = now;
      const moving = heap.settle(calm ? 1 : dt);
      const fading = Math.abs((byHeat ? 1 : 0) - shown) > 0.01;
      shown += ((byHeat ? 1 : 0) - shown) * (calm ? 1 : Math.min(1, dt * 7));
      const cooking = started && alone < LEFT_ALONE;
      if (cooking) {
        pan.run(dt * PACE, watts, heap.list);
        if (!calm) { clock += dt; steamUp(dt); }
      }
      art.paint();
      if (now - told > 140) { told = now; write(); }
      if (!cooking && !moving && !holding && !fading) { running = false; write(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const act = (d: Deed['kind'], p?: Piece) => {
    started = true;
    deed = { kind: d, at: pan.seconds, was: pan.mean(), face: p ? { ...p.faces[p.down] } : undefined };
    wake();
    write();
  };

  // ---- The hand ----
  const spot = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = art.svg.getBoundingClientRect();
    return [((e.clientX - b.left) / (b.width || 1)) * W, ((e.clientY - b.top) / (b.height || 1)) * H];
  };
  const inPan = (x: number, y: number) => Math.hypot(...unproject(x, y, 2)) < 14.4;
  /** The slice under a place on the drawing, the highest first. */
  const under = (sx: number, sy: number): Piece | null => {
    let best: Piece | null = null;
    for (const p of heap.list) {
      if (p.air > 0) continue;
      const [x, y] = unproject(sx, sy, p.z + THICK);
      if (Math.hypot(p.x - x, p.y - y) < R * sizeOf(p) && (!best || p.rank > best.rank)) best = p;
    }
    return best;
  };
  let hand: { from: [number, number]; last: [number, number]; held: Piece | null; moved: boolean } | null = null;
  art.svg.style.cursor = 'grab';
  // A finger on or right beside a slice moves it; up or down from bare metal scrolls the page.
  const nearSlice = (s: [number, number]) => { const [x, y] = unproject(...s, THICK); return heap.list.some((p) => Math.hypot(p.x - x, p.y - y) < R + 0.8); };
  art.svg.style.touchAction = 'pan-y';
  art.svg.addEventListener('touchstart', (e) => { const p = e.touches[0]; if (p && nearSlice(spot(p))) e.preventDefault(); }, { passive: false });
  art.svg.addEventListener('pointerdown', (e) => {
    const s = spot(e);
    if (!inPan(...s)) return;
    try { art.svg.setPointerCapture?.(e.pointerId); } catch { /* a pointer already gone */ }
    hand = { from: s, last: unproject(...s, THICK), held: under(...s), moved: false };
    holding = true;
    wake();
  });
  art.svg.addEventListener('pointermove', (e) => {
    if (!hand) return;
    const s = spot(e);
    if (!hand.moved && Math.hypot(s[0] - hand.from[0], s[1] - hand.from[1]) < 6) return;
    if (!hand.moved) {
      // A stroke over bare metal is not a move, and does not start the clock.
      if (!hand.held && !nearSlice(s)) { hand.last = unproject(...s, THICK); return; }
      hand.moved = true;
      act('push');
    }
    const to = unproject(...s, THICK);
    const [dx, dy] = [to[0] - hand.last[0], to[1] - hand.last[1]];
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.8));
    for (let i = 1; i <= steps; i++) {
      heap.push(hand.last[0] + (dx * i) / steps, hand.last[1] + (dy * i) / steps, dx / steps, dy / steps, hand.held);
      heap.settle(0.004);
    }
    hand.last = to;
    wake();
  });
  for (const end of ['pointerup', 'pointercancel']) art.svg.addEventListener(end, () => {
    if (hand && !hand.moved && hand.held && end === 'pointerup') { const p = hand.held; act('turn', p); heap.turn(p); }
    hand = null;
    holding = false;
  });
  /** Spread the slices evenly over the floor, for a reader without a pointer. */
  const spread = () => {
    const n = heap.list.length;
    [...heap.list].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).forEach((p, i) => {
      const [r, a] = [9.6 * Math.sqrt((i + 0.4) / n), i * 2.39996];
      [p.x, p.y, p.live] = [r * Math.cos(a), r * Math.sin(a), 0.3];
    });
    act('push');
  };
  const add = () => { if (heap.list.length + HANDFUL > MOST) return; heap.add(HANDFUL); act('add'); };
  const turnAll = () => {
    const wet = [...heap.list].sort((a, b) => a.faces[a.down].brown - b.faces[b.down].brown)[Math.floor(heap.list.length / 2)];
    heap.turnAll();
    act('turnAll', wet);
  };
  art.svg.addEventListener('keydown', (e) => {
    const go = ({ a: add, t: turnAll, s: spread } as Record<string, () => void>)[e.key.toLowerCase()];
    if (go && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(); }
  });

  // ---- The controls ----
  const button = (words: string, go: () => void, ghost = false) => {
    const b = el(ghost ? 'button.btn.btn-ghost' : 'button.btn', { type: 'button' }, words) as HTMLButtonElement;
    b.style.cssText = 'flex:1 1 auto;padding-inline:6px;font-size:min(0.86rem, 3.5vw);white-space:nowrap';
    b.addEventListener('click', go);
    return b;
  };
  const more = button('Add a handful', add);
  const again = button('Start over', () => {
    pan = makePan(READY);
    heap = makeHeap();
    first(heap);
    puffs.length = 0;
    [started, deed] = [false, null];
    write();
    wake();
  }, true);
  const burner = slider('Burner', { min: 300, max: 2400, step: 50, value: watts, show: (v) => `${v < 700 ? 'low' : v < 1100 ? 'medium' : v < 1700 ? 'medium-high' : 'high'}, ${(v / 1000).toFixed(1)} kW`, onInput: (v) => { watts = v; write(); wake(); }, color: 'hot' });
  const view = pills('See it', { options: ['By eye', 'By heat'], value: 0, color: COL.warm, onInput: (i: number) => { byHeat = i === 1; legend(); wake(); } });
  f.controls.append(el('div.fig-row', { style: 'flex-wrap:nowrap;gap:7px' }, more, button('Turn all over', turnAll), again), burner.node, view.node);

  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { art.paint(); if (started && performance.now() - touched < LEFT_ALONE * 1000) wake(); } });
  io.observe(art.node);
  ctx.closed.addEventListener('abort', () => { io.disconnect(); painter?.close(); }, { once: true });
  write();
  return f.node;
});

/** The stove top round the pan: dark enamel, the burner's well and the bars of its grate. */
function stove(c: Ctx): void {
  c.fillStyle = LOOK.dusk[0];
  c.fillRect(0, 0, W, H);
  glow(c, 90, 40, 330, LOOK.dusk[1], 0.9, 0.8);
  const [x, y] = project(0, 0, -4);
  c.fillStyle = '#14170b';
  c.beginPath(); c.ellipse(x + 4, y + 2, 194, 166, 0, 0, 7); c.fill();
  c.strokeStyle = fade('#6b7346', 0.5);
  c.lineWidth = 1.4;
  c.beginPath(); c.ellipse(x + 4, y + 2, 194, 166, 0, 0, 7); c.stroke();
  c.lineCap = 'round';
  for (const [a, b] of [[-1.05, 16.5], [1.05, 16.5], [2.09, 17], [4.19, 17], [Math.PI, 16.6]] as const) {
    const [p, q] = [project(Math.cos(a) * 9, Math.sin(a) * 9, -1.6), project(Math.cos(a) * b, Math.sin(a) * b, -1.6)];
    for (const [wide, color, up] of [[11, '#0d0f07', 3], [8, '#2b2e20', 0], [2, '#5d6248', -2.4]] as const) {
      c.strokeStyle = color; c.lineWidth = wide;
      c.beginPath(); c.moveTo(p[0], p[1] + up); c.lineTo(q[0], q[1] + up); c.stroke();
    }
  }
}

/** Where there is no WebGL: the same pan and slices as flat gouache. */
function plainly(c: Ctx, pan: Pan, list: readonly Piece[], byHeat: boolean): void {
  const [x, y] = project(0, 0, 0);
  const disc = (r: number, color: string) => { const p = new Path2D(); p.ellipse(x, y - 10, r, r * 0.86, 0, 0, 7); gouache(c, p, color, 4); };
  disc(182, '#4b4238');
  disc(145, byHeat ? heat((pan.mean() - 20) / 230) : '#3a332b');
  for (const p of [...list].sort((a, b) => a.rank - b.rank)) {
    const [px, py] = project(p.x, p.y, p.z);
    const b = p.faces[1 - p.down].brown;
    const path = new Path2D();
    path.ellipse(px, py, 26 * sizeOf(p), 20 * sizeOf(p), p.spin, 0, 7);
    gouache(c, path, byHeat ? heat((p.core - 20) / 230) : b > 4 ? '#4a2412' : b > 0.6 ? '#c98a3a' : hexOf(p.juice), 3);
  }
}
const hexOf = (juice: number) => `#${mix('#b3a993', '#f1e8d4', juice / 3.75).match(/\d+/g)!.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
