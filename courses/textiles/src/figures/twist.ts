// Lesson 1: why twist holds a yarn together. A yarn hangs from a hook with a
// weight on it. With no twist its fibres lie side by side and slide apart;
// twist makes them spiral, the load squeezes them together, and friction
// holds. Too much twist turns the fibres across the yarn, so less of their
// strength lies along it, and a slack single yarn snarls back on itself. Two
// singles plied the other way balance each other and do not snarl.
// A marquee and a playground: the reader should be able to find for themselves
// that a yarn needs enough twist to grip but not so much that it snarls. The
// painting is in twist-art.ts.
// Goal 'holds': a single yarn that holds the weight and does not snarl.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, pills } from 'didactics/figure';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage } from '../../../../models/diagram-art/src/stage';
import { COL, figure, slider } from './kit';
import { LIT, LOOK, stitch } from './look';
import { ground, H, hanging, slack, W, WOOL, X } from './twist-art';

/** The weight, as a share of the best yarn's strength. */
export const LOAD = 0.6;
/** Above this twist (turns per cm) a slack single yarn snarls. */
export const SNARL = 9;

/** A yarn's strength, as a share of the best it can be, at `t` turns per cm. Plied: two singles, so nearly twice as strong. */
export function strength(t: number, plied = false): number {
  const grip = 1 - Math.exp(-t / 2.5);
  const tilt = t <= 7 ? 1 : Math.max(0, 1 - (t - 7) * 0.06);
  return grip * tilt * (plied ? 1.8 : 1);
}

/** What happens to the yarn: it holds, it holds but snarls when slack, or it pulls apart. */
export function outcome(t: number, plied = false): 'holds' | 'snarls' | 'parts' {
  if (strength(t, plied) < LOAD) return 'parts';
  return !plied && t > SNARL ? 'snarls' : 'holds';
}

const NAMES = { holds: 'It holds', snarls: 'It holds, but snarls', parts: 'It pulls apart' } as const;

export const twistFigure = figure(['holds'], (_ctx, t) => {
  let twist = 0;
  let dir: 'Z' | 'S' = 'Z';
  let plied = false;
  /** How far the halves of a parted yarn have dropped, as drawn. */
  let gap = 26;
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', ground);
    hanging(c, twist, dir, plied, gap);
    slack(c, 312, 234, dir, plied, outcome(twist, plied) === 'snarls' || (!plied && twist > SNARL) ? 1 + Math.min(2, Math.round((twist - SNARL) * 0.5)) : 0);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  /** The least and most twist tried so far, single and plied: the chart is drawn only as far as the reader has been. */
  const seen = { single: [0, 0], plied: null as [number, number] | null };
  const a = axes(LOOK, { x: 244, y: 68, w: 140, h: 92, dusk: true, across: { from: 0, to: 15, marks: [0, 5, 10, 15], name: 'turns per cm' }, up: { from: 0, to: 1.8, marks: [] } });

  const draw = () => {
    const s = strength(twist, plied);
    const what = outcome(twist, plied);
    const curve = (range: readonly number[], ply: boolean, on: boolean) => {
      const n = Math.max(1, Math.round((range[1] - range[0]) * 4));
      return a.curve(Array.from({ length: n + 1 }, (_, i) => { const v = range[0] + ((range[1] - range[0]) * i) / n; return [v, strength(v, ply)] as const; }), ply ? LIT.yarn : WOOL, on ? 2.6 : 1.6);
    };
    redraw(g,
      LOOK.cream(12, 22, NAMES[what], { as: 'title' }),
      LOOK.cream(X, 280 + gap, 'weight', { anchor: 'middle', edge: '#3a4054' }),
      ...(what === 'parts' ? [LOOK.pale(X + 34, 146 + gap / 2, twist < 5 ? 'fibers slide' : 'fibers run too', {}), LOOK.pale(X + 34, 160 + gap / 2, twist < 5 ? 'past each other' : 'far across', {})] : []),
      LOOK.cream(244, 22, 'Its strength', { as: 'title' }), LOOK.pale(244, 38, 'against the weight'),
      ...a.ground,
      stitch([[a.X(0), a.Y(LOAD)], [a.X(15), a.Y(LOAD)]], LOOK.color.cream), LOOK.cream(366, a.Y(LOAD) + 15, 'the weight', { anchor: 'end' }),
      curve(seen.single, false, !plied), ...(seen.plied ? [curve(seen.plied, true, plied)] : []),
      a.dot(twist, s, COL.you, 5.6),
      LOOK.cream(244, 220, 'A slack length', { as: 'title' }),
      LOOK.cream(312, 336, twist > SNARL && !plied ? 'snarls on itself' : 'hangs straight', { anchor: 'middle' }),
      LOOK.pale(12, 336, plied ? `two ${dir} singles plied ${dir === 'Z' ? 'S' : 'Z'}` : twist ? `fibers slant like the middle of ${dir === 'Z' ? 'a Z' : 'an S'}` : 'fibers side by side'),
    );
    art.paint();
  };
  let [from, to] = [26, 26];
  const drop = glide((k) => { gap = from + (to - from) * k; draw(); }, 0.35);

  const paint = () => {
    const what = outcome(twist, plied);
    if (plied) seen.plied = seen.plied ? [Math.min(seen.plied[0], twist), Math.max(seen.plied[1], twist)] : [twist, twist];
    else seen.single = [Math.min(seen.single[0], twist), Math.max(seen.single[1], twist)];
    const land = what === 'parts' ? 26 : 0;
    if (land !== to) { [from, to] = [gap, land]; drop(); }
    else draw();
    const turns = `${twist} ${twist === 1 ? 'turn' : 'turns'} per centimeter`;
    f.readout.textContent = twist === 0
      ? 'No twist: the fibers lie side by side, nothing presses them together, and they slide past each other as soon as the weight pulls.'
      : what === 'parts' && twist < 5
        ? `${turns}: the fibers spiral a little, but the weight does not squeeze them together hard enough for friction to hold. They slide apart.`
        : what === 'parts'
          ? `${turns}: the fibers now run so far across the yarn that little of their strength lies along it. The yarn is weaker than at a moderate twist and parts.`
          : what === 'snarls'
            ? `${turns}: it holds the weight, but a slack length snarls back on itself, because the twisted fibers pull to untwist. Plying two of these the other way would balance them.`
            : plied
              ? `Two ${dir} singles plied ${dir === 'Z' ? 'S' : 'Z'}: each single tries to untwist and the ply twists them back, so the pair is balanced, about twice as strong, and lies straight when slack.`
              : `${turns}: the load pulls the spiraling fibers inward against each other, and friction stops them sliding. The yarn holds and lies straight when slack.`;
    if (!plied && what === 'holds') t.done();
  };

  const turns = slider('Twist', { min: 0, max: 15, step: 0.5, value: 0, show: (v) => `${v} per cm`, onInput: (v) => { twist = v; paint(); }, color: 'yarn' });
  const way = pills('Spun', { options: ['Z twist', 'S twist'], value: 0, color: COL.fibre, onInput: (i) => { dir = i === 0 ? 'Z' : 'S'; paint(); } });
  const ply = pills('Yarn', { options: ['Single', 'Two plied together'], value: 0, color: COL.yarn, onInput: (i) => { plied = i === 1; paint(); } });
  f.controls.append(turns.node, way.node, ply.node);
  paint();
  return f.node;
});
