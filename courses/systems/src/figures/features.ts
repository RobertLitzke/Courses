// Lesson P5, Training and serving from the same facts: a still of the
// offline and online stores fed from one definition, and a timeline where a
// feature is computed some minutes after the time it describes, so a training
// join on the latest value, on event time or on availability time gives a model
// that scores differently offline and in service.

import { svg } from 'didactics/dom';
import { line, polyline, redraw, type P } from 'didactics/draw';
import { board, panel, type Spot, type Way } from './board-art';
import { COL, figure, named, pick, slider } from './kit';
import { deep, LOOK, TONE } from './look';

export type Join = 'latest' | 'event' | 'available';

/** A road segment's average speed over the last 15 minutes, as it was at minute m of an hour (km/h). */
export const speedAt = (m: number) => 48 + 14 * Math.sin(m / 9) - (m > 34 && m < 46 ? 20 * Math.sin(((m - 34) / 12) * Math.PI) : 0);

/** The value a join gives a training example made at minute t, with the pipeline `lag` minutes behind. */
export function joined(join: Join, t: number, lag: number): number {
  if (join === 'latest') return speedAt(60);
  if (join === 'event') return speedAt(t);
  return speedAt(Math.max(0, t - lag));
}

/** What serving sees at minute t: the newest value the pipeline has finished. */
export const served = (t: number, lag: number) => speedAt(Math.max(0, t - lag));

export interface Scores {
  /** Mean error of arrival-time predictions, in minutes: measured offline, and in service. */
  offline: number;
  serving: number;
}

/**
 * Round figures of our own. A model trained on what serving will see scores
 * the same offline and in service, a little worse as the lag grows. A model
 * trained on event-time values learns to trust fresh data it will never get. A
 * model trained on the day's latest value has seen the future: it looks best
 * offline and is worst in service.
 */
export function scores(join: Join, lag: number): Scores {
  const base = 5 + 0.05 * lag;
  if (join === 'available') return { offline: base, serving: base };
  if (join === 'event') return { offline: 5, serving: base + 0.06 * lag };
  return { offline: 3.2, serving: base + 1.5 };
}

const mins = (v: number) => `${v.toFixed(1)} min`;

