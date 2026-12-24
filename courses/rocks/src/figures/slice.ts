// Lesson 404's showpiece: a thin slice of rock under a polarizing microscope.
//
// What the reader should be able to work out: a grain's color comes from how
// far one of its two beams falls behind the other, which is the thickness of
// the slice times how strongly the mineral splits light. Turning the stage
// only makes a grain brighter and darker; a thicker slice changes its color,
// and even a gray mineral reaches yellow and red.
//
// So the top polarizer is a sheet the reader pulls across the field, the
// stage turns under the finger, one slider sets the thickness, and a strip of
// every color in order shows where each mineral stands. Colors are worked out
// for each point (slice-optics.ts) in a rock grown by slice-rocks.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, pills } from 'didactics/figure';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { DUSK, words } from './art';
import { COL, figure, slider } from './kit';
import { colorName, encode, lag, LAG_MAX, LAG_STEPS, lagTable } from './slice-optics';
import { ROCKS } from './slice-plans';
import { growing, MINERALS, type Key, type Slice } from './slice-rocks';
import { viewer, wholeAt } from './slice-view';

const [W, H] = [400, 408];
/** The field of view, and the strip of colors under it. */
const [CX, CY, R] = [200, 172, 154];
const STRIP = { x: 14, y: 366, w: 372, h: 14, to: 2200 };
/** Where the polarizer's edge rests, out of the way and all the way across. */
const [OUT, OVER] = [CX + R * 0.78, 5];
/** The top polarizer passes up and down (blue), the lower one side to side (gold), as in the lesson's first figure. */
const [IN, UP] = ['#ffd257', '#8fd0ea'];
/** The standard thickness of a thin section, and the lag at which a gray mineral has plainly taken on color. */
const STANDARD = 0.03;
export const COLORED = 440;

