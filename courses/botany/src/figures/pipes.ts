// Lesson 6's showpiece: a redwood in its fog, and the wood at any height of it.
//
// What the reader should be able to work out: a stretched column breaks where
// air gets in, and the break stays in one pipe, because the pull itself shuts
// the pits round it. Only when the pull passes what the pits can hold does air
// go from pipe to pipe, and then the pipes that are left have to pull harder.
//
// So the pipes are there to be touched: a tap lets air into one. A marker
// climbs the tree for the height, one slider dries the air, and one goes from
// rings to single pits. How the air spreads is worked out in pipes-sim.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { ramp } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { leader, span, words } from '../../../../models/diagram-art/src/type';
import { figure, frame, slider } from './kit';
import { DROP } from './look';
import { gapFor, NX, pullAt, PUMP, TOP, wood, type Wood } from './pipes-sim';
import { heightAt, paintTree, PANEL, pullColor, TREE_X, yAt } from './pipes-tree';
import { block, onFront, pipeAt, pitBy } from './pipes-wood';

const [W, H] = [400, 372];
/** The wood fills the picture right of the tree. */
const LENS = { x: PANEL, y: 0, w: W - PANEL, h: H } as const;
const TALL = LENS.h / LENS.w;
const [CLOSE, WIDEST] = [190, 2600];
const SEEDS = 9;

const pulls = (v: number) => `${v.toFixed(1)} MPa`;
const dryness = (d: number) => (d < 0.08 ? 'fog' : d < 0.38 ? 'mild' : d < 0.62 ? 'dry afternoon' : d < 0.82 ? 'drought' : 'extreme drought');
const HAIR = 70;
const hairs = (um: number) => `${Number((um / 1000).toPrecision(2))} mm, ${Math.round(um / HAIR)} hairs`;

