// Lesson 12, Islands that get older in a line: Darwin's atoll, a reef racing a
// sinking island.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { CX, H, paintAtoll, SEA, W } from './atoll-art';
import { figure, frame, player, slider } from './kit';

// ---- Darwin's atoll: a reef racing a sinking island (lesson 12) -------------------------------

/** How far the island has sunk `age` million years after it left the plume, meters: fast off the swell, then slowly as the plate cools. */
export const islandSink = (age: number) => 1500 * (1 - Math.exp(-age / 4)) + 20 * age;
/** Its summit before the waves reach it, meters above the sea: sinking and worn down by rain. */
const summitAt = (age: number) => 1800 - 900 * (1 - Math.exp(-age / 3)) - islandSink(age);
/** Latitude as the plate carries the island northwest, degrees north (Kīlauea today; Kure, at about 28°, after some 29 million years). */
const latAt = (age: number) => 19.4 + 0.31 * age;
/** How fast coral can grow at that latitude, as a fraction of its rate in the warm tropics. */
export const warmth = (age: number) => Math.max(0, Math.min(1, (29 - latAt(age)) / 6));
/** Coral lives only in the sunlit top of the sea: a reef top deeper than this is dead. */
const SUNLIT = 60;
const REEF_FROM = 0.3;

export interface AtollState {
  /** Summit of the volcanic rock, meters above sea level (negative: under water). */
  rock: number;
  /** Top of the reef, meters above sea level (0: at the surface), or null before it starts. */
  reef: number | null;
  alive: boolean;
  stage: 'island' | 'fringing' | 'barrier' | 'atoll' | 'drowned' | 'guyot';
}

/** The island and its reef, `age` million years on, for coral that grows `mm` a year in warm water. */
export function atollAt(age: number, mm: number): AtollState {
  const dt = 0.02;
  let reef: number | null = null;
  let alive = true;
  let planed: number | null = null;
  for (let a = 0; a < age - 1e-9; a += dt) {
    const b = Math.min(age, a + dt);
    const sank = islandSink(b) - islandSink(a);
    if (planed === null && summitAt(b) <= 0) planed = b;
    if (reef === null) {
      if (b >= REEF_FROM) reef = 0;
      continue;
    }
    reef -= sank;
    if (alive) {
      reef = Math.min(0, reef + mm * 1000 * warmth(b) * (b - a));
      if (reef < -SUNLIT) alive = false;
    }
  }
  const rock = planed === null ? summitAt(age) : -(islandSink(age) - islandSink(planed));
  let stage: AtollState['stage'];
  if (reef === null) stage = 'island';
  else if (!alive) stage = rock > 0 ? 'drowned' : 'guyot';
  else if (rock > 0) stage = islandSink(age) - islandSink(REEF_FROM) < 400 ? 'fringing' : 'barrier';
  else stage = 'atoll';
  return { rock, reef, alive, stage };
}

const NAMES: Record<AtollState['stage'], string> = {
  island: 'A new volcanic island', fringing: 'Fringing reef along the shore', barrier: 'Barrier reef, with a lagoon behind it',
  atoll: 'An atoll: a ring of reef', drowned: 'The reef has drowned', guyot: 'A drowned, flat-topped seamount: a guyot',
};
const [SINKS, BUILDS] = ['#a9c8e6', '#ffb3a6'];

// What it is for: working out that a reef which grows as fast as its island
// sinks is left as a ring when the rock has gone. So the two rates are drawn
// as bars on one scale under the island they act on.
export const atollFigure = figure(['atoll'], (ctx, t) => {
  let age = 0;
  let mm = 0.1;
  let run = 0;
  const now = () => {
    const s = atollAt(age, mm);
    return { ...s, sunk: islandSink(age), start: islandSink(REEF_FROM), warm: warmth(age), run };
  };
  const art: Stage = stage(W, H, (c) => paintAtoll(c, art, now()), 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  art.svg.setAttribute('aria-label', 'A volcanic island cut through the middle, with the sea around it. A coral reef starts on its shore. As the island sinks, the reef grows upward and stays at the surface, or falls behind and dies. Two bars compare how fast the island sinks with how fast coral builds.');
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const s = atollAt(age, mm);
    const w = warmth(age);
    const sinkRate = (islandSink(age + 0.05) - islandSink(age)) / 0.05 / 1000;
    const growRate = mm * w;
    const bar = (y: number, rate: number, color: string, says: string) => [
      svg('rect', { x: 118, y: y - 10, width: Math.max(1, rate * 150).toFixed(1), height: 11, rx: 2, fill: color }),
      words(110, y, says, { anchor: 'end', color }), words(124 + rate * 150, y, `${rate.toFixed(2)} mm a year`),
    ];
    redraw(g,
      words(14, 36, age.toFixed(1), { as: 'figure' }), words(15, 55, 'million years after it left the plume'),
      words(388, 24, `${latAt(age).toFixed(0)}°N`, { anchor: 'end' }),
      words(388, 41, w > 0.8 ? 'warm tropical water' : w > 0.3 ? 'cooler water' : w > 0 ? 'cold for coral' : 'too cold for coral', { anchor: 'end', as: 'note' }),
      words(8, SEA + 18, 'sea level', { as: 'note' }),
      words(CX, 254, NAMES[s.stage], { anchor: 'middle', as: 'title' }),
      ...bar(280, sinkRate, SINKS, 'island sinks'), ...bar(299, growRate, BUILDS, 'coral can build'),
    );
    art.paint();
    f.readout.textContent = `Now the island sinks ${sinkRate.toFixed(2)} mm a year; coral here can build ${growRate.toFixed(2)} mm a year. ${
      s.stage === 'island' ? 'Set how fast coral grows, then play the next 40 million years as the plate carries the island into colder water.'
        : !s.alive ? 'The sea floor sank faster than the coral could build, and the reef slipped into the dark and died. Waves had planed the summit flat, and it goes on sinking.'
          : s.stage === 'atoll' ? 'The last of the volcano has sunk, but the reef kept pace and still breaks the surface around the lagoon.'
            : 'The reef keeps its top at the surface while the rock behind it sinks.'}`;
    if (s.stage === 'atoll' && t.goal === 'atoll') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 3);
  const grow = slider('Coral growth in warm water', 0, 1, 0.05, mm, (v) => `${v.toFixed(2)} mm a year`, (v) => { mm = v; motion.wake(); paint(); }, 'rose');
  const time = slider('Time', 0, 40, 0.1, 0, (v) => `${v.toFixed(1)} million years`, (v) => { age = v; motion.wake(); paint(); }, 'heat');
  f.controls.append(grow.node, player(time, ctx, { seconds: 16 }).node, time.node);
  paint();
  return f.node;
});
