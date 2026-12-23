// Lesson 2, the cave. A marquee: Plato's picture as a scene to play with.
//
// Purpose: work out why the prisoners take shadows for the world, and why the
// one who has seen better cannot make them believe him. The wall is all they
// have: change what is carried, or how near the fire it is held, and their
// world changes, though the thing itself does not. Then take one prisoner out
// and see what he can look at from each place.
//
// Goal 'out': he has been up to the sun and come back down.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir } from '../../../../models/diagram-art/src/stage';
import { FIRE, FLOOR, GROUND, H, HELD, LOW, POOL, REAL, SUN, THINGS, W, WALL, cast, chain, magnify, paintCave, type Thing, type View } from './cave-art';
import { COL, figure, pills, player, slider } from './kit';
import { CLAY, LOOK } from './look';

export interface CaveStep {
  /** Where the freed prisoner is: chained, turned to the fire, in the passage, outside, back in his seat. */
  at: 'chained' | 'turned' | 'passage' | 'outside' | 'back';
  title: string;
  text: (what: string, times: string) => string;
}

/** The steps, in order. */
export const CAVE_STEPS: readonly CaveStep[] = [
  { at: 'chained', title: 'chained', text: (w, n) => `Chained since childhood, he has only ever seen the wall. He calls this ${w}, but it is the shadow of a statue, ${n} times the statue's size. When the carrier speaks, the echo makes the shadow seem to talk.` },
  { at: 'turned', title: 'turned round', text: (w) => `Freed and turned to the fire, he can see the statue of ${w} that made the shadow. The light hurts, and the statue seems less real to him than the shadow he knew.` },
  { at: 'passage', title: 'dragged up', text: (w) => `Dragged up the steep way out and dazzled, he can look at first only at shadows and at reflections in water. The pool shows him ${w}: still an image, but now of a real one.` },
  { at: 'outside', title: 'in the sun', text: (w) => `He can look at ${w} itself, and at last at the sun. It gives the seasons and makes everything visible. For Plato the sun is the Form of the Good.` },
  { at: 'back', title: 'back down', text: () => 'Blinded by the dark, he does worse at the shadow game than before, and the others say the climb ruined his eyes. If he tried to free them, Plato says, they would kill him.' },
];

const NAME: Record<Thing, string> = { horse: 'a horse', man: 'a man', owl: 'an owl' };
const SEAT = 176;
/** His way: turned at the fire, along the front of the cave, up the steps, out beside the pool. */
const WAY: readonly (readonly [number, number])[] = [[SEAT, FLOOR], [388, FLOOR + 6], [386, FLOOR], [343, GROUND], [330, GROUND]];

function along(k: number): [number, number] {
  const legs = WAY.slice(1).map((p, i) => Math.hypot(p[0] - WAY[i][0], p[1] - WAY[i][1]));
  let left = Math.max(0, Math.min(1, k)) * legs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < legs.length; i++) {
    if (left <= legs[i] || i === legs.length - 1) return [0, 1].map((j) => WAY[i][j] + (WAY[i + 1][j] - WAY[i][j]) * (left / legs[i])) as [number, number];
    left -= legs[i];
  }
  return [SEAT, FLOOR];
}

/** The step he is on at `t`: the climb belongs to the passage, the way down to coming back. */
export const stepAt = (t: number): number => (t < 0.5 ? 0 : t < 1.1 ? 1 : t < 2.5 ? 2 : t < 3.15 ? 3 : 4);

