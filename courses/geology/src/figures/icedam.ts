// The ice age floods, F2: an ice dam gives way when the lake behind it is deep
// enough to float it. The painting is in icedam-art.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { FACE, H, paintDam, W, Z } from './icedam-art';
import { figure, frame, player, slider } from './kit';

/** Ice is about nine-tenths as dense as water: a dam floats once the lake is this deep against it. */
export const FLOATS_AT = 917 / 1000;

/** Meters the lake rises a year, about what the Clark Fork could supply. */
const RATE = 13;
/** Seconds the failure takes to play. */
const FAILS_IN = 3.4;

// What it is for: working out that the dam gives way before the lake reaches
// its top, because ice floats: the lake need only be nine-tenths as deep.
export const damFigure = figure(['floated'], (ctx, t) => {
  let ice = 700;
  let years = 0;
  let run = 0;
  let clock = 0;
  const full = () => ice * FLOATS_AT;
  const broke = () => years >= full() / RATE;
  const gone = () => (broke() ? Math.min(1, clock / FAILS_IN) : 0);
  const lake = () => {
    if (!broke()) return years * RATE;
    const u = Math.max(0, Math.min(1, (gone() - 0.12) / 0.86));
    return full() * (1 - u) ** 1.5;
  };
  const art: Stage = stage(W, H, (c) => paintDam(c, art, { ice, lake: lake(), gone: gone(), run }), 0.5);
  art.svg.setAttribute('aria-label', 'A valley cut lengthwise, blocked by a glacier. Behind the ice a lake rises year by year. When the water is about nine-tenths as deep as the ice is thick, the dam lifts off its bed, water rushes underneath, and the dam breaks apart as the lake drains.');
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  const say = () => {
    const [failed, deep, share] = [broke(), Math.round(lake()), Math.round((lake() / ice) * 100)];
    const [top, float] = [Z(ice), Z(full())];
    const parts: (SVGElement | null)[] = [
      words(14, 36, failed && gone() >= 1 ? 'empty' : `${deep} m`, { as: 'figure' }),
      words(15, 54, failed ? (gone() >= 1 ? 'the lake drained in days' : 'and falling: the dam has failed') : 'of water against the ice'),
      words(386, 30, `year ${Math.round(years)}`, { as: 'title', anchor: 'end' }),
    ];
    if (!failed) parts.push(
      svg('path', { d: `M118,${float}H${FACE + 6}`, stroke: '#ffd08a', 'stroke-width': 2, 'stroke-dasharray': '6 4' }),
      words(114, float + 4, `floats at ${Math.round(full())} m`, { anchor: 'end', color: '#ffd9a0' }),
      span(322, top - 7, 322, Z(0)), words(330, (top + Z(0)) / 2 + 4, `ice ${ice} m`),
      deep > 90 ? span(196, Z(lake()), 196, Z(0)) : null,
      deep > 90 ? words(188, (Z(lake()) + Z(0)) / 2 + 4, `${share}% as deep`, { anchor: 'end' }) : null,
    );
    redraw(g, ...parts);
  };
  const paint = () => {
    say();
    art.paint();
    f.readout.textContent = !broke()
      ? `The Clark Fork River keeps running into the valley, but the ice blocks its way out, so the lake rises about ${RATE} m a year. The ice is ${ice} m thick; the lake is ${Math.round(lake())} m deep against it.`
      : `When the lake reached ${Math.round(full())} m, about nine-tenths of the ice’s thickness, the water pressing on the bottom of the dam matched the ice’s weight. The dam lifted, water forced its way underneath, tunnels widened in hours, and the dam broke up. The lake emptied in a few days.`;
    if (broke() && t.goal === 'floated') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => {
    run += dt;
    if (broke() && clock < FAILS_IN) {
      clock += dt;
      say();
      motion.wake();
    }
    art.flow();
  }, 2.5);
  /** Before the dam goes, its clock waits at the start; where nothing moves, it goes straight to the end. */
  const set = () => {
    if (!broke()) clock = 0;
    if (!motion.wake() && broke()) clock = FAILS_IN;
    paint();
  };
  const is = slider('Ice dam thickness', 400, 800, 20, ice, (v) => `${v} m`, (v) => { ice = v; set(); }, 'water');
  const ys = slider('Years', 0, 70, 0.5, 0, (v) => `${v}`, (v) => { years = v; set(); }, 'old');
  f.controls.append(is.node, player(ys, ctx, { seconds: 12 }).node, ys.node);
  paint();
  return f.node;
});
