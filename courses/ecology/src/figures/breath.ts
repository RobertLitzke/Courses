// Lesson 11's showpiece: the whole Earth, breathing.
//
// What the reader should be able to work out: the yearly wave is made by land
// plants and is a northern thing. Over the northern forests the shell of
// carbon dioxide stands high in spring and is drawn down by the end of summer;
// over the far south it hardly stirs. The rise is another matter: it is
// everywhere, and it stops when no more coal, oil and gas are burned, while
// the breathing goes on. The amounts are worked out by air-model.ts from the
// flows. The reader turns the globe, taps a place to follow its air, and
// drags the two charts to hold a month or go to a year.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, pills, reducedMotion } from 'didactics/figure';
import type { Shade } from '../../../../models/diagram-art/src/gl';
import { fade, ramp, stars, trace } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { FROM, KEPT, makeAir, TO, yearAt } from './air-model';
import { earthShade } from './breath-earth';
import { EMBER, FLOOR, globe, R, RISE } from './breath-view';
import { MAUNA_LOA, monthName, trend } from './breathes';
import { figure } from './kit';
import { LIT, LOOK } from './look';

const W = 400;
const H = 430;
const [CX, CY] = [200, 178];
/** The two charts at the globe's feet: the record, and the year being held. */
const REC = { x: 40, y: 364, w: 192, h: 44, from: 300, to: 430 };
const YEAR = { x: 268, y: 364, w: 122, h: 44, from: -12, to: 12 };
const SPACE = 'rgba(5,10,11,0.8)';
const PLACES = [{ name: 'Barrow', lon: -156.6, lat: 71.3 }, { name: 'Mauna Loa', lon: -155.6, lat: 19.5 }, { name: 'South Pole', lon: 0, lat: -90 }];
const degrees = (lat: number) => (Math.abs(lat) < 0.5 ? 'the equator' : `${Math.abs(Math.round(lat))}° ${lat > 0 ? 'north' : 'south'}`);

