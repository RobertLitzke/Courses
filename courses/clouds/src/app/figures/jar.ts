// A sealed jar of air, cooled. What the reader should work out is that the
// water in the jar does not change; the room for it shrinks as the air cools,
// and where the two lines meet the jar fogs. Guess first, on the chart.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { dewPointOf, roomFor } from '../../core/air';
import { COL, figure, lock, lockIn, placeable, slider } from './kit';
import { INK, LOOK, bands, blend, type Pt } from './look';

export const jarFigure = figure(['fog'], (ctx, t) => {
  const [W, H] = [400, 288];
  const f = LOOK.frame(W, H, 4);
  let tempC = 25;
  let water = 12;
  const chart = axes(LOOK, { x: 196, y: 40, w: 186, h: 206, across: { from: 0, to: 30, marks: [[0, '0°'], [10, '10°'], [20, '20°'], [30, '30°']], name: 'temperature, °C' }, up: { from: 0, to: 32, marks: [[0, '0'], [10, '10'], [20, '20'], [30, '30']] } });
  const [teal, violet, red] = [LOOK.deep(COL.dew), LOOK.deep(COL.env), LOOK.deep(COL.red)];
  const room = Array.from({ length: 61 }, (_, i): Pt => [i / 2, roomFor(i / 2)]);

  // The jar: vapor jostling in it, and droplets once it fogs.
  const [JX, JY, JW, JH] = [22, 54, 126, 186];
  const rng = makeRng(17);
  const molecules = Array.from({ length: 96 }, () => ({ x: JX + 8 + rng() * (JW - 16), y: JY + 14 + rng() * (JH - 22), a: rng() * 6.3, node: svg('circle', { r: 2.2, fill: COL.dew }) }));
  const drops = Array.from({ length: 80 }, () => svg('circle', { cx: (JX + 8 + rng() * (JW - 16)).toFixed(1), cy: (JY + 14 + rng() * (JH - 22)).toFixed(1), r: (2.4 + rng() * 2.6).toFixed(1), fill: '#ffffff', stroke: COL.dew, 'stroke-width': 1.1 }));
  const glass = blend([0, 0, 1, 1], [[0, '#ffffff', 0.75], [0.5, '#e4ecfa', 0.4], [1, '#c3cfec', 0.6]]);
  const steel = blend([0, 0, 1, 0], [[0, '#c9bedd'], [0.4, '#a294c4'], [1, '#5f5287']]);
  const mist = svg('rect', { x: JX + 3, y: JY + 3, width: JW - 6, height: JH - 6, rx: 16, fill: '#ffffff', opacity: 0 });
  const [live, mark, tag] = [svg('g'), svg('g'), svg('g')];
  f.svg.append(
    bands(W, H), glass.node, steel.node,
    svg('ellipse', { cx: JX + JW / 2, cy: JY + JH + 3, rx: JW / 2, ry: 5, fill: '#7d6ca6', opacity: 0.35 }),
    svg('rect', { x: JX, y: JY, width: JW, height: JH, rx: 18, fill: glass.fill, stroke: '#7f8fc0', 'stroke-width': 2.2 }), mist,
    ...drops, ...molecules.map((m) => m.node),
    svg('path', { d: `M${JX + 11},${JY + 26}V${JY + JH - 40}`, stroke: '#ffffff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.8 }),
    svg('rect', { x: JX + 12, y: JY - 15, width: JW - 24, height: 18, rx: 4, fill: steel.fill, stroke: INK.ink, 'stroke-width': 1.2 }),
    tag, ...chart.ground, LOOK.ink(168, 18, 'grams in a cubic meter'), chart.curve(room, COL.env, 2.8), LOOK.ink(chart.X(0) + 5, chart.Y(22), 'room for vapor', { color: violet }), live, mark);

  // First the reader marks the temperature where they expect the jar to fog;
  // the dew point stays hidden until it has. `guessC` is null once they are
  // just playing with the water.
  let guessC: number | null = 22;
  let marked = false;
  let seen = false;
  const state = () => { const r = roomFor(tempC); return { room: r, vapor: Math.min(water, r), droplets: Math.max(0, water - r), dew: dewPointOf(water) }; };
  const scatter = () => molecules.forEach((m) => { m.node.setAttribute('cx', m.x.toFixed(1)); m.node.setAttribute('cy', m.y.toFixed(1)); });
  const paint = () => {
    const s = state();
    const [x, y] = [chart.X(tempC), chart.Y(water)];
    if (s.droplets > 0) seen = true;
    molecules.forEach((m, i) => m.node.setAttribute('opacity', i < Math.round(s.vapor * 3) ? '1' : '0'));
    drops.forEach((d, i) => d.setAttribute('opacity', i < Math.min(drops.length, Math.round(s.droplets * 12)) ? '1' : '0'));
    mist.setAttribute('opacity', Math.min(0.8, s.droplets / 4).toFixed(2));
    redraw(tag, LOOK.ink(JX + JW / 2, JY + JH + 25, s.droplets > 0 ? 'vapor and droplets' : 'vapor only: clear', { anchor: 'middle' }));
    redraw(live,
      line(chart.X(0), y, chart.X(30), y, COL.dew, 2.8), LOOK.ink(chart.X(30) - 2, y + 16, `in the jar: ${water} g`, { anchor: 'end', color: teal }),
      ...(seen ? [line(chart.X(s.dew), y, chart.X(s.dew), chart.Y(0), teal, 1.6, { 'stroke-dasharray': '4 4' }), LOOK.ink(chart.X(s.dew) + 6, chart.Y(0) - 7, 'dew point', { color: teal }), chart.dot(s.dew, water, COL.dew, 5)] : []),
      line(x, chart.Y(0), x, chart.Y(32), INK.ink, 1.8), chart.dot(tempC, s.room, COL.env, 5), svg('path', { d: `M${x},${chart.Y(0)}l-6,9h12Z`, fill: INK.ink }),
    );
    if (guessC == null) redraw(mark);
    else {
      const gx = chart.X(guessC);
      redraw(mark, line(gx, 32, gx, chart.Y(0), red, 2.4, { 'stroke-dasharray': marked ? '3 4' : '' }), svg('circle', { cx: gx, cy: 32, r: marked ? 4.5 : 8, fill: red, stroke: '#ffffff', 'stroke-width': 1.6 }),
        LOOK.ink(gx + (guessC > 15 ? -13 : 13), 36, `your guess: ${guessC} °C`, { color: red, anchor: guessC > 15 ? 'end' : 'start' }),
        ...(marked ? [] : [svg('rect', { x: gx - 18, y: 14, width: 36, height: chart.Y(0) - 14, fill: 'transparent' })]));
    }
    if (guessC != null && !marked) f.readout.textContent = `The jar is at ${tempC} °C with ${water} g of water in each cubic meter, all of it vapor. At what temperature will it start to fog? Drag the red line there on the chart, then mark it.`;
    else if (guessC != null && s.droplets > 0) {
      const off = guessC - s.dew;
      f.readout.textContent = `The jar fogged at ${s.dew.toFixed(1)} °C, its dew point, where the water line meets the curve. ${Math.abs(off) <= 1 ? 'Your guess was right.' : `Your guess was ${Math.abs(off).toFixed(0)}° too ${off > 0 ? 'warm' : 'cold'}.`}`;
    } else f.readout.textContent = s.droplets > 0
      ? `At ${tempC} °C there is room for only ${s.room.toFixed(1)} g of vapor in a cubic meter, but the jar has ${water} g. The extra ${s.droplets.toFixed(1)} g is droplets: a tiny cloud. It began at ${s.dew.toFixed(1)} °C, the dew point.`
      : `At ${tempC} °C there is room for ${s.room.toFixed(1)} g of vapor in each cubic meter. The jar has ${water} g, so it all stays vapor and the air is clear.${seen ? ` Cool it below ${s.dew.toFixed(1)} °C and there won’t be room.` : ''}`;
    if (t.goal === 'fog' && marked && s.droplets > 0.3) t.done();
  };
  // Warm molecules fly faster than cold ones.
  const motion = stir(f.node, ctx, (dt) => {
    const go = (70 + tempC * 5) * dt;
    for (const m of molecules) {
      m.x += Math.cos(m.a) * go;
      m.y += Math.sin(m.a) * go;
      if (m.x < JX + 6 || m.x > JX + JW - 6) { m.a = Math.PI - m.a; m.x = Math.max(JX + 6, Math.min(JX + JW - 6, m.x)); }
      if (m.y < JY + 9 || m.y > JY + JH - 6) { m.a = -m.a; m.y = Math.max(JY + 9, Math.min(JY + JH - 6, m.y)); }
    }
    scatter();
  }, 5);
  const changed = () => { paint(); motion.wake(); };
  const cool = slider('Temperature', 0, 30, 1, tempC, (v) => `${v} °C`, (v) => { tempC = v; changed(); }, 'parcel');
  const wet = slider('Water in the jar', 4, 20, 1, water, (v) => `${v} g a cubic meter`, (v) => { water = v; guessC = null; changed(); }, 'dew');
  const place = placeable(f.svg, mark, (x) => { guessC = Math.round(Math.min(30, Math.max(0, ((x - chart.X(0)) / (chart.X(30) - chart.X(0))) * 30))); paint(); }, (step) => { guessC = Math.min(30, Math.max(0, (guessC ?? 0) + step)); paint(); });
  const markIt = lockIn('Mark where it fogs', () => {
    marked = true;
    t.keep(guessC);
    markIt.hidden = true;
    place.enable(false);
    lock([cool], false);
    paint();
  });
  f.controls.append(el('div.fig-guess', {}, markIt), cool.node, wet.node);
  lock([cool, wet], true);
  place.enable(true);
  if (t.goal !== 'fog') {
    marked = true;
    seen = true;
    markIt.hidden = true;
    guessC = null;
    place.enable(false);
    lock([cool, wet], false);
  } else {
    // Coming back to it: the guess as it was marked, and the water free if it fogged.
    if (typeof t.kept === 'number') {
      guessC = t.kept;
      markIt.click();
    }
    // Once the jar has fogged, the water can change too.
    if (t.restored) lock([wet], false);
    else void t.promise.then(() => lock([wet], false));
  }
  scatter();
  paint();
  return f.node;
});
