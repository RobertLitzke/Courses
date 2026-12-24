// Lesson 16, Leaning on a note: the velocity curve. How hard a key is struck
// becomes a number from 1 to 127, and a setting decides how: a soft curve
// gives big numbers for gentle playing, a hard one makes you work for them.
// The strike slider is your hand; the dot is the number the synth gets, and
// the bar is what that number does to the brightness of a pluck.
//
// For: seeing that one strike gives three different numbers, depending on the
// curve, and so a dull or a bright note.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { sounder } from '../audio/tone';
import { COL, figure, pills, slider } from './kit';
import { group, LOOK } from './look';
import { bar, ink, rule, run } from './parts';

const W = 400;
const H = 250;
const X0 = 48;
const X1 = 272;
const TOP = 34;
const BOT = 200;
const CURVES = [
  { name: 'Soft', gamma: 0.5 },
  { name: 'Linear', gamma: 1 },
  { name: 'Hard', gamma: 2 },
] as const;
const STRIKES = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1];

/** The article before a strike: a 40%, but an 85%. */
const an = (s: number) => (s >= 0.795 && s < 0.895 ? 'an' : 'a');

/** The velocity, 0 to 1, a strike of `s` gives on a curve. */
export function velocityOf(s: number, gamma: number): number {
  return Math.pow(s, gamma);
}

export const curveFigure = figure(['curves'], (ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let curve = 1;
  let strike = 2;
  const seen = new Set<number>();
  const vel = () => velocityOf(STRIKES[strike], CURVES[curve].gamma);

  // A pluck every half second, as bright and as loud as the velocity says.
  const sound = sounder(ctx, (ac, out) => {
    let next = ac.currentTime + 0.05;
    const nodes: AudioScheduledSourceNode[] = [];
    const timer = setInterval(() => {
      while (next < ac.currentTime + 0.2) {
        const v = vel();
        const osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 220;
        const lp = ac.createBiquadFilter();
        lp.frequency.value = 300 * Math.pow(2, 4 * v);
        const amp = ac.createGain();
        amp.gain.setValueAtTime(0, next);
        amp.gain.linearRampToValueAtTime(0.2 + 0.8 * v, next + 0.004);
        amp.gain.setTargetAtTime(0, next + 0.004, 0.12);
        osc.connect(lp).connect(amp).connect(out);
        osc.start(next);
        osc.stop(next + 0.5);
        nodes.push(osc);
        osc.onended = () => {
          osc.disconnect();
          nodes.splice(nodes.indexOf(osc), 1);
        };
        next += 0.5;
      }
    }, 40);
    return { update: () => {}, stop: () => { clearInterval(timer); for (const n of nodes) n.stop(); } };
  }, 'Hear it');

  const a = axes(LOOK, { x: X0, y: TOP, w: X1 - X0, h: BOT - TOP,
    across: { from: 0, to: 1, marks: [[0, '0'], [0.5, '50%'], [1, '100%']], name: 'how hard you strike' },
    up: { from: 0, to: 127, marks: [1, 32, 64, 96, 127] } });
  const paint = () => {
    const v = vel();
    const s = STRIKES[strike];
    const midi = Math.max(1, Math.round(v * 127));
    const B = { x: 318, w: 40 };
    const deep = LOOK.deep(COL.filter);
    redraw(g,
      group(X0, 14, X1 - X0, 'Velocity sent, 1 to 127', deep),
      group(294, 14, 94, 'Brightness', deep),
      ...a.ground,
      ...CURVES.map((c, i) => ink(run((k) => [a.X(k), a.Y(velocityOf(k, c.gamma) * 127)], 60), i === curve ? COL.filter : LOOK.color.soft, i === curve ? 2.6 : 1.3, i === curve ? '' : '5 4', i === curve ? 1 : 0.7)),
      // The strike goes up to the curve, and across to the number, and on to the note.
      rule(a.X(s), BOT, a.X(s), a.Y(v * 127), COL.ink, 1.4),
      rule(a.X(s), a.Y(v * 127), B.x - 4, a.Y(v * 127), COL.ink, 1.4),
      svg('path', { d: `M${B.x - 9},${(a.Y(v * 127) - 4).toFixed(1)}l5,4l-5,4`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.4 }),
      a.dot(s, v * 127, COL.filter, 5.5),
      LOOK.ink(286, a.Y(v * 127) + (v > 0.85 ? 17 : -7), String(midi), { anchor: 'middle', as: 'title' }),
      bar(B.x, BOT, B.w, BOT - TOP, v, COL.filter),
      rule(B.x - 8, BOT, B.x + B.w + 8, BOT),
      LOOK.soft(B.x + B.w / 2, BOT + 18, v < 0.35 ? 'dull' : v < 0.7 ? 'warm' : 'bright', { anchor: 'middle' }),
    );
    f.readout.textContent =
      curve === 0
        ? `Soft curve: ${an(s)} ${Math.round(s * 100)}% strike already sends ${midi}. Easy to play loud, hard to play quietly.`
        : curve === 1
          ? `Linear: the number follows your hand, ${midi} for ${an(s)} ${Math.round(s * 100)}% strike.`
          : `Hard curve: ${an(s)} ${Math.round(s * 100)}% strike sends only ${midi}. Quiet playing is easy; loud takes a real strike.`;
    seen.add(curve);
    if (seen.size === 3) t.done();
  };
  const sc = pills('Curve', { options: CURVES.map((c) => c.name), value: curve, onInput: (v) => { curve = v; paint(); }, color: 'filter' });
  const ss = slider('Strike', 0, STRIKES.length - 1, 1, strike, (v) => `${Math.round(STRIKES[v] * 100)}%`, (v) => { strike = v; paint(); }, 'filter');
  f.controls.append(sc.node, ss.node, sound.button);
  paint();
  return f.node;
});
