// Branch lesson O6, Crumbs of sound: the sample drawn across the figure, with
// the stretch the grains come from shaded and one second's grains drawn as
// humps along a timeline below. Play it: the grains are scheduled live, so
// every knob is heard as it is turned.
//
// For: seeing the three choices a grains engine makes: where in the sample the
// grains come from, how long each one is, and how many overlap.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { grainSettings, scheduleGrains } from '../audio/grains';
import { sounder } from '../audio/tone';
import { SAMPLE_RATE, SAMPLE_SECONDS, sampleData } from '../core/sample';
import { COL, figure, slider } from './kit';
import { group, LIT, LOOK, scope } from './look';

const W = 400;
const H = 266;
const X0 = 18;
const X1 = 382;
const WAVE_Y = 76;
const LANE_Y = 232;

export const grainsFigure = figure(['grains-cloud'], (ctx, t) => {
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  const k = { wave: 0.5, timbre: 0.6, shape: 0.2 };
  const sizes = new Set<string>();
  const data = sampleData();
  // The sample's outline: the biggest swing in each column.
  const COLS = 180;
  const outline = Array.from({ length: COLS }, (_, c) => {
    let m = 0;
    const a = Math.floor((c / COLS) * data.length);
    const b = Math.floor(((c + 1) / COLS) * data.length);
    for (let i = a; i < b; i++) m = Math.max(m, Math.abs(data[i]));
    return m;
  });

  const sound = sounder(ctx, (ac, out) => {
    const buffer = ac.createBuffer(1, data.length, SAMPLE_RATE);
    buffer.getChannelData(0).set(data);
    const level = ac.createGain();
    level.gain.value = 1.4;
    level.connect(out);
    let until = ac.currentTime + 0.05;
    let seed = 1;
    // Schedule a little ahead, every tenth of a second, with the knobs as they are now.
    const tick = () => {
      const now = ac.currentTime;
      if (until < now) until = now + 0.02;
      const to = now + 0.25;
      scheduleGrains(ac, buffer, level, until, to, grainSettings(k.wave, k.timbre, k.shape, 1), seed++);
      until = to;
    };
    tick();
    const timer = setInterval(tick, 100);
    return { update: () => {}, stop: () => clearInterval(timer) };
  }, 'Play');

  const paint = () => {
    const gs = grainSettings(k.wave, k.timbre, k.shape, 1);
    const x = (sec: number) => X0 + (sec / SAMPLE_SECONDS) * (X1 - X0);
    const centre = k.wave * SAMPLE_SECONDS * 0.85;
    const from = Math.max(0, centre - gs.scatter);
    const to = Math.min(SAMPLE_SECONDS, centre + gs.scatter + gs.size);
    const cw = (X1 - X0) / COLS;
    // One second of grains, drawn on a timeline: each a hump as long as the grain.
    const lane: SVGElement[] = [];
    let seed = 5;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let tt = 0, n = 0; tt < 1 && n < 200; tt += (1 / gs.density) * (0.7 + 0.6 * rnd()), n++) {
      const w = Math.max(1.5, gs.size * (X1 - X0));
      const x0 = X0 + tt * (X1 - X0);
      const d = `M${x0.toFixed(1)},${LANE_Y}C${(x0 + w * 0.3).toFixed(1)},${LANE_Y} ${(x0 + w * 0.3).toFixed(1)},${LANE_Y - 46} ${(x0 + w / 2).toFixed(1)},${LANE_Y - 46}S${(x0 + w * 0.7).toFixed(1)},${LANE_Y} ${(x0 + w).toFixed(1)},${LANE_Y}`;
      lane.push(svg('path', { d, fill: LIT.harmonic, 'fill-opacity': 0.2, stroke: LIT.harmonic, 'stroke-width': 1.2 }));
    }
    redraw(g,
      group(X0, 14, X1 - X0, 'The sample', '#176f80'),
      scope(X0, 31, X1 - X0, 90, [
        ...outline.map((m, c) => {
          const px = X0 + c * cw;
          const on = px + cw >= x(from) && px <= x(to);
          return svg('rect', { x: px.toFixed(1), y: (WAVE_Y - m * 40).toFixed(1), width: Math.max(1, cw - 0.4).toFixed(1), height: Math.max(0.8, m * 80).toFixed(1), fill: LIT.wave, opacity: on ? 1 : 0.42 });
        }),
        svg('rect', { x: x(from).toFixed(1), y: 31, width: Math.max(2, x(to) - x(from)).toFixed(1), height: 90, fill: LIT.filter, 'fill-opacity': 0.26, stroke: LIT.filter, 'stroke-width': 1.3 }),
      ]),
      LOOK.soft(X0, 138, '0 s'),
      LOOK.ink(Math.max(X0 + 100, Math.min(X1 - 100, (x(from) + x(to)) / 2)), 138, 'grains come from here', { anchor: 'middle', color: LOOK.deep(COL.filter) }),
      LOOK.soft(X1, 138, `${SAMPLE_SECONDS.toFixed(1)} s`, { anchor: 'end' }),
      group(X0, 160, X1 - X0, 'One second of grains', '#a8480c'),
      scope(X0, 177, X1 - X0, LANE_Y - 177 + 5, lane),
      LOOK.soft(X0, LANE_Y + 23, '0 s'),
      LOOK.soft((X0 + X1) / 2, LANE_Y + 23, 'each hump is one grain, fading in and out', { anchor: 'middle' }),
      LOOK.soft(X1, LANE_Y + 23, '1 s', { anchor: 'end' }),
    );
    const ms = Math.round(gs.size * 1000);
    f.readout.textContent = `${Math.round(gs.density)} grains a second, each ${ms} ms long, ${gs.scatter > 0.01 ? `scattered over ${Math.round(gs.scatter * 2000)} ms of the sample` : 'all from one spot'}. ` +
      (ms < 30 ? 'Grains this short are heard as texture, a buzz or a fizz, not as bits of the voice.' : ms > 100 ? 'Grains this long are heard as little pieces of the voice.' : 'In between: a smeared, frozen version of the voice.');
    sound.update();
    sizes.add(ms < 30 ? 'short' : ms > 100 ? 'long' : 'mid');
    if (sizes.has('short') && sizes.has('long')) t.done();
  };
  const sw = slider('Wave', 0, 10, 1, 5, (v) => `${v * 10}%`, (v) => { k.wave = v / 10; paint(); }, 'wave');
  const st = slider('Timbre', 0, 10, 1, 6, (v) => `${v * 10}%`, (v) => { k.timbre = v / 10; paint(); }, 'harmonic');
  const ss = slider('Shape', 0, 10, 1, 2, (v) => `${v * 10}%`, (v) => { k.shape = v / 10; paint(); }, 'second');
  f.controls.append(sw.node, st.node, ss.node, sound.button);
  paint();
  return f.node;
});