export const pipesFigure = figure(['spread'], (ctx, t) => {
  let height = 100;
  let dry = 0.3;
  let across = 240;
  let rise = 0;
  let now: Wood = wood(SEEDS);
  let last: 'start' | 'tap' | 'dry' | 'height' = 'start';
  /** Pipes the reader opened, to open again in the wood of another height. */
  let opened: number[] = [];
  /** The air is on its way through the wood. */
  let running = false;
  /** The pull when air last crossed a wall. */
  let crossed = 0;
  const cross = (most: number) => {
    const p = pull();
    const got = now.spread(p, most).length;
    if (got) crossed = p;
    return got;
  };
  const view = block();
  /** So few pipes are left that no water passes. */
  const dead = () => now.left() < 0.1;
  const pull = () => pullAt(height, dry, now.left());

  const art = stage(W, H, (c: Ctx) => {
    c.fillStyle = '#10261d';
    c.fillRect(0, 0, W, H);
    view.paint(c, LENS.x, LENS.y, LENS.w, LENS.h, { across, pull: pull(), rise });
    // The tree stands in front of the block, and throws a shade on it.
    c.fillStyle = ramp(c, PANEL, 0, PANEL + 20, 0, [[0, 'rgba(8,16,12,0.7)'], [1, 'rgba(8,16,12,0)']]);
    c.fillRect(PANEL, 0, 20, H);
    c.fillStyle = ramp(c, 0, 0, 0, 74, [[0, 'rgba(8,18,14,0.72)'], [0.6, 'rgba(8,18,14,0.42)'], [1, 'rgba(8,18,14,0)']]);
    c.fillRect(PANEL, 0, W - PANEL, 74);
    paintTree(c, art, { dry, h: H, upTo: dead() ? height : TOP });
    c.fillStyle = 'rgba(243,246,220,0.5)';
    c.fillRect(PANEL - 0.8, 0, 1.2, H);
  }, 0.3);
  art.svg.setAttribute('aria-label', 'A redwood 116 meters tall in fog, with the water in its trunk drawn as a bright line, and beside it a block of its wood cut open to show the pipes full of water.');
  const f = frame({ drawing: art.node, lines: 5 });
  const names = svg('g', { 'pointer-events': 'none' });

  // ---- The words ----
  const say = (): string => {
    const p = pull();
    const lost = now.empty - now.opened;
    const share = Math.round((1 - now.left()) * 100);
    const where = `At ${Math.round(height)} m the water is ${pulls(p)} below zero`;
    if (!now.empty) {
      if (p > 2.2) return `${where}, and still no column breaks by itself. Clean water holds together against far more than this. A break needs a bubble to start from. Tap a pipe to let one in.`;
      if (height < 8.5) return `${where}. A pump could still lift water this high. Drag the marker up the tree.`;
      if (height < 11) return `${where}. A pump at the top of a pipe this tall would be close to its limit, one atmosphere. Drag the marker up the tree.`;
      return `${where}, ${Math.round(p / PUMP)} times the pull of a perfect pump. Every pipe holds one unbroken column. Tap a pipe to let air in.`;
    }
    if (dead()) return `Almost every pipe here is empty. With fewer pipes to carry the water, each was pulled harder, and one break led to the next. No water gets past this point, and everything above it dries out. Start again with fresh wood.`;
    if (share >= 25) return `The pipes that are left must carry all the water, so each is pulled harder, now ${pulls(p)}, and more of them fail. ${share}% of this wood is empty.`;
    if (lost > 0 && p < crossed - 0.05) return `${where}, and the air goes no farther. The ${now.empty} empty pipes stay empty all the same: easing the pull does not bring their water back.`;
    if (lost > 0) return `Air is pulled past the weakest pits at ${pulls(p)} and has reached ${lost} more ${lost === 1 ? 'pipe' : 'pipes'}. ${running ? '' : `The other pits still hold: at this pull, water still keeps air out of a gap ${Math.round(HAIR / gapFor(p) / 50) * 50} times thinner than a hair.`}`;
    if (last === 'height' || last === 'dry') return `${where}. The air stays in ${now.opened === 1 ? 'its one pipe' : 'the pipes you opened'}: at this pull the shut pits hold, and the neighbors still carry water. ${height < 60 ? 'Higher in the tree the pull is stronger.' : 'Dry the air more.'}`;
    return `The column snapped and the pipe filled with air. The pull on the neighbors dragged the disc in each pit against its opening, and the air can go no farther. The neighbors still carry water.`;
  };
  const bars = [50, 100, 200, 500, 1000];
  const write = () => {
    const p = pull();
    const unit = LENS.w / across;
    const bar = bars.find((b) => b * unit > 34) ?? 1000;
    const y = yAt(height);
    const parts: (SVGElement | null)[] = [
      ...[0, 50, 100].map((m) => words(6, yAt(m) + 4, m ? `${m} m` : '0', { as: 'note' })),
      svg('path', { d: `M6,${yAt(10).toFixed(1)} H${PANEL - 6}`, stroke: '#ffd98a', 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }),
      words(6, yAt(10) - 5, 'pump', { as: 'note', color: '#ffd98a' }),
      ...(dead() ? [words(PANEL + 14, 21, 'no water', { as: 'title' })] : [words(PANEL + 13, 34, `−${p.toFixed(1)}`, { as: 'figure', color: '#f3fbff' }), words(PANEL + 87, 21, 'MPa in the water', { as: 'note' })]),
      words(PANEL + (dead() ? 14 : 87), 36, `${Math.round(height)} m up`, { as: 'note' }),
      span(W - 14 - bar * unit, H - 14, W - 14, H - 14), words(W - 14, H - 21, `${bar / 1000} mm`, { as: 'note', anchor: 'end' }),
    ];
    if (!now.empty) parts.push(words(PANEL + 14, H - 14, across > 1300 ? 'every blue dot is a pipe' : 'tap a pipe', { color: DROP }));
    if (now.empty > now.opened) parts.push(words(PANEL + 14, H - 14, `${now.empty.toLocaleString('en-US')} pipes empty`, { color: '#ffd98a' }));
    // One pit named: beside the pipe the reader opened, or in the middle.
    const by = opened.length ? opened[opened.length - 1] : NX / 2 - 1;
    if (across < 420 && by < NX - 1 && now.empty === now.opened) {
      const [u, v] = onFront(...pitBy(by, -0.36 * across), across, TALL);
      const [x, y2] = [LENS.x + u * LENS.w, LENS.y + (1 - v) * LENS.h];
      if (x < W - 80 && x > LENS.x + 10) parts.push(leader(x + 20, y2 + 13, x, y2), words(x + 22, y2 + 20, opened.length ? 'pit, shut' : 'pit'));
    }
    redraw(names, ...parts);
    grip.setAttribute('transform', `translate(${TREE_X},${y.toFixed(1)})`);
    grip.setAttribute('aria-valuenow', String(Math.round(height)));
    grip.setAttribute('aria-valuetext', `${Math.round(height)} meters, ${pulls(p)} below zero`);
    again.style.display = now.empty ? '' : 'none';
    ring.setAttribute('fill', pullColor(p));
    f.readout.textContent = say();
  };
  const paint = () => { art.paint(); write(); };

  // ---- Water that rises, and air that spreads ----
  const flow = stir(art.node, ctx, (dt) => { rise += dt * across * (0.16 + 0.2 * dry); if (!running) art.flow(); }, 3);
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const check = () => { if (now.empty > now.opened) t.done(); };
  /** Let the air go where the pull takes it: a few pipes at a time, quicker as more give way. */
  const run = () => {
    if (running) return;
    if (calm || typeof requestAnimationFrame !== 'function') {
      while (cross(400)) { /* until every pit left can hold */ }
      while (view.ease(now, 1)) { /* no motion */ }
      paint();
      check();
      return;
    }
    running = true;
    let then = performance.now();
    let owed = 0;
    let told = 0;
    const step = (at: number) => {
      if (ctx.closed.aborted) { running = false; return; }
      const dt = Math.max(0, Math.min(0.05, (at - then) / 1000));
      then = at;
      owed += dt * (4 + now.empty * 1.1);
      const n = Math.floor(owed);
      const got = n ? cross(n) : 0;
      owed -= n;
      const moving = view.ease(now, dt);
      rise += dt * across * 0.3;
      art.paint();
      if (at - told > 140) { told = at; write(); check(); }
      if (moving || got || !n) { requestAnimationFrame(step); return; }
      running = false;
      paint();
      check();
    };
    requestAnimationFrame(step);
  };
  const renew = (keep: boolean) => {
    now = wood(SEEDS);
    if (!keep) opened = [];
    for (const i of opened) now.open(i);
  };
  const tap = (i: number) => {
    if (i < 0 || !now.open(i)) return;
    opened.push(i);
    last = 'tap';
    flow.wake();
    run();
    write();
  };

  // ---- Fingers: the marker on the tree, a tap or a pinch on the wood ----
  const at = (e: PointerEvent): [number, number] => { const b = art.svg.getBoundingClientRect(); const k = W / (b.width || W); return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
  const field = svg('rect', { x: LENS.x, y: LENS.y, width: LENS.w, height: LENS.h, fill: 'transparent', tabindex: '0', role: 'button', 'aria-label': 'Let air into the pipe in the middle' });
  field.style.cssText = 'touch-action:pan-y;cursor:pointer;outline-offset:-3px';
  const down = new Map<number, [number, number]>();
  let pinch: { apart: number; across: number } | null = null;
  let start: [number, number] = [0, 0];
  const apart = () => { const [a, b] = [...down.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  field.addEventListener('pointerdown', (e) => {
    down.set(e.pointerId, at(e));
    start = at(e);
    if (down.size === 2) pinch = { apart: apart(), across };
  });
  field.addEventListener('pointermove', (e) => {
    if (!down.has(e.pointerId)) return;
    down.set(e.pointerId, at(e));
    if (pinch && down.size === 2) zoom.set(Math.max(CLOSE, Math.min(WIDEST, (pinch.across * pinch.apart) / apart())));
  });
  const lift = (e: PointerEvent) => {
    const was = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (e.type === 'pointerup' && was && !pinch && Math.hypot(was[0] - start[0], was[1] - start[1]) < 9) tap(pipeAt((was[0] - LENS.x) / LENS.w, 1 - (was[1] - LENS.y) / LENS.h, across, TALL));
    if (!down.size) pinch = null;
  };
  for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const) field.addEventListener(end, lift);
  field.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    // The next pipe along the front that still has water.
    for (const d of [0, 2, -2, 4, -4]) if (!now.air[NX / 2 + d]) { tap(NX / 2 + d); return; }
  });

  const ring = svg('circle', { r: 10, stroke: '#fbf6e2', 'stroke-width': 2.6 });
  const grip = svg('g', { tabindex: '0', role: 'slider', 'aria-label': 'Height in the tree', 'aria-orientation': 'vertical', 'aria-valuemin': 1, 'aria-valuemax': 112 },
    svg('rect', { x: -TREE_X, y: -27, width: PANEL, height: 54, fill: 'transparent' }),
    svg('path', { d: `M12,0 H${PANEL - TREE_X}`, stroke: '#fbf6e2', 'stroke-width': 1.6 }), ring,
    svg('path', { d: 'M-3.6,-2 l3.6,-3.6 l3.6,3.6 M-3.6,2 l3.6,3.6 l3.6,-3.6', fill: 'none', stroke: '#12281e', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  grip.style.cssText = 'touch-action:none;cursor:ns-resize;outline-offset:-12px';
  const climb = (m: number) => {
    const next = Math.max(1, Math.min(112, m));
    if (next === height) return;
    height = next;
    last = 'height';
    renew(true);
    while (view.ease(now, 1)) { /* a new height is another piece of wood */ }
    flow.wake();
    paint();
    if (now.empty) run();
  };
  let held: number | null = null;
  grip.addEventListener('pointerdown', (e) => { held = yAt(height) - at(e)[1]; grip.setPointerCapture?.(e.pointerId); });
  grip.addEventListener('pointermove', (e) => { if (held !== null) climb(heightAt(at(e)[1] + held)); });
  for (const end of ['pointerup', 'pointercancel']) grip.addEventListener(end, () => { held = null; });
  grip.addEventListener('keydown', (e) => {
    const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20 }[e.key];
    if (d) { e.preventDefault(); climb(height + d); }
  });
  // Fresh wood, once there is something to clear.
  const again = svg('g', { tabindex: '0', role: 'button', 'aria-label': 'Fresh wood', transform: `translate(${W - 95},10)` },
    svg('rect', { x: -6, y: -10, width: 104, height: 48, fill: 'transparent' }),
    svg('rect', { width: 90, height: 27, rx: 13.5, fill: '#f3f6dc', stroke: '#10261d', 'stroke-width': 1.5 }),
    words(45, 18, 'Fresh wood', { anchor: 'middle', color: '#1c3324', edge: 'none' }));
  again.style.cursor = 'pointer';
  art.svg.append(field, grip, names, again);

  // ---- Controls ----
  const air = slider('Air', 0, 1, 0.01, dry, dryness, (v) => { dry = v; last = 'dry'; flow.wake(); paint(); if (now.empty) run(); }, 'light');
  const zoom = slider('View across', { value: across, min: CLOSE, max: WIDEST, scale: 'log', show: (v) => hairs(v), onInput: (v) => { across = v; paint(); }, color: 'wood' });
  const clear = () => { renew(false); last = 'start'; while (view.ease(now, 1)) { /* at once */ } flow.wake(); paint(); };
  again.addEventListener('click', clear);
  again.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clear(); } });
  f.controls.append(air.node, zoom.node);
  ctx.closed.addEventListener('abort', () => view.close(), { once: true });
  write();
  return f.node;
});
