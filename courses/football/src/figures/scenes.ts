// The plays of the first lessons that are drawn on a tilted field instead of
// the flat board, each with the one thing to watch written over it: how many
// men are behind the runner and how far he gets (guards back), and how far
// the halfback is from the receiver (Dorais to Rockne).

import { svg } from 'didactics/dom';
import { playScene, tiltedScene, type Moment, type Scene } from 'playboard/tilt';
import type { FigureContext } from 'didactics/figure';
import type { Play } from 'playboard/play';
import { CREAM, span, words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';
import { wedgeScene } from './wedge-scene';

const plate = (x: number, y: number, w: number, h: number) => svg('rect', { x, y, width: w, height: h, rx: 7, fill: '#141a26', opacity: 0.62 });

const PUSHERS = ['LE', 'RE', 'QB', 'FB', 'LH'];

function guardsBack(play: Play): Scene {
  // How close behind the runner a teammate has to be to be pushing him or pushing someone who is.
  const pushing = (m: Moment) => {
    if (m.play.result === play.variants?.[1].result || m.t < 1.2) return [];
    const [rx, ry] = m.pos.get('RG')!;
    if (m.t >= 1.5) return PUSHERS;
    return PUSHERS.filter((id) => { const [x, y] = m.pos.get(id)!; return y < ry && Math.hypot(x - rx, y - ry) < 3.4; });
  };
  return tiltedScene(play, COL, {
    view: [-9.4, 9.4, -7, 8.2], h: 326, top: 34, far: 0.92, trace: ['RG'], ring: false, disc: 1.2,
    under: (m) => {
      const [rx, ry] = m.pos.get('RG')!;
      const to = m.view.at(rx, ry);
      return pushing(m).flatMap((id) => {
        const [x, y] = m.view.at(...m.pos.get(id)!);
        return [svg('line', { x1: x, y1: y, x2: to[0], y2: to[1], stroke: COL.ball, 'stroke-width': 10, 'stroke-linecap': 'round', opacity: 0.6 }), svg('ellipse', { cx: x, cy: y + 1, rx: 14, ry: 12.5, fill: COL.ball, opacity: 0.75 })];
      });
    },
    notes: (m) => {
      const n = pushing(m).length;
      const gain = Math.max(0, m.pos.get('RG')![1] + 0.6);
      const push = m.play.result === play.variants?.[0].result;
      return [
        words(392, m.view.at(0, play.toGain!)[1] - 5, push ? 'first down' : 'five yards (now ten for a first down)', { as: 'note', anchor: 'end', color: COL.first }),
        plate(6, 5, 128, 56),
        words(16, 34, `${gain.toFixed(1)} yd`, { as: 'figure', edge: 'none' }),
        words(16, 53, n ? `${n} men pushing` : push ? 'gained' : 'nobody may push', { edge: 'none', color: n ? COL.ball : CREAM }),
      ];
    },
  });
}

function dorais(play: Play): Scene {
  return tiltedScene(play, COL, {
    view: [-15.5, 15.5, -10.5, 33], h: 334, far: 0.84, disc: 1.08, trace: ['LE', 'LH', 'HL'],
    notes: (m) => {
      const [a, b] = [m.pos.get('LE')!, m.pos.get('HL')!];
      const [p, q] = [m.view.at(...a), m.view.at(...b)];
      const out: SVGElement[] = [words(10, m.view.at(0, play.goal!)[1] - 5, 'goal line', { as: 'note' })];
      const named = (id: string, text: string) => {
        const [x, y] = m.view.at(...m.pos.get(id)!);
        out.push(words(x - 14, y + 4, text, { anchor: 'end' }));
      };
      if (m.t < 1.2) {
        named('LE', 'Rockne');
        const [x, y] = m.view.at(...m.pos.get('QB')!);
        out.push(words(x, y + 25, 'Dorais', { anchor: 'middle' }));
      } else if (m.holder !== 'LH' && !(m.t > 1.9 && m.play.ball[1].to === 'LH')) {
        // How far the halfback is, and which side of Rockne: in front of him he can cover a deep throw, behind he cannot.
        const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const deeper = b[1] - a[1];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const cut = 11 / Math.max(len, 1);
        if (len > 30) out.push(span(p[0] + (q[0] - p[0]) * cut, p[1] + (q[1] - p[1]) * cut, q[0] - (q[0] - p[0]) * cut, q[1] - (q[1] - p[1]) * cut, '#ffffff'));
        out.push(plate(252, 42, 142, 54), words(262, 70, `${gap.toFixed(0)} yd`, { as: 'figure', edge: 'none' }),
          words(262, 88, deeper > 3 ? 'halfback still deeper' : deeper < -1 ? 'halfback behind him' : 'halfback stepping in', { edge: 'none', color: deeper > 3 ? '#ffb3a6' : COL.ball }));
      }
      return out;
    },
  });
}

export const SCENES: Readonly<Record<string, (play: Play, ctx: FigureContext) => Scene>> = {
  'flying-wedge': wedgeScene,
  'guards-back': guardsBack,
  'dorais-rockne': dorais,
  // The race is between Hutson and the halfback, wherever the ball goes.
  hutson: (play) => playScene(play, COL, { watch: ['LE', 'HL'] }),
};
