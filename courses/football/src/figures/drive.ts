// The last drive of the Ice Bowl as a drive chart: the field across, from the
// Packers' 30 to the goal line, and a row for each play, drawn from where it
// began to where it ended. The reader sees how far each gained, who carried
// it, and how the runs and the clock ran short together near the goal line.
// The words for each stage are the block's own events, from the lesson file.

import { svg } from 'didactics/dom';
import { figure, frame, player, slider, type Options } from 'didactics/figure';
import { redraw } from 'didactics/draw';
import { DUSK, sheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';

/** Each play: which of the block's events it belongs to, who had it, how, and the yards gained. */
export const DRIVE: { stage: number; who: string; pass?: boolean; gain: number }[] = [
  { stage: 0, who: 'Anderson', pass: true, gain: 6 },
  { stage: 0, who: 'Mercein', gain: 7 },
  { stage: 1, who: 'Dowler', pass: true, gain: 13 },
  { stage: 1, who: 'Anderson', gain: -9 },
  { stage: 2, who: 'Anderson', pass: true, gain: 12 },
  { stage: 2, who: 'Anderson', pass: true, gain: 9 },
  { stage: 3, who: 'Mercein', pass: true, gain: 19 },
  { stage: 4, who: 'Mercein', gain: 8 },
  { stage: 5, who: 'Anderson', gain: 2 },
  { stage: 5, who: 'Anderson', gain: 0 },
  { stage: 5, who: 'Anderson', gain: 0 },
  { stage: 7, who: 'Starr', gain: 1 },
];
export const FROM = 32;

interface Event { label: string; text?: string; when?: string }
interface DriveOptions extends Options { events: Event[] }

const [W, H] = [400, 306];
const [L, R, TOP, ROW] = [122, 372, 34, 20.5];
const fx = (yd: number) => L + ((yd - 30) / 70) * (R - L);
const PASS = '#ffffff';

export const driveFigure = figure<DriveOptions>(['end'], (ctx, t, o) => {
  const events = o?.events ?? [];
  const art = sheet(W, H, ...DUSK);
  const bottom = TOP + DRIVE.length * ROW + 2;
  const chalk = (yd: number, color: string, width: number, opacity = 1) => svg('line', { x1: fx(yd), x2: fx(yd), y1: TOP - 4, y2: bottom, stroke: color, 'stroke-width': width, opacity });
  const name = (yd: number) => (yd === 100 ? 'goal' : String(yd <= 50 ? yd : 100 - yd));
  art.svg.append(
    svg('rect', { x: L, y: TOP - 4, width: R - L, height: bottom - TOP + 4, fill: '#4c7350' }),
    svg('rect', { x: R, y: TOP - 4, width: W - R, height: bottom - TOP + 4, fill: '#2d4a86' }),
    ...[40, 50, 60, 70, 80, 90].map((yd) => chalk(yd, COL.chalk, 1, 0.3)),
    chalk(100, COL.chalk, 3),
    ...[40, 50, 60, 70, 80, 90, 100].map((yd) => words(fx(yd), bottom + 15, name(yd), { as: 'note', anchor: 'middle', edge: 'none', color: '#d9cce0' })),
    svg('line', { x1: 124, x2: 146, y1: 17, y2: 17, stroke: PASS, 'stroke-width': 3, 'stroke-dasharray': '5 4' }), words(152, 21, 'pass', { as: 'note', edge: 'none' }),
    svg('line', { x1: 196, x2: 218, y1: 17, y2: 17, stroke: COL.ball, 'stroke-width': 3 }), words(224, 21, 'run', { as: 'note', edge: 'none' }),
    words(12, 21, 'time left', { as: 'note', edge: 'none', color: '#d9cce0' }),
  );
  const g = svg('g');
  art.svg.append(g);
  const f = frame({ drawing: art.node, lines: 4 });
  const draw = (stage: number) => {
    const parts: SVGElement[] = [];
    let at = FROM;
    DRIVE.forEach((p, i) => {
      const from = at;
      at += p.gain;
      if (p.stage > stage) return;
      const y = TOP + i * ROW + ROW / 2 + 1;
      const now = p.stage === stage;
      const color = p.pass ? PASS : COL.ball;
      const [x0, x1] = [fx(from), fx(at)];
      const dir = Math.sign(p.gain);
      const first = DRIVE.findIndex((q) => q.stage === p.stage) === i;
      if (now) parts.push(svg('rect', { x: 0, y: y - ROW / 2, width: W, height: ROW, fill: '#ffffff', opacity: 0.13 }));
      if (first && events[p.stage]?.when) parts.push(words(12, y + 4.5, events[p.stage].when!, { as: 'title', edge: 'none' }));
      parts.push(
        words(L - 8, y + 4.5, p.who, { as: now ? 'name' : 'note', anchor: 'end', edge: 'none' }),
        svg('circle', { cx: x0, cy: y, r: 2.8, fill: color }),
      );
      if (Math.abs(p.gain) > 2) parts.push(
        svg('line', { x1: x0, x2: x1 - dir * 5, y1: y, y2: y, stroke: color, 'stroke-width': 3, 'stroke-dasharray': p.pass ? '5 4' : 'none' }),
        svg('path', { d: `M${x1} ${y}l${-dir * 8} -5v10z`, fill: color }));
      else if (p.gain) parts.push(svg('circle', { cx: x1, cy: y, r: 3.4, fill: color, stroke: '#1f2433' }));
      // The yards, past the arrow's end, or before its start where the goal line is in the way.
      const left = p.gain < 0 || at > 88;
      parts.push(words(left ? Math.min(x0, x1) - 8 : x1 + 6, y + 4.5, p.gain > 0 ? `+${p.gain}` : p.gain < 0 ? `−${-p.gain}` : '0', { anchor: left ? 'end' : 'start' }));
    });
    // The last timeout is a stage with no play of its own: the clock says it.
    if (stage === 6) parts.push(svg('rect', { x: 0, y: TOP + 11 * ROW + 1, width: W, height: ROW, fill: '#ffffff', opacity: 0.13 }), words(12, TOP + 11 * ROW + ROW / 2 + 5.5, events[6]?.when ?? '', { as: 'title', edge: 'none' }), words(fx(97), TOP + 11 * ROW + ROW / 2 + 5.5, 'last timeout, third and goal', { anchor: 'end' }));
    if (stage === 7) parts.push(words(fx(88), TOP + 11 * ROW + ROW / 2 + 5.5, 'touchdown', { anchor: 'end', color: COL.first }));
    redraw(g, ...parts);
    const e = events[stage];
    if (e) f.readout.textContent = `${e.label}. ${e.text ?? ''}`;
    if (stage === events.length - 1) t.done();
  };
  const s = slider('The drive', { min: 0, max: Math.max(1, events.length - 1), step: 1, value: 0, show: (v) => events[v]?.when ?? `${v + 1} of ${events.length}`, onInput: draw, color: COL.ball });
  const play = player(s, ctx, { seconds: 22 });
  f.controls.append(play.node, s.node);
  draw(0);
  return f.node;
});
