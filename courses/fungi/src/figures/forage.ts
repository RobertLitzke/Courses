// Lesson 3, Eating from the outside: a mycelium searching a tray of soil.
//
// For: work out why a mycelium that cannot tell where wood lies still ends up
// as a few cords between blocks, and why a block too far off is never reached
// unless another lies on the way.
//
// A marquee: the reader puts the wood where they like and runs the days. The
// fan is the same wherever the wood lies until a thread touches some.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { paintColony, paintSoil, plan, type Plan, type Tray } from './forage-art';
import { COL, figure, pills, player, slider } from './kit';
import { INK, LIT_FOOD, LOOK } from './look';
import { grow, type Food, type Growth } from './mycelium';

const W = 400;
const H = 330;
const TRAY: Tray = [8, 52, 392, 298];
export const DAYS = 40;
const START: Food = { x: 58, y: 186, r: 17 };
const R = 17;
/** Where fresh blocks lie until the reader moves them: one near, one beyond a lone colony's reach, one farther still. */
export const PLACES: readonly (readonly [number, number])[] = [[165, 116], [318, 214], [334, 98]];
/** Drawing units to a centimeter: a tray 24 cm wide. */
const CM = (TRAY[2] - TRAY[0]) / 24;

/** The colony's 40 days on the tray, with fresh blocks at `places`. */
export const run = (places: readonly (readonly [number, number])[]): Growth =>
  grow({ x: START.x, y: START.y, tray: TRAY, food: places.map(([x, y]) => ({ x, y, r: R })), days: DAYS, reserve: 1800, seed: 11 });

