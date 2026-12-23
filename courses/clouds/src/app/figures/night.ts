// A night in a valley. What the reader should work out is which nights end in
// fog: a clear sky lets the ground lose its heat, still air keeps the chill at
// the bottom, and the damper the air, the less cooling it takes.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { fogHour, nightTemp, type Night } from '../../core/sky';
import { figure, slider } from './kit';
import { along, landform, sheetCloud } from './layer-art';
import { LOOK, NIGHT, blend, type Pt } from './look';
import { gust } from './storm-art';

const [W, H, SCENE, FLOOR] = [400, 330, 148, 134];
const hill = (x: number) => { const k = Math.abs((x - 200) / 200); return FLOOR - 74 * Math.max(0, k * 1.15 - 0.15) ** 1.7 + Math.sin(x / 9) * 1.3; };

export const nightFigure = figure(['fog'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const n: Night = { duskC: 16, dewC: 7, clear: 0.5, wind: 0.4 };
  const rng = makeRng(5);
  const stars = Array.from({ length: 46 }, () => svg('circle', { cx: (rng() * W).toFixed(1), cy: (rng() * 84).toFixed(1), r: (0.7 + rng() * 0.8).toFixed(1), fill: '#fff6ea' }));
  const sky = blend([0, 0, 0, SCENE], [[0, '#171338'], [0.7, '#3d3270'], [1, '#6f5590']], true);
  const pall = blend([0, 0, 0, 50], [[0, '#463c74'], [0.7, '#6d6199'], [1, '#8a7cb0']], true);
  const chart = axes(LOOK, { x: 42, y: 186, w: 334, h: 100, dusk: true, across: { from: 0, to: 12, marks: [[0, 'sunset'], [3, '3 h'], [6, '6 h'], [9, '9 h'], [12, 'dawn']] }, up: { from: 0, to: 20, marks: [[0, '0°'], [5, '5°'], [10, '10°'], [15, '15°'], [20, '20°']] } });
  const over = svg('g');
  const live = svg('g');
  f.svg.append(sky.node, pall.node, svg('rect', { x: 0, y: 0, width: W, height: SCENE, fill: sky.fill }), ...stars, over,
    landform(along(0, W, hill, 4), SCENE + 10, { high: '#574a86', low: '#1b1538' }), svg('path', { d: `M174,${FLOOR}v-9l8,-7l8,7v9Z`, fill: '#1b1538', stroke: '#8f7fb5', 'stroke-width': 1 }), svg('rect', { x: 179.5, y: FLOOR - 7, width: 5, height: 5, fill: NIGHT.sun }),
    svg('rect', { x: 0, y: SCENE, width: W, height: H - SCENE, fill: '#221b45' }), ...chart.ground, LOOK.cream(42, 178, '°C through the night'), live);
  const paint = () => {
    const pts: Pt[] = Array.from({ length: 97 }, (_, i) => [i / 8, nightTemp(i / 8, n)]);
    const fh = fogHour(n);
    stars.forEach((s, i) => s.setAttribute('opacity', Math.max(0, Math.min(1, n.clear * 1.5 - 0.35 - (i % 7) * 0.05)).toFixed(2)));
    const shut = 1 - n.clear;
    const dew = nightTemp(12, n) - n.dewC;
    // Fog pools from the lowest ground up: the sooner it formed, the deeper it lies by dawn.
    const deep = fh == null ? 0 : 16 + (12 - fh) * 3.4;
    const top = FLOOR - deep;
    const reach = along(0, W, (x) => x, 4).map(([x]) => x).filter((x) => hill(x) > top);
    redraw(over, ...(shut > 0.3 ? [svg('path', { d: `M-6,-6L${along(-6, W + 6, (x) => 8 + shut * 40 + Math.sin(x / 17) * 4 + Math.sin(x / 7) * 2).map((p) => p.join(',')).join('L')}L406,-6Z`, fill: pall.fill, opacity: Math.min(1, shut * 1.35 - 0.2) })] : []));
    redraw(live,
      ...(fh != null && reach.length > 2 ? [sheetCloud(reach.map((x): Pt => [x, Math.min(hill(x), top + Math.sin(x / 12) * 1.8)]), reach.map((x): Pt => [x, hill(x) + 2]), 0.3, 0.94), LOOK.cream(200, FLOOR - deep / 2 + 4, 'fog', { anchor: 'middle', as: 'title', edge: '#4a3d78' })] : []),
      ...(n.wind >= 0.2 ? [0, 1, 2].slice(0, n.wind > 0.6 ? 3 : n.wind > 0.35 ? 2 : 1).map((i) => gust(128 + i * 62, 78 + (i % 2) * 16, 128 + i * 62 + 26 + n.wind * 46, 78 + (i % 2) * 16, NIGHT.env, 4 + n.wind * 5, '#1b1538')) : []),
      LOOK.cream(12, 22, 'the valley at dawn', { edge: '#171338' }),
      line(chart.X(0), chart.Y(n.dewC), chart.X(12), chart.Y(n.dewC), NIGHT.dew, 2.4), LOOK.cream(376, chart.Y(n.dewC) + (n.dewC > 2 ? 15 : -6), `dew point ${n.dewC} °C`, { anchor: 'end', color: NIGHT.dew, edge: '#221b45' }),
      chart.curve(pts, NIGHT.parcel, 2.8), LOOK.cream(chart.X(1.5), chart.Y(nightTemp(1.5, n)) - 8, 'air near the ground', { color: NIGHT.parcel, edge: '#221b45' }),
      ...(fh != null ? [chart.dot(fh, n.dewC, NIGHT.dew, 5.4), LOOK.cream(Math.min(348, Math.max(92, chart.X(fh))), chart.Y(n.dewC) - 11, 'fog starts', { anchor: 'middle', edge: '#221b45' })]
        : [LOOK.cream(376, chart.Y(nightTemp(12, n)) - 8, dew > 0.05 ? `${dew.toFixed(1)}° short` : 'stirred away', { anchor: 'end', edge: '#221b45' })]),
    );
    f.readout.textContent = fh != null
      ? `Fog: ${fh.toFixed(1)} hours after sunset the air near the ground cooled to its dew point, and its water condensed right where it was. Fog is a stratus cloud that touches the ground.`
      : n.wind > 0.6
        ? 'Too windy: the wind stirs the chilled air at the ground up into warmer air above, so no fog. At most a low layer of stratus.'
        : n.clear < 0.3 ? 'Overcast: the clouds send the ground’s heat back down, and the air never cools to its dew point. No fog.' : 'The air never cools to its dew point tonight: no fog.';
    if (t.goal === 'fog' && fh != null) t.done();
  };
  f.controls.append(
    slider('Sky', 0, 1, 0.05, n.clear, (v) => (v < 0.3 ? 'overcast' : v < 0.7 ? 'some cloud' : 'clear'), (v) => { n.clear = v; paint(); }, 'ink').node,
    slider('Wind', 0, 1, 0.05, n.wind, (v) => (v < 0.2 ? 'calm' : v < 0.6 ? 'a breeze' : 'windy'), (v) => { n.wind = v; paint(); }, 'ink').node,
    slider('Dew point', 0, 14, 0.5, n.dewC, (v) => `${v} °C`, (v) => { n.dewC = v; paint(); }, 'dew').node,
  );
  paint();
  return f.node;
});