export const breathFigure = figure(['breath'], (ctx, t) => {
  const air = makeAir();
  let now = 1958.21; // March 1958, the first reading
  let pin: { name: string; lon: number; lat: number } = PLACES[1];
  let fuel = true;
  let stopped = 0;
  let last: 'start' | 'pin' | 'month' | 'year' | 'run' | 'fuel' = 'start';
  let gpu: Shade | null = null;
  let playing = false;
  const found = { most: false, least: false };
  const g3 = globe(CX, CY);
  const belts = new Float32Array(18);
  const year = () => Math.min(TO - 1, Math.floor(now + 1e-6));
  const month = () => Math.min(11.99, (now - year()) * 12);
  const recX = (y: number) => REC.x + ((y - FROM) / (TO - FROM)) * REC.w;
  const recY = (v: number) => REC.y + REC.h - ((v - REC.from) / (REC.to - REC.from)) * REC.h;
  const yearX = (m: number) => YEAR.x + (m / 12) * YEAR.w;
  const yearY = (v: number) => YEAR.y + YEAR.h / 2 - (v / YEAR.to) * (YEAR.h / 2);
  /** The shown year at the pinned place, against its average. */
  let wave = { mean: 0, v: [] as number[] };
  const measure = () => {
    const y = year();
    const v = Array.from({ length: KEPT + 1 }, (_, i) => air.at(pin.lat, y + i / KEPT));
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    wave = { mean, v: v.map((x) => x - mean) };
  };

  // ---- The picture ----
  const art = stage(W, H, (c) => {
    c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#0b1516'], [0.7, '#070d0f'], [1, '#101a18']]);
    c.fillRect(0, 0, W, H);
    stars(c, W, 330, 38, '#dfe8e0', 11);
    const world = air.world(now);
    g3.paint(c, W, 352, gpu, air.belts(now, belts), (l) => air.at(l, now), world, month());
    ringOf(c);
    record(c);
    wavePanel(c);
  }, 0.2);
  /** The pinned latitude, drawn round the side of the globe turned to us. */
  const ringOf = (c: Ctx) => {
    c.lineWidth = 1.3;
    c.strokeStyle = fade(LOOK.color.cream, 0.75);
    c.setLineDash([3, 3]);
    c.beginPath();
    let down = false;
    for (let a = 0; a <= 360; a += 4) {
      const p = g3.at(a, pin.lat);
      if (p.near < 0) { down = false; continue; }
      if (down) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y);
      down = true;
    }
    c.stroke();
    c.setLineDash([]);
  };
  const record = (c: Ctx) => {
    c.fillStyle = fade('#f1f3e2', 0.05);
    c.fillRect(REC.x, REC.y, REC.w, REC.h);
    c.strokeStyle = fade('#f1f3e2', 0.16);
    c.lineWidth = 0.8;
    for (const v of [320, 370, 420]) { c.beginPath(); c.moveTo(REC.x, recY(v)); c.lineTo(REC.x + REC.w, recY(v)); c.stroke(); }
    const pts: [number, number][] = [];
    for (let y = FROM; y < now; y += 1 / 16) pts.push([recX(y), recY(air.at(pin.lat, y))]);
    pts.push([recX(now), recY(air.at(pin.lat, now))]);
    trace(c, pts);
    c.strokeStyle = EMBER;
    c.lineWidth = 1.5;
    c.lineJoin = 'round';
    c.stroke();
    c.lineTo(recX(now), REC.y + REC.h);
    c.lineTo(REC.x, REC.y + REC.h);
    c.fillStyle = fade(EMBER, 0.2);
    c.fill();
    c.fillStyle = LOOK.color.cream;
    for (const [y, v] of MAUNA_LOA) if (y + 0.5 <= now) { c.beginPath(); c.arc(recX(y + 0.5), recY(v), 2, 0, 7); c.fill(); }
    knob(c, recX(now), recY(air.at(pin.lat, now)), REC);
  };
  const wavePanel = (c: Ctx) => {
    c.fillStyle = fade('#f1f3e2', 0.05);
    c.fillRect(YEAR.x, YEAR.y, YEAR.w, YEAR.h);
    c.strokeStyle = fade('#f1f3e2', 0.3);
    c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(YEAR.x, yearY(0)); c.lineTo(YEAR.x + YEAR.w, yearY(0)); c.stroke();
    const at = (month() / 12) * KEPT;
    const line = (from: number, to: number, alpha: number) => {
      trace(c, wave.v.slice(from, to + 1).map((v, i) => [yearX(((from + i) * 12) / KEPT), yearY(v)] as [number, number]));
      c.strokeStyle = fade(EMBER, alpha);
      c.lineWidth = 2;
      c.stroke();
    };
    line(Math.floor(at), KEPT, 0.35);
    line(0, Math.ceil(at), 1);
    knob(c, yearX(month()), yearY(air.at(pin.lat, now) - wave.mean), YEAR);
  };
  /** The moment on a chart, and the thing to drag. */
  const knob = (c: Ctx, x: number, y: number, box: { y: number; h: number }) => {
    c.strokeStyle = fade('#f1f3e2', 0.55);
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, box.y - 4); c.lineTo(x, box.y + box.h); c.stroke();
    c.beginPath(); c.arc(x, y, 5, 0, 7);
    c.fillStyle = '#fffaf0';
    c.fill();
    c.strokeStyle = EMBER;
    c.lineWidth = 2.4;
    c.stroke();
  };

  // ---- The words ----
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'The Earth from space, with the carbon dioxide in its air as a glowing shell. The shell stands higher where there is more. Under it, the amount at one place year by year, and through the year being shown.');
  const { cream, pale } = LOOK;
  const words = () => {
    const world = air.world(now);
    const here = air.at(pin.lat, now);
    const parts: (SVGElement | null)[] = [
      cream(12, 27, `${monthName(month())} ${year()}`, { as: 'title', edge: SPACE }),
      pale(12, 44, `${Math.round(world)} ppm, world average`, { edge: SPACE }),
      // The world's average as a level round the globe, to hold the breathing against.
      svg('circle', { cx: CX, cy: CY, r: (R + (world - FLOOR) * RISE).toFixed(1), fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1, 'stroke-dasharray': '2 5', opacity: 0.6 }),
    ];
    for (const p of PLACES) {
      const s = g3.at(p.lon, p.lat);
      if (s.near < 0.02) continue;
      const on = p === pin;
      parts.push(svg('circle', { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: on ? 5 : 3.4, fill: on ? EMBER : LOOK.color.cream, stroke: on ? '#fffaf0' : SPACE, 'stroke-width': on ? 1.8 : 1.2 }));
      if (!on) parts.push(cream(s.x + 8, s.y + 4, p.name, { edge: SPACE }));
    }
    const s = g3.at(pin.lon, pin.lat);
    if (!PLACES.includes(pin) && s.near > 0) parts.push(svg('circle', { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: 5, fill: EMBER, stroke: '#fffaf0', 'stroke-width': 1.8 }));
    const [lx, ly] = s.near > 0.02 ? [s.x, s.y] : [CX, CY + (pin.lat > g3.eye.lat ? -R * 0.7 : R * 0.8)];
    if (s.near > 0.02) {
      const left = lx > 285;
      parts.push(cream(lx + (left ? -9 : 9), ly - 1, pin.name, { edge: SPACE, anchor: left ? 'end' : 'start' }), cream(lx + (left ? -9 : 9), ly + 13, `${Math.round(here)} ppm`, { edge: SPACE, color: '#ffc58f', anchor: left ? 'end' : 'start' }));
    }
    parts.push(
      pale(REC.x, REC.y - 7, `${pin.name}, ppm`),
      ...[320, 370, 420].map((v) => pale(REC.x - 8, recY(v) + 4, String(v), { anchor: 'end' })),
      ...[1960, 1980, 2000, 2020].map((y) => pale(recX(y), REC.y + REC.h + 15, String(y), { anchor: 'middle' })),
      pale(YEAR.x, YEAR.y - 7, `through ${year()}`),
      ...[-10, 10].map((v) => pale(YEAR.x - 5, yearY(v) + 4, v > 0 ? '+10' : '−10', { anchor: 'end' })),
      ...['Jan', 'Apr', 'Jul', 'Oct'].map((m, i) => pale(yearX(i * 3 + 0.8), YEAR.y + YEAR.h + 15, m, { anchor: 'middle' })),
    );
    for (const [i, box] of [REC, YEAR].entries()) if (keys[i].matches(':focus-visible')) parts.push(svg('rect', { x: box.x - 3, y: box.y - 3, width: box.w + 6, height: box.h + 6, rx: 4, fill: 'none', stroke: LIT.prey, 'stroke-width': 2 }));
    redraw(g, ...parts.filter((p): p is SVGElement => p !== null));
    f.readout.textContent = say();
  };
  const say = (): string => {
    const when = `${monthName(month())} ${year()}`;
    const here = air.at(pin.lat, now);
    const off = Math.round(here - wave.mean);
    const gap = off === 0 ? 'its average for the year' : `${Math.abs(off)} ppm ${off > 0 ? 'above' : 'below'} its average for the year`;
    const slope = air.at(pin.lat, now + 0.04) - air.at(pin.lat, now - 0.04) - 0.08 * (air.world(year() + 1) - air.world(year()));
    const place = pin.name.includes('°') ? `At ${pin.name}` : `Over ${pin.name}`;
    if (!fuel && now > stopped + 0.6 && last !== 'pin' && last !== 'month') {
      return `No coal, oil or gas since ${Math.floor(stopped)}. The forests still thin the shell each summer and fill it each winter, but it has stopped growing. The dots are what was measured with fuel burned: now ${Math.round(trend(now))} ppm.`;
    }
    if (last === 'start') return 'The higher the glow stands, the more carbon dioxide the air there holds. The dotted circle is the world’s average. Tap a place to follow its air. Drag a chart to go to a year or hold a month.';
    if (last === 'fuel') return fuel ? 'Coal, oil and gas are burned as they were. Let the years run.' : 'From this moment on, no coal, oil or gas is burned. Let the years run and watch the shell.';
    if (last === 'run' && !fuel) return 'No more coal, oil or gas is burned. Watch the shell through the summers and winters that follow.';
    if (last === 'run') return 'Each summer the northern forests thin the shell above them, and by spring it is full again. Each year it ends a little higher, over every part of the world.';
    if (pin.lat < -12) return `${when}. ${place} the air holds ${Math.round(here)} ppm, ${gap}. ${yearAt(air, pin.lat, year()).swing.toFixed(1)} ppm is all it moves in a year: there is little land in the south to breathe.`;
    if (pin.lat < 12) return `${when}. ${place} the air holds ${Math.round(here)} ppm, ${gap}. Leaves stay green all year here. Most of the change comes from the lands farther north.`;
    const v = here - wave.mean;
    const doing = v > Math.max(...wave.v) - 0.4 ? 'A winter of rot and breathing has filled the shell to the brim.' : v < Math.min(...wave.v) + 0.4 ? 'A summer of growth has drawn the shell down as far as it goes this year.' : slope < 0 ? 'Northern plants take in more than the land gives off, so the shell above them is thinning.' : 'Rot and breathing give off more than the plants take in, so the shell is filling.';
    return `${when}. ${place} the air holds ${Math.round(here)} ppm, ${gap}. ${doing}`;
  };
  const paint = () => { art.paint(); words(); };

  // ---- Time ----
  const check = () => {
    if (playing || pin.lat < 50 || t.goal !== 'breath') return;
    const v = air.at(pin.lat, now) - wave.mean;
    if (v > Math.max(...wave.v) - 0.9) found.most = true;
    if (v < Math.min(...wave.v) + 0.9) found.least = true;
    if (found.most && found.least) t.done();
  };
  const go = (to: number) => { now = Math.max(FROM, Math.min(TO - 0.002, to)); measure(); };
  const key = (label: string, min: number, max: number, step: number, value: number, put: (v: number) => void) => {
    const input = el('input', { type: 'range', min, max, step, value, 'aria-label': label }) as HTMLInputElement;
    input.style.cssText = 'position:absolute;bottom:0;left:0;width:60%;height:20px;margin:0;opacity:0;pointer-events:none;z-index:0';
    input.addEventListener('input', () => { stop(); put(Number(input.value)); paint(); check(); });
    for (const e of ['focus', 'blur']) input.addEventListener(e, () => words());
    art.node.append(input);
    return input;
  };
  const toYear = (y: number) => { last = 'year'; go(Math.min(TO - 1, Math.floor(y)) + month() / 12); };
  const toMonth = (m: number) => { last = 'month'; go(year() + Math.min(11.95, m) / 12); };
  const keys = [key('Year', FROM, TO - 1, 1, FROM, toYear), key('Month of the year', 0, 12, 0.25, 2.5, toMonth)];
  const sync = () => { keys[0].value = String(year()); keys[1].value = String(month()); };

  const play = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  const show = () => { play.textContent = playing ? 'Pause' : now >= TO - 0.01 ? 'Again from 1958' : 'Let the years run'; };
  function stop() { playing = false; show(); }
  const start = () => {
    if (now >= TO - 0.01) { go(FROM); if (!fuel) { stopped = now; air.burn(now, false); } }
    playing = true;
    last = 'run';
    show();
    const calm = reducedMotion();
    let [then, age] = [performance.now(), 0];
    const tick = (at: number) => {
      if (!playing || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(0.05, (at - then) / 1000));
      then = at;
      const box = art.node.getBoundingClientRect();
      if (box.bottom > 0 && box.top < innerHeight) {
        // A slow year or two to see the breathing, then faster to see the rise.
        age += dt;
        go(now + dt * (calm ? 0.4 : Math.min(2.1, 0.3 * Math.exp(Math.max(0, age - 5) * 0.32))));
        if (!calm && !grip) g3.turn(-dt * 3, 0);
        art.paint();
        words();
        if (now >= TO - 0.003) { stop(); sync(); words(); return; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  play.addEventListener('click', () => { if (playing) { stop(); sync(); check(); words(); } else start(); });

  // ---- The hand: turn the globe, tap a place, drag a chart ----
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  art.node.tabIndex = 0;
  let grip: { on: 'globe' | 'record' | 'year'; x: number; y: number; moved: number } | null = null;
  const spot = (e: PointerEvent) => {
    const b = art.node.getBoundingClientRect();
    const k = W / (b.width || W);
    return { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k };
  };
  const drag = (x: number) => {
    if (grip?.on === 'record') toYear(FROM + ((x - REC.x) / REC.w) * (TO - FROM));
    else toMonth(Math.max(0, Math.min(11.95, ((x - YEAR.x) / YEAR.w) * 12)));
    sync();
    paint();
    check();
  };
  art.node.addEventListener('pointerdown', (e) => {
    const p = spot(e);
    grip = { on: p.y < REC.y - 20 ? 'globe' : p.x < (REC.x + REC.w + YEAR.x) / 2 - 8 ? 'record' : 'year', ...p, moved: 0 };
    art.node.setPointerCapture?.(e.pointerId);
    if (grip.on !== 'globe') { stop(); drag(p.x); }
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!grip) return;
    const p = spot(e);
    if (grip.on !== 'globe') { drag(p.x); return; }
    const [dx, dy] = [p.x - grip.x, p.y - grip.y];
    grip = { ...grip, ...p, moved: grip.moved + Math.hypot(dx, dy) };
    if (grip.moved > 5) { g3.turn((dx / R) * 57, (dy / R) * 57); paint(); }
  });
  art.node.addEventListener('pointerup', () => {
    if (grip?.on === 'globe' && grip.moved <= 5) {
      const { x, y } = grip;
      const near = PLACES.find((p) => { const s = g3.at(p.lon, p.lat); return s.near > 0 && Math.hypot(s.x - x, s.y - y) < 17; });
      const u = g3.under(x, y);
      if (near || u) {
        pin = near ?? { ...u!, name: degrees(u!.lat) };
        last = 'pin';
        measure();
        paint();
        check();
      }
    }
    grip = null;
  });
  art.node.addEventListener('pointercancel', () => { grip = null; });
  art.node.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (e.target !== art.node || !way) return;
    e.preventDefault();
    g3.turn(way[0] * 6, way[1] * 6);
    paint();
  });

  const fuels = pills('Coal, oil and gas', { options: ['fuel burned', 'no more fuel'], value: 0, color: EMBER, onInput: (i) => {
    fuel = i === 0;
    // Fuel put back is put back from where it was stopped, so the record is the real one again.
    if (fuel) air.burn(stopped, true);
    else {
      if (now >= TO - 0.01) go(FROM);
      stopped = now;
      air.burn(now, false);
      sync();
    }
    last = 'fuel';
    if (!playing) show();
    measure();
    paint();
  } });
  // The pills say it all, and without the label they fit one row.
  fuels.node.style.display = 'block';
  (fuels.node.firstElementChild as HTMLElement).style.display = 'none';
  f.controls.append(el('div.fig-row', {}, play), fuels.node);
  ctx.closed.addEventListener('abort', () => { playing = false; gpu?.close(); }, { once: true });
  measure();
  show();
  paint();
  t.waitFor(earthShade().then((s) => { gpu = s; if (ctx.closed.aborted) s?.close(); else art.paint(); }).catch(() => { gpu = null; }));
  return f.node;
});