export const FIGS = {
  'features-stores': () => {
    const s = LOOK.still(400, 372);
    const g = svg('g');
    s.svg.append(g);
    const spots: Spot[] = [
      { id: 'def', kind: 'server', x: 200, y: 34, made: 'model', name: 'Feature definition', sub: 'one, in the registry', words: 'right', windows: [1] },
      { id: 'batch', kind: 'server', x: 66, y: 120, w: 62, name: 'Batch job', sub: 'over history', words: 'right', windows: [1, 1, 1] },
      { id: 'stream', kind: 'server', x: 334, y: 120, w: 62, name: 'Streaming job', sub: 'over new events', words: 'left', windows: [1, 1] },
      { id: 'off', kind: 'store', x: 66, y: 220, w: 62, h: 38, made: 'data', name: 'Offline store', sub: ['every value,', 'with its times'], words: 'right' },
      { id: 'on', kind: 'store', x: 334, y: 220, w: 62, h: 38, made: 'cache', name: 'Online store', sub: ['latest value', 'for each key'], words: 'left' },
      { id: 'train', kind: 'server', x: 66, y: 302, name: 'Training', sub: ['joins at a', 'point in time'], words: 'right', windows: [1, 1] },
      { id: 'serve', kind: 'server', x: 334, y: 302, name: 'Serving', sub: 'in a few ms', words: 'left', windows: [1, 1] },
    ];
    const ways: Way[] = [
      { from: 'def', to: 'batch', via: [[200, 78], [66, 78]], weight: 0.12, color: 'model' },
      { from: 'def', to: 'stream', via: [[200, 78], [334, 78]], weight: 0.12, color: 'model' },
      { from: 'batch', to: 'off', via: [[50, 160], [50, 170]], weight: 0.2, color: 'write' },
      { from: 'stream', to: 'on', via: [[350, 160], [350, 170]], weight: 0.2, color: 'write' },
      { from: 'batch', to: 'on', via: [[84, 158], [326, 158]], weight: 0.04, color: 'write', dashed: true },
      { from: 'stream', to: 'off', via: [[312, 174], [74, 174]], weight: 0.04, color: 'write', dashed: true },
      { from: 'off', to: 'train', weight: 0.2, color: 'data' },
      { from: 'on', to: 'serve', weight: 0.2, color: 'cache' },
    ];
    board(g, spots, ways, LOOK.soft(12, 346, 'Dashed: the batch job also loads slow features online,'), LOOK.soft(12, 362, 'and the stream logs every value offline.'));
    return { node: s.node };
  },

  'features-pit': figure(['matched'], (_ctx, t) => {
    const f = LOOK.frame(400, 260, 5);
    const g = svg('g');
    f.svg.append(g);
    let join: Join = 'latest';
    let lag = 10;
    const T0 = 30; // the training example: a trip requested at 12:30
    const [x0, x1, y0, y1] = [36, 386, 42, 178];
    const X = (m: number) => x0 + (m / 60) * (x1 - x0);
    const Y = (v: number) => y1 - ((v - 10) / 60) * (y1 - y0);
    const paint = () => {
      const parts: SVGElement[] = [LOOK.ink(12, 18, 'Speed on one road, km/h'), LOOK.soft(388, 18, 'average of the last 15 minutes', { anchor: 'end' }), panel(x0, y0, x1 - x0, y1 - y0)];
      for (const m of [0, 15, 30, 45, 60]) parts.push(line(X(m), y1, X(m), y1 + 5, TONE.ink, 1.3), LOOK.soft(X(m), y1 + 18, m === 60 ? '13:00' : `12:${String(m).padStart(2, '0')}`, { anchor: m === 60 ? 'end' : 'middle' }));
      for (const v of [10, 30, 50, 70]) parts.push(line(x0, Y(v), x1, Y(v), TONE.ink, 0.8, { opacity: 0.16 }), LOOK.soft(x0 - 6, Y(v) + 4, `${v}`, { anchor: 'end' }));
      parts.push(line(x0, y1, x1, y1, TONE.ink, 1.3));
      const ev: P[] = [];
      const av: P[] = [];
      for (let m = 0; m <= 60; m += 0.5) {
        ev.push([X(m), Y(speedAt(m))]);
        av.push([X(m), Y(served(m, lag))]);
      }
      parts.push(polyline(ev, COL.clock, 2.6), polyline(av, COL.cache, 2.6, { 'stroke-dasharray': '6 4' }));
      parts.push(line(X(T0), y0 - 6, X(T0), y1, COL.request, 1.6), LOOK.ink(X(T0) + 6, y0 - 6, 'trip requested', { color: deep('request') }));
      // What serving had, and what the join gives training.
      const sv = served(T0, lag);
      const jv = joined(join, T0, lag);
      const jx = join === 'latest' ? 60 : join === 'event' ? T0 : Math.max(0, T0 - lag);
      const same = Math.abs(jv - sv) < 0.5;
      // The gap between the two, as a step: across to the trip, then up or down to what serving had.
      parts.push(svg('path', { d: `M${X(jx)},${Y(jv)}H${X(T0)}V${Y(sv)}`, fill: 'none', stroke: same ? COL.good : COL.error, 'stroke-width': 2, 'stroke-dasharray': '3 3' }));
      parts.push(
        svg('circle', { cx: X(T0), cy: Y(sv), r: 8, fill: '#ffffff', stroke: COL.cache, 'stroke-width': 3 }),
        svg('circle', { cx: X(jx), cy: Y(jv), r: 5, fill: same ? COL.good : COL.error, stroke: '#ffffff', 'stroke-width': 1.4 }));
      const k = 216;
      parts.push(
        line(12, k - 4, 32, k - 4, COL.clock, 2.6), LOOK.soft(40, k, 'the value for each moment (event time)'),
        line(12, k + 12, 32, k + 12, COL.cache, 2.6, { 'stroke-dasharray': '6 4' }), LOOK.soft(40, k + 16, `what serving has, ${lag} min later (availability time)`),
        svg('circle', { cx: 22, cy: k + 30, r: 5, fill: same ? COL.good : COL.error }), LOOK.soft(40, k + 34, 'training was given'),
        svg('circle', { cx: 184, cy: k + 30, r: 6, fill: '#ffffff', stroke: COL.cache, 'stroke-width': 3 }), LOOK.soft(198, k + 34, 'serving had, at 12:30'));
      redraw(g, ...parts);
      const s = scores(join, lag);
      f.readout.textContent = [
        `Training was given ${jv.toFixed(0)} km/h for the 12:30 trip; serving had ${sv.toFixed(0)} km/h.`,
        `Arrival-time error measured offline: ${mins(s.offline)}. In service: ${mins(s.serving)}.`,
        join === 'latest' ? 'The day\'s latest value includes the future, so the offline score is too good to be true.' : join === 'event' ? 'The value about 12:30 did not exist until later, so the model trusts fresh data it never gets.' : 'Training sees exactly what serving saw, so the offline score predicts the real one.',
      ].join(' ');
      if (join === 'available' && lag >= 5) t.done();
    };
    const j = named(pick(['Latest value', 'As of event time', 'As of availability time'], 0, (i) => { join = (['latest', 'event', 'available'] as const)[i]; paint(); }), 'Training join:');
    const l = slider('Pipeline lag', { min: 0, max: 20, step: 1, value: lag, show: (v) => `${v} min`, onInput: (v) => { lag = v; paint(); }, color: 'clock' });
    f.controls.append(j.node, l.node);
    paint();
    return f.node;
  }),
};
