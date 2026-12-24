// Lesson 9's showpiece: one fungus on the roots of one tree, in a window of soil.
//
// For: work out why a fungus that no one steers ends up as a few strong cords
// along nearly the shortest ways, and why cutting one makes another swell: a
// thread widens with what it carries, and thins without it.
//
// The reader puts down crumbs and cuts the soil; the net answers by the rule in
// ./trade-sim. All the roots here belong to one tree, and the trade is between
// that tree and the fungus: nothing passes from tree to tree.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import type { Shade } from '../../../../models/diagram-art/src/gl';
import { fade, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { figure, toggles } from './kit';
import { INK, LIT_FOOD, LOOK, spores } from './look';
import { distances, H, LIT_BLUE, paintFine, paintNet, paintThings, ROOTS, STONES, TOP, W } from './trade-art';
import { bake, lamp } from './trade-shader';
import { CM, CORD, makeNet, type Net } from './trade-sim';

/** Days to a second of play, and how fast the light moves along a cord. */
const DAYS = 5;
const LIGHT = 90;
/** Where crumbs lie to begin with, and the day it is. */
const FIRST: readonly (readonly [number, number])[] = [[86, 268], [196, 344], [322, 330]];
const START = 9;
/** The fans New soil goes through. */
const SEEDS = [21, 17, 15, 13];

export const tradeFigure = figure(['rerouted'], (ctx, t) => {
  let net!: Net;
  let far = new Map<number, number>();
  let run = 0;
  let on = false;
  let until = 0;
  let ruler = false;
  let cut: { day: number; served: number; before: number; wide: readonly number[] } | null = null;
  /** Why a tap or a cut did nothing, said for a few seconds of growing. */
  let note: string | null = null;
  let noted = 0;
  /** With reduced motion: finish at once the growing that is being worked out in the background. */
  let hurry: (() => void) | null = null;
  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let soils = 0;
  const fresh = () => {
    net = makeNet({ w: W, h: H, top: TOP, roots: ROOTS, stones: STONES, seed: SEEDS[soils++ % SEEDS.length] });
    for (const [x, y] of FIRST) net.put(x, y);
    net.step(START);
    far = distances(net);
    [cut, note, run] = [null, null, 0];
  };
  fresh();

  // ---- The picture ----
  const sheets = new Map<string, HTMLCanvasElement>();
  const sheet = (name: string, w: number, h: number): Ctx => {
    let c = sheets.get(name);
    if (!c) sheets.set(name, (c = document.createElement('canvas')));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    return g;
  };
  let light: Shade | null | undefined;
  let baked = 0;
  /** The reckoning whose fine threads are drawn already. */
  let drawn: Map<number, number> | null = null;
  const ready = (w: number, h: number): Shade | null => {
    if (light === undefined) light = lamp();
    if (light && baked !== w) {
      baked = w;
      const soil = bake();
      if (soil) { light.picture('soil', soil.draw(w, h, { wide: W })); soil.close(); }
      const g = sheet('things', w, h);
      g.scale(w / W, w / W);
      paintThings(g);
      light.picture('things', g.canvas);
    }
    return light;
  };
  const art: Stage = stage(W, H, (c) => {
    const k = c.getTransform().a;
    const [w, h] = [Math.round(W * k), Math.round(H * k)];
    const lit = ready(w, h);
    if (drawn !== far || sheets.get('fine')?.width !== w) {
      drawn = far;
      const fine = sheet('fine', w, h);
      fine.scale(k, k);
      paintFine(fine, net);
    }
    const g = sheet('net', w, h);
    g.drawImage(sheets.get('fine')!, 0, 0);
    g.scale(k, k);
    paintNet(g, net, far, run);
    // The same threads made small, which is what blurs them.
    const small = (name: string, from: HTMLCanvasElement, by: number) => {
      const s = sheet(name, Math.max(1, Math.round(from.width / by)), Math.max(1, Math.round(from.height / by)));
      s.fillStyle = '#000';
      s.fillRect(0, 0, s.canvas.width, s.canvas.height);
      s.imageSmoothingQuality = 'high';
      s.drawImage(from, 0, 0, s.canvas.width, s.canvas.height);
      return s.canvas;
    };
    const near = small('near', small('half', g.canvas, 2), 2);
    const wide = small('far', small('mid', near, 2), 2.5);
    if (lit) {
      lit.picture('net', g.canvas);
      lit.picture('near', near);
      lit.picture('far', wide);
      c.drawImage(lit.draw(w, h, { top: TOP / H }), 0, 0, W, H);
      return;
    }
    // No WebGL here: the same threads on a painted soil, with the blur laid over as glow.
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, '#2a1820'], [1, LOOK.dusk[0]]]);
      s.fillRect(0, 0, W, H);
      s.fillStyle = fade('#c99fa0', 0.22);
      for (const [x, y] of spores([0, TOP, W, H - TOP], () => 0.4, 4, 9)) s.fillRect(x, y, 1.2, 1.2);
      paintThings(s);
    });
    c.drawImage(g.canvas, 0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.5;
    c.drawImage(near, 0, 0, W, H);
    c.drawImage(wide, 0, 0, W, H);
  }, 0.3);
  art.svg.setAttribute('aria-label', 'A window of soil under fallen leaves. A tree’s root comes down from above and ends in three sheathed tips. Fungal threads spread from them through the dark soil.');
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  const marks = svg('g');

  // ---- Words ----
  const served = () => net.crumbs.filter((c) => c.served).length;
  const say = (): string => {
    const n = served();
    const [all, lost] = [net.crumbs.length, net.crumbs.filter((c) => c.found !== null && !c.served).length];
    const cords = net.cords();
    if (note) return note;
    const days = cut ? Math.floor(net.day - cut.day) : 0;
    if (cut && (days <= 30 || lost)) {
      if (lost && days > 3) return `The cut has left ${lost === 1 ? 'a crumb' : `${lost} crumbs`} with no way to the root, so the cord there thins. The slit closes in about ${Math.max(1, Math.ceil(26 - days))} days, and threads can grow across it.`;
      if (days < 5) return 'The cord is cut. What it carried now goes by the fine threads on either side, and each of them widens as it takes a share.';
      if (!net.wide.some((w, i) => net.alive[i] && w > CORD && !(cut!.wide[i] > CORD))) return `${days} days after the cut, the trade goes by the cords that are left, and they widen with what they gained.`;
      return `${days} days after the cut, a fine thread beside it has swelled into a cord. Nothing chose it: it offered a slightly shorter way, so it carried a little more, and what carries more grows.`;
    }
    if (!all) return 'No crumbs. The threads fan out and find nothing to trade. Tap the soil to put down a crumb of rotting leaf.';
    if (!n) return `Threads fan out from the root at about 3 mm a day. They cannot tell where the phosphorus lies, so they go every way: ${net.threads() < 100 ? Math.round(net.threads()) + ' cm' : (net.threads() / 100).toFixed(1) + ' m'} of thread by now.`;
    if (n < all) return `${n === 1 ? 'A thread has' : `Threads have`} touched ${n === 1 ? 'a crumb' : `${n} crumbs`}. Phosphorus starts home by many small ways at once. The shortest carry the most, and each widens with what it carries.`;
    const near = net.shortest().length / CM;
    if (cords > near * 1.4) return 'Every crumb is found, and trade runs by many ways. A thread that carries more widens, and so carries more still. The others lose out and thin.';
    return `Out of ${(net.threads() / 100).toFixed(0)} m of thread, ${Math.round(cords)} cm have become cords. The shortest straight lines to join these points take ${Math.round(near)} cm. Drag across a cord to cut it.`;
  };
  const write = () => {
    redraw(g,
      words(12, 33, `Day ${Math.floor(net.day)}`, { as: 'figure', color: INK.cream }),
      svg('circle', { cx: 262, cy: 16, r: 4, fill: LIT_FOOD }), words(271, 20, 'sugar, going out', { color: '#ffd68c' }),
      svg('circle', { cx: 262, cy: 34, r: 4, fill: LIT_BLUE }), words(271, 38, 'phosphorus, home', { color: '#b5d2ff' }),
      ruler ? svg('path', { d: net.shortest().lines.map(([[a, b], [c, d]]) => `M${a.toFixed(1)},${b.toFixed(1)}L${c.toFixed(1)},${d.toFixed(1)}`).join(''), stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-dasharray': '5 5', fill: 'none', 'stroke-linecap': 'round' }) : null,
      words(12, H - 12, 'tap to add a crumb, drag to cut', { as: 'note' }),
      span(W - 12 - 3 * CM, H - 22, W - 12, H - 22),
      words(W - 12 - 1.5 * CM, H - 8, '3 cm', { as: 'note', anchor: 'middle' }),
    );
    f.readout.textContent = say();
  };
  const check = () => {
    if (cut && net.day - cut.day > 6 && cut.served >= 3 && served() >= cut.served && net.cords() > cut.before * 0.75) t.done();
  };

  // ---- Running ----
  const go = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  const again = el('button.btn.btn-ghost', { type: 'button' }, 'New soil') as HTMLButtonElement;
  const show = () => { go.textContent = on ? 'Pause' : net.day > START ? 'Go on' : 'Grow'; };
  const paint = () => { art.paint(); write(); };
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  /** Keep it growing for this many days, if it takes that long to come to rest. */
  const wake = (days = 70): void => {
    until = net.day + days;
    if (calm()) {
      // No motion wanted: go straight to where it comes to rest, or to a fortnight after a cut.
      // Worked out a little at a time, so the page never stalls.
      hurry?.();
      const to = cut ? 14 : days;
      let d = 0;
      const more = () => d < to && !(d > 20 && net.settled);
      const end = () => { hurry = null; far = distances(net); check(); paint(); show(); };
      const rest = (hurry = () => { for (; more(); d += 0.5) net.step(0.5); end(); });
      const part = () => {
        if (hurry !== rest || ctx.closed.aborted) return;
        const from = performance.now();
        for (; more() && performance.now() - from < 10; d += 0.5) net.step(0.5);
        if (more()) setTimeout(part, 0); else end();
      };
      setTimeout(part, 0);
      return;
    }
    if (on || ctx.closed.aborted) return;
    on = true;
    show();
    let last = performance.now();
    let [told, seen] = [0, net.day];
    const step = (now: number) => {
      if (!on || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (visible()) {
        net.step(dt * DAYS, true);
        run += dt * LIGHT;
        if (net.day !== seen) { seen = net.day; far = distances(net); }
        art.paint();
        if (note && net.day - noted > 18) note = null;
        if (now - told > 200) { told = now; write(); check(); }
        if (net.settled && net.day > until - 40) until = Math.min(until, net.day + 12);
        if (net.day >= until) { on = false; show(); write(); return; }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  go.addEventListener('click', () => { if (on) { on = false; show(); } else { note = null; wake(); } });
  again.addEventListener('click', () => { on = false; hurry = null; fresh(); paint(); show(); });

  // ---- By hand: a tap puts down a crumb or takes one up, a drag cuts ----
  const tap = (x: number, y: number) => {
    hurry?.();
    noted = net.day;
    const i = net.crumbs.findIndex((c) => Math.hypot(c.x - x, c.y - y) < 18);
    note = null;
    if (i >= 0) net.take(i);
    else if (!net.put(x, y)) note = net.crumbs.length >= 7 ? 'Seven crumbs are enough for one window. Tap one to take it away.' : 'A crumb does not fit there. Try open soil, away from the root, the stones and the other crumbs.';
    cut = null;
    far = distances(net);
    paint();
    if (!note) wake();
  };
  const slit = (pts: readonly (readonly [number, number])[]) => {
    hurry?.();
    noted = net.day;
    const was = { day: net.day, served: served(), before: net.cords(), wide: net.wide.slice() };
    let lost = 0;
    for (let i = 1; i < pts.length; i++) lost = Math.max(lost, net.cut(...pts[i - 1], ...pts[i]));
    note = lost ? null : 'That cut only fine threads, which carry next to nothing. Cut across a bright cord.';
    if (lost) cut = was;
    far = distances(net);
    paint();
    if (lost) wake();
  };
  const at = (e: PointerEvent): [number, number] => {
    const r = art.svg.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  const pad = svg('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent', tabindex: 0, role: 'application', 'aria-label': 'The soil. Tap to put down a crumb, drag to cut. With keys: arrows move the marker, Enter puts down a crumb, X cuts across the marker.', style: 'cursor:crosshair;touch-action:pan-y;outline:none' });
  let path: [number, number][] | null = null;
  const trail = () => redraw(marks, path && path.length > 1 ? svg('path', { d: `M${path.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`, stroke: '#fff', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) : null);
  pad.addEventListener('pointerdown', (e) => { path = [at(e as PointerEvent)]; (pad as Element).setPointerCapture?.((e as PointerEvent).pointerId); });
  pad.addEventListener('pointermove', (e) => {
    if (!path) return;
    const p = at(e as PointerEvent);
    const q = path[path.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 7) return;
    path.push(p);
    trail();
  });
  pad.addEventListener('pointerup', () => {
    const p = path;
    path = null;
    trail();
    if (p) { if (p.length > 1) slit(p); else tap(...p[0]); }
  });
  pad.addEventListener('pointercancel', () => { path = null; trail(); });
  let key: [number, number] | null = null;
  const marker = () => redraw(marks, key ? svg('path', { d: `M${key[0] - 20},${key[1]}h14m12,0h14M${key[0]},${key[1] - 12}v7m0,10v7`, stroke: '#fff', 'stroke-width': 1.8, fill: 'none' }) : null);
  pad.addEventListener('blur', () => { key = null; marker(); });
  pad.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    const move = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[k];
    if (!move && k !== 'Enter' && k.toLowerCase() !== 'x') return;
    e.preventDefault();
    key ??= [200, 240];
    if (move) key = [Math.max(14, Math.min(W - 14, key[0] + move[0])), Math.max(TOP + 10, Math.min(H - 14, key[1] + move[1]))];
    else if (k === 'Enter') tap(...key);
    else slit([[key[0] - 20, key[1]], [key[0] + 20, key[1]]]);
    marker();
  });

  art.svg.append(g, marks, pad);
  const lines = toggles(['Shortest lines'], [false], (v) => { hurry?.(); ruler = v[0]; write(); });
  for (const b of lines.node.querySelectorAll('button')) b.style.minHeight = '40px';
  f.controls.append(el('div.fig-row', {}, go, again, lines.node));
  ctx.closed.addEventListener('abort', () => { on = false; light?.close(); }, { once: true });
  show();
  write();
  return f.node;
});