export const forageFigure = figure(['found'], (ctx, t) => {
  let day = 6;
  let count = 2;
  const places = PLACES.map(([x, y]) => [x, y] as [number, number]);
  let food: Food[] = [];
  let growth!: Growth;
  let lines!: Plan;
  let flow = 0;
  const regrow = () => {
    food = places.slice(0, count).map(([x, y]) => ({ x, y, r: R }));
    growth = run(places.slice(0, count));
    lines = plan(growth, food);
  };
  regrow();

  const art: Stage = stage(W, H, (c: Ctx) => {
    art.still(c, 'soil', (s) => paintSoil(s, W, H, TRAY));
    c.beginPath(); c.rect(TRAY[0], TRAY[1], TRAY[2] - TRAY[0], TRAY[3] - TRAY[1]); c.clip();
    paintColony(c, { day, growth, start: START, food, plan: lines, run: flow });
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  const handles = svg('g');
  art.svg.append(g, handles);
  const moving = stir(art.node, ctx, (dt) => { flow += dt * PACE; art.flow(); });

  const store = () => {
    const i = Math.floor(day);
    const [a, b] = [growth.store[i], growth.store[Math.min(DAYS, i + 1)]];
    return a + (b - a) * (day - i);
  };
  const is = (k: number) => growth.found[k] !== null && day >= growth.found[k]!;

  const show = () => {
    const left = store();
    const bar = [262, 32, 126, 8] as const;
    redraw(g,
      words(12, 36, `Day ${Math.floor(day)}`, { as: 'figure', color: INK.cream, edge: 'none' }),
      LOOK.cream(388, 23, `Food to spend: ${Math.round(left * 100)}%`, { anchor: 'end', color: left < 0.02 ? INK.pale : LIT_FOOD }),
      svg('rect', { x: bar[0], y: bar[1], width: bar[2], height: bar[3], rx: 4, fill: '#5a3d4a' }),
      svg('rect', { x: bar[0], y: bar[1], width: Math.max(0, Math.min(1, left / 1.5)) * bar[2], height: bar[3], rx: 4, fill: LIT_FOOD }),
      svg('path', { d: `M${bar[0] + bar[2] / 1.5},${bar[1] - 2} v12`, stroke: INK.cream, 'stroke-width': 1.3 }),
      words(START.x, START.y + 32, 'start', { as: 'note', anchor: 'middle', color: INK.cream }),
      ...food.map((b, k) => words(b.x, b.y + 32, is(k) ? `day ${Math.ceil(growth.found[k]!)}` : 'fresh wood', { as: is(k) ? 'name' : 'note', anchor: 'middle', color: is(k) ? LIT_FOOD : INK.cream })),
      // The key, under the tray.
      svg('path', { d: 'M12,317 q7,-5 13,0 t13,0', stroke: INK.cream, 'stroke-width': 1.1, fill: 'none', 'stroke-linecap': 'round' }),
      LOOK.pale(44, 321, 'searching'),
      svg('path', { d: 'M118,317 q7,-5 13,0 t13,0', stroke: COL.hypha, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }),
      svg('path', { d: 'M118,317 q7,-5 13,0 t13,0', stroke: '#efdcc0', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }),
      svg('circle', { cx: 131, cy: 317, r: 2.2, fill: LIT_FOOD }),
      LOOK.pale(152, 321, 'cord bringing food home'),
      span(388 - 5 * CM, 312, 388, 312, INK.pale),
      LOOK.pale(388 - 2.5 * CM, 326, '5 cm', { anchor: 'middle' }),
    );
    say();
    art.paint();
  };

  const say = () => {
    const d = Math.floor(day);
    const n = food.filter((_, k) => is(k)).length;
    const out = growth.starved !== null && day >= growth.starved;
    const left = food.length - n;
    f.readout.textContent = n === 0
      ? out
        ? `Day ${Math.ceil(growth.starved!)}: the starting block is used up and no thread has touched wood. Growth stops and the threads fade. Move a block closer and run it again.`
        : `Day ${d}: threads fan out every way at once, because they cannot tell where the wood is. The starting block pays for every bit of thread. Drag the wood to try it elsewhere.`
      : left > 0
        ? out
          ? `Day ${d}: the food has run out with ${left === 1 ? 'one block' : `${left} blocks`} still unfound. What it did find stays tied in by cords. A block halfway across would pay for the rest of the trip.`
          : `Day ${d}: ${n === 1 ? 'one block' : `${n} blocks`} found. The threads that touched it thicken into a cord, and the new food pays for a second search from there. Other threads fade.`
        : food.length === 1
          ? `Day ${d}: the block is found and tied in by a cord, and a second search has set out from it. Add more wood to see where that leads.`
          : `Day ${d}: ${food.length === 2 ? 'both' : 'all three'} blocks found. The wide fan is fading, and what stays is a few cords joining one block of wood to the next.`;
    if (n >= 2) t.done();
  };

  // The blocks are the reader's to move: by finger, by mouse, or with the arrow keys.
  const put = (k: number, x: number, y: number) => {
    x = Math.max(TRAY[0] + 24, Math.min(TRAY[2] - 24, x));
    y = Math.max(TRAY[1] + 18, Math.min(TRAY[3] - 38, y));
    for (const o of [START, ...food.filter((_, i) => i !== k)]) if (Math.abs(o.x - x) < 46 && Math.abs(o.y - y) < 44) return;
    places[k] = [x, y];
    regrow();
    grips[k].setAttribute('transform', `translate(${x} ${y})`);
    show();
    moving.wake();
  };
  const grips = places.map(([x, y], k) => {
    const h = svg('g', { transform: `translate(${x} ${y})`, tabindex: 0, role: 'button', 'aria-label': `Wood block ${k + 1}: drag it, or move it with the arrow keys`, style: 'cursor:grab;touch-action:none' },
      svg('rect', { x: -26, y: -24, width: 52, height: 48, rx: 8, fill: 'transparent' }),
      // Four small corners say it can be moved.
      svg('path', { d: 'M-22,-12 v-5 h6 M22,-12 v-5 h-6 M-22,13 v5 h6 M22,13 v5 h-6', stroke: INK.cream, 'stroke-width': 1.4, fill: 'none', 'stroke-linecap': 'round', opacity: 0.8 }));
    let from: [number, number] | null = null;
    const at = (e: PointerEvent): [number, number] => {
      const r = art.svg.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    h.addEventListener('pointerdown', (e) => {
      const [px, py] = at(e as PointerEvent);
      from = [places[k][0] - px, places[k][1] - py];
      (h as Element).setPointerCapture?.((e as PointerEvent).pointerId);
    });
    h.addEventListener('pointermove', (e) => { if (from) { const [px, py] = at(e as PointerEvent); put(k, px + from[0], py + from[1]); } });
    for (const end of ['pointerup', 'pointercancel']) h.addEventListener(end, () => { from = null; });
    h.addEventListener('keydown', (e) => {
      const move = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[(e as KeyboardEvent).key];
      if (!move) return;
      e.preventDefault();
      put(k, places[k][0] + move[0], places[k][1] + move[1]);
    });
    return h;
  });
  const seat = () => redraw(handles, ...grips.slice(0, count));

  const days = slider('Days', 0, DAYS, 0.25, day, (v) => `day ${Math.floor(v)}`, (v) => { day = v; show(); moving.wake(); }, 'hypha');
  const play = player(days, ctx, { seconds: 14 });
  const wood = pills('Fresh blocks', { options: ['One', 'Two', 'Three'], value: count - 1, onInput: (i: number) => {
    count = i + 1;
    // A block put back must not land on one the reader has moved.
    places.slice(0, count).forEach((p, k) => { if (k && places.slice(0, k).some((q) => Math.abs(q[0] - p[0]) < 46 && Math.abs(q[1] - p[1]) < 44)) { const free = PLACES.find((c) => !places.some((q) => Math.abs(q[0] - c[0]) < 46 && Math.abs(q[1] - c[1]) < 44)); if (free) places[k] = [...free]; } });
    grips.forEach((h, k) => h.setAttribute('transform', `translate(${places[k].join(' ')})`));
    regrow(); seat(); show(); moving.wake();
  } });
  f.controls.append(play.node, days.node, wood.node);
  seat();
  show();
  return f.node;
});