const ease = (v: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Where he is and how he stands at `t` along his way: 0 chained, 1 turned, 2 at the way out, 3 in the sun, 4 back. */
export function freed(t: number): View['him'] {
  const rise = t < 3.5 ? ease(t, 0.2, 0.6) : 1 - ease(t, 3.8, 4);
  const k = t < 3 ? ease(t, 1.05, 2) * 0.985 + ease(t, 2, 2.5) * 0.015 : 1 - ease(t, 3.1, 3.8);
  const [x, y] = along(k);
  const moving = (t > 1.05 && t < 2) || (t > 3.1 && t < 3.8);
  const up = y < FLOOR && y > GROUND;
  const back = t > 3.05;
  const face = t <= 1.05 ? -1 + 2 * ease(t, 0.5, 0.9) : up || t >= 2 ? (back && y > GROUND ? (x > 380 && y >= FLOOR ? -1 : y > GROUND ? (up ? 1 : -1) : 1) : back && t < 3.8 ? 1 : -1) : 1;
  return { x, y, face, rise, stride: moving ? Math.sin((x + y) * 0.32) : 0.15, shade: (t > 0.7 && t < 1.3) || (t > 1.7 && t < 2.6), lean: up ? 0.09 : 0 };
}

export const caveFigure = figure(['out'], (ctx, t) => {
  let way = 0;
  let what: Thing = 'horse';
  let held = 228;
  let clock = 0;
  let flicker = 0;
  const view = (): View => ({ what, held, him: freed(way), blind: ease(way, 3.7, 4), flicker });
  const art = stage(W, H, (c) => {
    paintCave(c, art, view());
    if (way < 0.3 || way > 3.95) chain(c, SEAT, way < 0.3 ? 1 : 0);
  }, 0.55);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);

  const notes = () => {
    const step = CAVE_STEPS[stepAt(way)];
    const him = freed(way);
    const times = magnify(held).toFixed(1);
    const { cream, pale, ink } = LOOK;
    const eye: [number, number] = [him.x + him.face * 3, him.y - (him.rise > 0.5 ? 46 : 27)];
    const climbing = step.at === 'passage' && way < 1.95;
    const still = !climbing && way > 0.98 === way > 0.5;
    const seen: Record<CaveStep['at'], [string, string, [number, number][]]> = {
      chained: ['He sees a shadow', `of a statue of ${NAME[what]}`, [[WALL + 26, cast(held, HELD)]]],
      turned: ['He sees the statue', 'and the fire, which hurts', [[held - 9, HELD + 3]]],
      passage: climbing ? ['The light dazzles him', 'and the way up is steep', []] : ['He sees a reflection', `of ${NAME[what]}, in water`, [[POOL.x + 8, POOL.y - 2]]],
      outside: [`He sees ${NAME[what]}`, 'and then the sun', [[REAL + 15, GROUND - 26], [SUN.x + 19, SUN.y + 6]]],
      back: way < 3.75 ? ['Down into the dark', 'to tell the others', []] : ['He sees almost nothing', 'and the others laugh', []],
    };
    const [title, sub, looks] = seen[step.at];
    redraw(g,
      ...(still ? looks : []).map(([x, y]) => svg('path', { d: `M${eye.join(',')} L${x},${y}`, stroke: step.at === 'outside' || step.at === 'passage' ? COL.other : CLAY.pale, 'stroke-width': 1.6, 'stroke-dasharray': '4 3.5' })),
      cream(12, 22, title, { as: 'title' }), pale(12, 38, sub),
      pale(60, FLOOR + 22, 'wall', { anchor: 'middle' }), pale(135, FLOOR + 22, 'prisoners', { anchor: 'middle' }),
      pale(LOW.x - 2, FLOOR + 22, 'low wall', { anchor: 'middle' }), pale(257, FLOOR + 22, 'carrier', { anchor: 'middle' }),
      pale(FIRE.x, FLOOR + 22, 'fire', { anchor: 'middle' }), pale(388, FLOOR + 22, 'way out', { anchor: 'end' }),
      ink(291, 20, 'the sun', { as: 'note' }),
    );
    f.readout.textContent = step.text(NAME[what], times);
    if (way >= 3.95) t.done();
  };
  const paint = () => { art.paint(); notes(); };

  const walk = slider('His way out and back', { min: 0, max: 4, step: 0.02, value: 0, show: (v) => CAVE_STEPS[stepAt(v)].title, onInput: (v) => { way = v; burn.wake(); paint(); }, color: 'other' });
  const carried = pills('Carried past the fire', { options: ['Horse', 'Man', 'Owl'], value: 0, onInput: (i) => { what = THINGS[i]; burn.wake(); paint(); }, color: COL.light });
  const near = slider('Held nearer the fire', { min: 216, max: 262, step: 1, value: held, show: (v) => `shadow ${magnify(v).toFixed(1)}×`, onInput: (v) => { held = v; burn.wake(); paint(); }, color: 'light' });
  const burn = stir(art.node, ctx, (dt) => { clock += dt; flicker = Math.sin(clock * 9) * 0.6 + Math.sin(clock * 14.3) * 0.4; art.flow(); }, 3);
  f.controls.append(el('div.fig-row', {}, player(walk, ctx, { seconds: 14 }).node, walk.node), carried.node, near.node);
  paint();
  return f.node;
});