const NAMED: Readonly<Partial<Record<Key, string>>> = { muscovite: 'white mica', biotite: 'black mica', potash: 'potassium feldspar', plagioclase: 'plagioclase feldspar' };
const called = (k: Key) => NAMED[k] ?? MINERALS[k].name;
/** The minerals marked on the strip, rock by rock. */
const MARKS: readonly (readonly (readonly [Key, string])[])[] = [
  [['plagioclase', 'feldspar'], ['augite', 'augite'], ['olivine', 'olivine']],
  [['quartz', 'quartz'], ['muscovite', 'white mica']],
  [['enstatite', 'enstatite'], ['olivine', 'olivine']],
];
/** The stage at the start, turned so that the big crystals are not in the dark. */
const START = 60;
const nanos = (nm: number) => `${(Math.round(nm / 10) * 10).toLocaleString('en-US')} nm`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const sliceFigure = figure(['color'], (ctx, t) => {
  let rock = 0;
  let turn = START;
  let thick = STANDARD;
  let edge = OUT;
  let picked = -1;
  let last: 'start' | 'turn' | 'thick' | 'pick' = 'start';
  const slices: (Slice | undefined)[] = [];
  const show = viewer();
  ctx.closed.addEventListener('abort', () => show.close(), { once: true });
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rad = () => (turn * Math.PI) / 180;
  /** Whole degrees since the start, as the reader sees them. */
  const turned = () => (((Math.round(turn - START) % 360) + 360) % 360);
  /** How much of the field the sheet covers, 0 to 1. */
  const over = () => Math.max(0, Math.min(1, (CX + R - edge) / (2 * R)));
  const crossed = () => over() > 0.97;

  const art = stage(W, H, draw, 0.35);
  const f = frame({ drawing: art.node, lines: 4 });
  art.svg.setAttribute('aria-label', 'A slice of rock in the round field of a polarizing microscope, on a stage that turns, with a second polarizer that slides across it.');
  const names = svg('g');

  function draw(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, 0, H, [[0, DUSK[0]], [1, DUSK[1]]]);
    c.fillRect(0, 0, W, H);
    glow(c, CX, CY, 230, '#fff2d0', 0.2 * (1 - over()));
    // The stage: a steel ring marked every ten degrees, which turns with the slice.
    c.beginPath(); c.arc(CX, CY, R + 15, 0, 7);
    c.fillStyle = ramp(c, 60, 0, 330, 340, [[0, '#6f6680'], [0.45, '#2f2839'], [1, '#544a63']]);
    c.fill();
    c.strokeStyle = '#120c19'; c.lineWidth = 1; c.stroke();
    for (let d = 0; d < 360; d += 5) {
      const [a, long] = [((turn - START + d) * Math.PI) / 180, d % 90 === 0 ? 11 : d % 10 ? 3.5 : 6.5];
      c.beginPath(); c.moveTo(CX + (R + 14) * Math.cos(a), CY + (R + 14) * Math.sin(a)); c.lineTo(CX + (R + 14 - long) * Math.cos(a), CY + (R + 14 - long) * Math.sin(a));
      c.strokeStyle = fade('#fbeedb', d % 90 === 0 ? 0.95 : 0.55); c.lineWidth = d % 90 === 0 ? 2 : 0.9; c.stroke();
    }
    c.beginPath(); c.arc(CX, CY, R + 2, 0, 7); c.fillStyle = '#0b0710'; c.fill();
    const view = show.draw(Math.round(2 * R * c.getTransform().a), { turn: rad(), thick, sheet: (edge - CX) / R, picked });
    // While the next rock is grown, the last one stays, dimmed.
    c.globalAlpha = slices[rock] ? 1 : 0.2;
    if (view) c.drawImage(view, CX - R, CY - R, 2 * R, 2 * R);
    c.globalAlpha = 1;
    // Crosshairs, along the two polarizers.
    c.strokeStyle = fade('#b9a9c8', 0.35); c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(CX - R, CY); c.lineTo(CX + R, CY); c.moveTo(CX, CY - R); c.lineTo(CX, CY + R); c.stroke();
    sheetOver(c);
    strip(c);
  }

  /** The top polarizer: a smoky sheet with its edge at `edge`. What it does inside the field is worked out in the view. */
  function sheetOver(c: Ctx): void {
    const [top, tall] = [8, 328];
    c.save();
    c.beginPath(); c.roundRect(edge, top, W + 20 - edge, tall, 9); c.arc(CX, CY, R, 0, 7);
    c.clip('evenodd');
    c.beginPath(); c.roundRect(edge, top, W + 20 - edge, tall, 9);
    c.fillStyle = 'rgba(12, 10, 24, 0.66)'; c.fill();
    c.strokeStyle = fade(UP, 0.13); c.lineWidth = 0.8;
    c.beginPath(); for (let x = Math.ceil(edge / 5) * 5 + 2; x < W; x += 5) { c.moveTo(x, top); c.lineTo(x, top + tall); } c.stroke();
    c.restore();
    const shadow = c.createLinearGradient(edge - 9, 0, edge, 0);
    shadow.addColorStop(0, 'rgba(10, 6, 16, 0)'); shadow.addColorStop(1, 'rgba(10, 6, 16, 0.42)');
    c.fillStyle = shadow; c.fillRect(edge - 9, top + 8, 9, tall - 16);
    c.beginPath(); c.roundRect(edge, top, W + 20 - edge, tall, 9);
    c.strokeStyle = fade(UP, 0.85); c.lineWidth = 1.6; c.stroke();
  }

  /** Every color in the order of the lag, worked out by the same sums as the grains. */
  function strip(c: Ctx): void {
    const on = Math.max(0, (over() - 0.7) / 0.3);
    if (!on) return;
    const table = lagTable();
    c.globalAlpha = on;
    for (let i = 0; i < STRIP.w; i++) {
      const at = Math.round((i / STRIP.w) * (STRIP.to / LAG_MAX) * (LAG_STEPS - 1)) * 4;
      c.fillStyle = `rgb(${[0, 1, 2].map((k) => Math.round(255 * encode(table[at + k]))).join(',')})`;
      c.fillRect(STRIP.x + i, STRIP.y, 1.4, STRIP.h);
    }
    c.strokeStyle = fade('#fbeedb', 0.6); c.lineWidth = 0.8; c.strokeRect(STRIP.x, STRIP.y, STRIP.w, STRIP.h);
    c.globalAlpha = 1;
  }
  const along = (nm: number) => STRIP.x + Math.min(1, nm / STRIP.to) * STRIP.w;

  // ---- The words ----
  const arrow = (x: number, y: number, flat: boolean, color: string) => svg('path', { d: flat ? `M${x - 13},${y} h26 m-5,-4 l5,4 l-5,4 M${x - 8},${y - 4} l-5,4 l5,4` : `M${x},${y - 13} v26 m-4,-5 l4,5 l4,-5 M${x - 4},${y - 8} l4,-5 l4,5`, fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const write = () => {
    const parts: (SVGElement | null)[] = [];
    const mm = ROCKS[rock].wide / 4;
    const bar = (mm / ROCKS[rock].wide) * 2 * R;
    parts.push(
      arrow(25, 24, true, IN), words(12, 46, 'light in', { as: 'note' }),
      arrow(389, 26, false, UP), words(380, 24, 'top', { as: 'note', anchor: 'end' }), words(380, 39, 'polarizer', { as: 'note', anchor: 'end' }),
      svg('path', { d: `M12,323 v-6 h${bar.toFixed(1)} v6`, fill: 'none', stroke: '#fbeedb', 'stroke-width': 1.3 }), words(12, 312, `${mm} mm`, { as: 'note' }),
      words(390, 326, `turned ${turned()}°`, { as: 'note', anchor: 'end' }),
    );
    if (over() > 0.85) {
      const s = slices[rock];
      const c = picked >= 0 && s ? s.crystals[picked] : null;
      const marks = c ? [[lag(c.split, thick), MINERALS[c.kind].name] as const] : MARKS[rock].map(([k, name]) => [lag(MINERALS[k].most, thick), `${name}`] as const);
      // Names from left to right, each clear of the last; at the right end they are pushed back.
      const half = marks.map(([, name]) => name.length * 3.5);
      const mid: number[] = [];
      const order = marks.map((_, i) => i).sort((p, q) => marks[p][0] - marks[q][0]);
      let free = 8;
      for (const i of order) { mid[i] = Math.max(free + half[i], along(marks[i][0])); free = mid[i] + half[i] + 6; }
      free = W - 8;
      for (const i of [...order].reverse()) { mid[i] = Math.min(free - half[i], mid[i]); free = mid[i] - half[i] - 6; }
      for (const [i, [nm, name]] of marks.entries()) {
        const x = along(nm);
        parts.push(svg('path', { d: `M${x},${STRIP.y + 3} l-5,-8 h10 Z`, fill: '#fbeedb', stroke: '#1d1526', 'stroke-width': 1.2 }), words(mid[i], STRIP.y - 9, name, { anchor: 'middle' }));
      }
      for (const nm of [0, 500, 1000, 1500, 2000]) parts.push(words(nm ? along(nm) : STRIP.x, 397, nm ? nm.toLocaleString('en-US') : '0 nm', { as: 'note', anchor: nm ? 'middle' : 'start' }));
    } else parts.push(words(CX, 372, 'Pull the blue tab to slide the top polarizer across', { as: 'note', anchor: 'middle' }));
    if (!slices[rock]) parts.push(words(CX, CY - 12, 'Grinding the slice…', { anchor: 'middle' }));
    redraw(names, ...parts);
    grip.setAttribute('transform', `translate(${edge},${CY})`);
    f.readout.textContent = say();
  };

  const say = (): string => {
    const r = ROCKS[rock];
    const s = slices[rock];
    const c = picked >= 0 && s ? s.crystals[picked] : null;
    if (c && last === 'pick') {
      const m = MINERALS[c.kind];
      if (c.kind === 'ore') return 'Iron ore. No light passes through it at all, so it is black with one polarizer or two.';
      if (!m.most) return `${cap(m.name)}. ${c.kind === 'glass' ? 'It has no crystal structure' : 'It is cubic'} and does not split light, so between crossed polarizers it is black at every angle and every thickness.`;
      if (!crossed()) return `${cap(called(c.kind))}. With one polarizer it shows ${c.kind === 'biotite' ? 'its own brown, darker and lighter as it turns' : 'only its own faint color'}.`;
      const nm = lag(c.split, thick);
      const dark = Math.sin(2 * (c.slow + rad())) ** 2 < 0.06;
      return `${cap(called(c.kind))}. As this grain is cut, one beam falls ${nanos(nm)} behind the other, and the color for that lag is ${colorName(nm)}.${dark ? ' It is dark now because of the way it is turned.' : c.split < 0.55 * m.most ? ` Cut another way, it could fall ${nanos(lag(m.most, thick))} behind.` : ''}`;
    }
    if (!crossed()) return over() < 0.3 ? `${r.name} with one polarizer: ${r.plain}. Drag the round stage to turn it, or tap a grain to name it.` : 'Where the top polarizer covers the rock, only light whose vibration a crystal has changed gets through.';
    const gray = lag(MINERALS[r.gray].most, thick);
    if (last === 'turn') return 'Each grain goes dark four times a turn, when its own two directions line up with the polarizers. Turning changes how bright a grain is, not which color it shows.';
    // Away from the standard thickness the list of colors no longer holds.
    if (last === 'thick' || Math.abs(thick - STANDARD) > 1e-6) {
      const name = called(r.gray);
      const by = `At ${thick.toFixed(3)} mm the ${name} falls up to ${nanos(gray)} behind`;
      return gray >= COLORED ? `${by} and its brightest grains turn ${colorName(gray)}. The crystals are the same; only the light’s path through them is longer.` : `${by}, ${gray < 320 ? `so it shows only gray${gray > 200 ? ' and white' : ''}` : 'and its brightest grains turn yellow'}. The minerals that split light more strongly change color sooner.`;
    }
    return `${r.lit}. The strip gives the color of each lag, with a mark at each mineral’s most.`;
  };
  const paint = () => { art.paint(); write(); };
  const check = () => { if (crossed() && lag(MINERALS[ROCKS[rock].gray].most, thick) >= COLORED) t.done(); };

  // ---- The rock, grown when first wanted, a few milliseconds of work to a frame so that nothing else waits for it ----
  const lay = () => {
    const mine = rock;
    picked = -1;
    last = 'start';
    const put = (s: Slice) => { slices[mine] = s; if (rock !== mine) return; show.load(s); paint(); };
    const kept = slices[mine];
    if (kept) { put(kept); return; }
    const work = growing(ROCKS[mine].plan(), 760, ROCKS[mine].seed);
    const more = () => {
      if (ctx.closed.aborted || !art.node.isConnected || rock !== mine) return;
      const until = performance.now() + 10;
      do { const k = work.next(); if (k.done) { put(k.value); return; } } while (performance.now() < until);
      setTimeout(more, 0);
    };
    setTimeout(more, 30);
  };

  // ---- Sliding the polarizer ----
  const go = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  const label = () => { go.textContent = over() > 0.9 ? 'Take the top polarizer out' : 'Cross the polarizers'; };
  const place = (x: number) => { edge = Math.max(OVER, Math.min(OUT, x)); if (last === 'thick') last = 'start'; label(); paint(); check(); };
  let glide = 0;
  go.addEventListener('click', () => {
    const [a, b, run] = [edge, over() > 0.9 ? OUT : OVER, ++glide];
    if (calm) { place(b); return; }
    let from = -1;
    const move = (now: number) => {
      if (run !== glide || ctx.closed.aborted) return;
      if (from < 0) from = now;
      const k = Math.min(1, (now - from) / 1100);
      place(a + (b - a) * k * k * (3 - 2 * k));
      if (k < 1) requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  });

  // ---- Fingers: on the tab the sheet slides, on the rock the stage turns, a tap names a grain ----
  const at = (e: PointerEvent) => { const b = art.svg.getBoundingClientRect(); const k = W / (b.width || W); return [(e.clientX - b.left) * k, (e.clientY - b.top) * k] as const; };
  const field = svg('circle', { cx: CX, cy: CY, r: R + 15, fill: 'transparent', tabindex: '0', role: 'slider', 'aria-label': 'Turn the stage', 'aria-valuemin': 0, 'aria-valuemax': 359 });
  const grip = svg('g', {},
    svg('rect', { x: -12, y: -46, width: 50, height: 92, fill: 'transparent' }),
    svg('rect', { x: 2, y: -28, width: 24, height: 56, rx: 12, fill: UP, stroke: '#141021', 'stroke-width': 2 }),
    svg('path', { d: 'M11,-6 l-5,6 l5,6 M17,-6 l5,6 l-5,6', fill: 'none', stroke: '#141021', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  field.style.cssText = 'touch-action:none;cursor:grab;outline-offset:2px';
  // The middle of the stage turns by a sideways stroke, and a stroke up or down there scrolls the page past the figure.
  const middle = svg('circle', { cx: CX, cy: CY, r: 100, fill: 'transparent' });
  middle.style.cssText = 'touch-action:pan-y;cursor:grab';
  grip.style.cssText = 'touch-action:none;cursor:ew-resize';
  names.style.pointerEvents = 'none';
  art.svg.append(names, field, middle, grip);

  const face = () => field.setAttribute('aria-valuenow', String(turned()));
  const spin = (d: number) => { turn += d; last = 'turn'; face(); paint(); };
  let held: { a: number; moved: number; speed: number; when: number } | null = null;
  let coast = 0;
  // Once down, the finger is the field's, wherever it landed.
  for (const part of [field, middle]) part.addEventListener('pointerdown', (e) => {
    const [x, y] = at(e);
    coast++;
    held = { a: Math.atan2(y - CY, x - CX), moved: 0, speed: 0, when: performance.now() };
    field.setPointerCapture?.(e.pointerId);
  });
  field.addEventListener('pointermove', (e) => {
    if (!held) return;
    const [x, y] = at(e);
    const a = Math.atan2(y - CY, x - CX);
    const d = (((a - held.a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * (180 / Math.PI);
    held.moved += Math.abs(d);
    if (held.moved < 2.5) return;
    held.a = a;
    const now = performance.now();
    held.speed = 0.6 * held.speed + 0.4 * (d / Math.max(8, now - held.when));
    held.when = now;
    spin(d);
  });
  const drop = (e: PointerEvent) => {
    const was = held;
    held = null;
    if (!was || e.type === 'pointercancel') return;
    if (was.moved < 2.5) { pick(...at(e)); return; }
    // Let go of moving, the stage runs on a little.
    let [speed, then] = [Math.max(-0.5, Math.min(0.5, was.speed)), performance.now()];
    if (calm || Math.abs(speed) < 0.03 || then - was.when > 60) return;
    const run = ++coast;
    const roll = (now: number) => {
      if (run !== coast || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(40, now - then));
      then = now;
      spin(speed * dt);
      speed *= Math.exp(-dt / 320);
      if (Math.abs(speed) > 0.01) requestAnimationFrame(roll);
    };
    requestAnimationFrame(roll);
  };
  for (const end of ['pointerup', 'pointercancel'] as const) field.addEventListener(end, drop as EventListener);
  field.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[(e as KeyboardEvent).key];
    if (d) { e.preventDefault(); spin(d); } else if ((e as KeyboardEvent).key === 'Enter') pick(CX, CY);
  });
  function pick(x: number, y: number): void {
    const s = slices[rock];
    if (!s) return;
    const id = wholeAt(s, (x - CX) / R, (y - CY) / R, rad());
    picked = id === picked ? -1 : id;
    last = picked < 0 ? 'start' : 'pick';
    paint();
  }
  let grab: number | null = null;
  grip.addEventListener('pointerdown', (e) => { glide++; grab = edge - at(e)[0]; grip.setPointerCapture?.(e.pointerId); });
  grip.addEventListener('pointermove', (e) => { if (grab !== null) place(at(e)[0] + grab); });
  for (const end of ['pointerup', 'pointercancel']) grip.addEventListener(end, () => { grab = null; });

  const depth = slider('Thickness', { min: 0.02, max: 0.06, step: 0.001, value: thick, show: (v) => `${v.toFixed(3)} mm${Math.abs(v - STANDARD) < 1e-6 ? ', standard' : ''}`, onInput: (v) => { thick = v; last = 'thick'; paint(); check(); }, color: 'light' });
  const which = pills('', { options: ROCKS.map((r) => r.name), value: 0, onInput: (v: number) => { rock = v; lay(); paint(); }, color: COL.garnet });
  // Three names say what they are; without a label they fit one line of a phone.
  which.node.querySelector(':scope > span')?.remove();
  which.node.style.display = 'block';
  which.node.querySelector('.fig-pills-row')?.setAttribute('aria-label', 'Rock');
  f.controls.append(el('div.fig-row', {}, go), depth.node, which.node);
  face();
  label();
  write();
  lay();
  return f.node;
});
