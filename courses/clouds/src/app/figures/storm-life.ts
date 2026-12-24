// How a storm grows and dies: why a bubble that has turned to cloud keeps
// rising, the ceiling at the top of the weather, and one storm's hour from
// first heap to last shower. How tall heaps grow on a given day is in
// sounding.ts; lightning and mammatus are in thunder.ts.

import { svg } from 'didactics/dom';
import { player } from 'didactics/figure';
import { line } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { PACE } from '../../../../../models/diagram-art/src/traffic';
import { ask } from './ask';
import { redraw } from './draw';
import { COL, animate, figure, height, slider, tellCard, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, bands, blend, heap, type Pt } from './look';
import { anvil, bolt, dusklight, earth, gust, level, rainfall } from './storm-art';

// ---- Why a cloudy bubble keeps rising ---------------------------------------
// What the reader should work out: compare three temperatures at one height.
// Only the bubble that turned to cloud is still warmer than the air there.

export const latentDiagram: FigureFactory = (ctx) => {
  const [W, H] = [400, 292];
  const d = LOOK.still(W, H);
  const km = (v: number) => height(v * 1000, ctx.save.units);
  const a = axes(LOOK, {
    x: 62, y: 20, w: 328, h: 204,
    across: { from: -5, to: 30, marks: [[0, '0°'], [10, '10°'], [20, '20°']], name: 'temperature, °C' },
    up: { from: 0, to: 3.2, marks: [[0, 'ground'], [1, km(1)], [2, km(2)], [3, km(3)]] },
  });
  // The air around: well stirred below the base (10 °C per km), then 7 °C per km.
  const env: Pt[] = [[25, 0], [15, 1], [8, 2], [1, 3]];
  const [par, vio] = [LOOK.deep(COL.parcel), LOOK.deep(COL.env)];
  const y2 = a.Y(2);
  d.svg.append(
    bands(W, 224), ...a.ground,
    svg('rect', { x: 62, y: a.Y(3.2), width: 328, height: a.Y(1) - a.Y(3.2), fill: '#ffffff', opacity: 0.3 }),
    level(62, 390, a.Y(1), LOOK.deep(COL.dew)),
    LOOK.ink(68, a.Y(1) - 6, 'cloud base', { color: LOOK.deep(COL.dew) }),
    line(62, y2, 390, y2, INK.ink, 1, { opacity: 0.55 }),
    a.curve([[16, 1], [6, 2], [-2, 2.8]], par, 1.5, '4 4'),
    a.curve(env, COL.env, 2.5),
    a.curve([[26, 0], [16, 1], [11, 2], [6, 3]], COL.parcel, 2.5),
    // The two gaps at 2 km, measured.
    line(a.X(8), y2, a.X(11), y2, COL.parcel, 5), line(a.X(6), y2, a.X(8), y2, vio, 5),
    a.dot(8, 2, COL.env, 5), a.dot(11, 2, COL.parcel, 5), svg('circle', { cx: a.X(6), cy: y2, r: 4.4, fill: '#ffffff', stroke: par, 'stroke-width': 2 }),
    LOOK.ink(a.X(8) + 4, a.Y(2.62), 'in cloud: cools 5 °C per km', { color: par }),
    LOOK.ink(a.X(5.4) - 6, a.Y(1.62), 'if it stayed dry', { anchor: 'end', color: par }), LOOK.soft(a.X(5.4) - 6, a.Y(1.62) + 15, '10 °C per km', { anchor: 'end' }),
    LOOK.ink(a.X(20.4) + 12, a.Y(0.8), 'the bubble', { color: par }), LOOK.soft(a.X(20.4) + 12, a.Y(0.8) + 15, '10 °C per km'),
    LOOK.ink(a.X(18.6) - 10, a.Y(0.5), 'the air around', { anchor: 'end', color: vio }),
    LOOK.ink(384, y2 + 17, 'cloudy bubble 11 °C', { anchor: 'end', color: par }),
    LOOK.ink(384, y2 + 32, 'air 8 °C', { anchor: 'end', color: vio }),
    LOOK.ink(384, y2 + 47, 'dry bubble 6 °C', { anchor: 'end', color: par }),
    LOOK.ink(12, H - 13, 'Cloudy: 3° warmer, keeps rising. Dry: 2° colder, would stop.'),
  );
  return { node: d.node };
};

// ---- The lid at the top of the weather --------------------------------------

export const tropopauseDiagram: FigureFactory = (ctx) => {
  const [W, H, GROUND] = [400, 292, 246];
  const d = LOOK.still(W, H);
  const metric = ctx.save.units === 'metric';
  // The sky and the chart share one height scale.
  const a = axes(LOOK, { x: 254, y: 24, w: 136, h: GROUND - 24, across: { from: -70, to: 25, marks: [[-60, '−60°'], [-20, '−20°'], [20, '20°']], name: 'temperature, °C' }, up: { from: 0, to: 16.4, marks: [] } });
  const Y = a.Y;
  const top = Y(11);
  const vio = LOOK.deep(COL.env);
  d.svg.append(
    bands(W, GROUND),
    svg('rect', { x: 0, y: 0, width: W, height: top, fill: COL.env, opacity: 0.13 }),
    ...a.ground, earth(246, GROUND, GROUND + 8),
    ...(metric ? [[5, '5 km'], [10, '10 km'], [15, '15 km']] as const : [[4.572, '15k ft'], [9.144, '30k ft'], [13.716, '45k ft']] as const).flatMap(([v, name]) => [line(0, Y(v), 6, Y(v), INK.soft, 1.2), LOOK.soft(9, Y(v) + 4, name)]),
    heap(116, Y(1.2), Y(1.2) - Y(10.4), 29, 6),
    anvil(116, top + 2, 56, 226, 26, 20),
    gust(112, GROUND - 4, 112, Y(8.6), COL.parcel, 7),
    gust(138, top + 9, 206, top + 9, COL.parcel, 4.4),
    level(0, W, top, vio),
    a.curve([[20, 0], [-55, 11], [-55, 13], [-45, 16]], COL.env, 2.5),
    LOOK.ink(12, Y(15.1), 'stratosphere: warmer going up', { color: vio, edge: '#d3d3ef' }),
    LOOK.ink(62, Y(13.2), 'the tower can climb no higher,'), LOOK.ink(62, Y(13.2) + 15, 'so its top spreads out'),
    LOOK.ink(384, top + 16, 'tropopause,', { anchor: 'end', color: vio }), LOOK.soft(384, top + 31, metric ? '10 to 12 km' : '33k to 39k ft', { anchor: 'end' }),
    LOOK.ink(158, Y(3.6), 'troposphere:'), LOOK.soft(158, Y(3.6) + 15, 'colder'), LOOK.soft(158, Y(3.6) + 30, 'going up'),
  );
  return { node: d.node };
};

// ---- A thunderstorm's life --------------------------------------------------
// What the reader should work out: the storm's own cold downdraft, spreading
// out under it, is what cuts off the warm air it lives on.

const STORM_ENDS = ['It rains out all its water', 'Its own cold downdraft cuts off the warm air', 'The wind blows its top off'] as const;

export const stormFigure = figure(['end'], (ctx, t) => {
  const [W, H, GROUND, LID, BASE, CX] = [400, 288, 250, 52, 206, 136];
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const drift = svg('g');
  const cold = blend([0, 0, 0, 1], [[0, NIGHT.ice, 0.35], [1, NIGHT.ice, 0.85]]);
  f.svg.append(...dusklight(W, GROUND), cold.node, level(0, W, LID, NIGHT.env), LOOK.pale(390, LID - 8, 'tropopause: the ceiling of the weather', { anchor: 'end', color: NIGHT.env }), g, earth(W, GROUND, H), drift);
  const names = svg('g');
  f.svg.append(names);
  let min = 0;
  let run = 0;

  /** The cold air on the ground, from `x0` to `x1`, highest at its two noses. */
  const pool = (x0: number, x1: number, tall: number) => svg('path', { d: `M${x0},${GROUND} C${x0 - 4},${GROUND - tall * 0.7} ${x0 + 8},${GROUND - tall} ${x0 + 24},${GROUND - tall} C${x0 + 50},${GROUND - tall * 0.8} ${x1 - 50},${GROUND - tall * 0.8} ${x1 - 24},${GROUND - tall} C${x1 - 8},${GROUND - tall} ${x1 + 4},${GROUND - tall * 0.7} ${x1},${GROUND}Z`, fill: cold.fill });
  /** Where the cold air reaches, from its first touch at 18 minutes. */
  const spread = () => {
    const k = Math.max(0, (min - 18) / 42);
    return [CX + 34 - 190 * k ** 0.9, CX + 34 + 226 * k ** 0.8] as const;
  };

  const paint = (m: number) => {
    min = m;
    const parts: SVGElement[] = [];
    const words: SVGElement[] = [];
    const [x0, x1] = spread();
    let stage: string;
    if (min < 15) {
      stage = 'Growing: warm air rushes up and the tower gets taller every minute. No rain has reached the ground yet.';
      const h = 34 + (min / 15) * 100;
      parts.push(heap(CX, BASE, h, 26 + min * 0.5, 6),
        gust(CX - 12, GROUND - 4, CX - 12, BASE - h * 0.6, NIGHT.parcel, 6, INK.ink), gust(CX + 14, GROUND - 4, CX + 14, BASE - h * 0.5, NIGHT.parcel, 6, INK.ink));
      words.push(LOOK.cream(12, 30, 'Growing', { as: 'title' }), ...(q.asking() ? [] : [LOOK.cream(CX, GROUND + 17, 'warm air feeds it from both sides', { anchor: 'middle' })]));
    } else if (min < 40) {
      stage = 'Mature: the top hits the ceiling and spreads. Rain and hail drag cold air down, and it runs out along the ground as a gust front.';
      const k = (min - 15) / 25;
      parts.push(
        ...(min > 18 ? [pool(x0, x1, 24)] : []),
        rainfall(CX + 14, CX + 58, BASE, GROUND, { color: NIGHT.rain, step: 6 }),
        heap(CX, BASE, BASE - LID - 6, 34, 6),
        heap(CX + 4, LID + 6, 17, 12, 3),
        anvil(CX, LID + 2, CX - 48 - k * 42, CX + 56 + k * 110, 30, 22),
        gust(CX - 18, GROUND - 4, CX - 18, LID + 34, NIGHT.parcel, 7 - k * 1.5, INK.ink),
        gust(CX + 32, BASE - 76, CX + 32, GROUND - 4, COL.ice, 7, INK.cream),
      );
      if (min > 22 && min < 30) parts.push(bolt([[CX - 34, BASE + 2], [CX - 42, BASE + 16], [CX - 33, BASE + 19], [CX - 44, GROUND]]));
      words.push(LOOK.cream(12, 30, 'Mature', { as: 'title' }));
      if (min > 20) words.push(LOOK.cream(Math.min(330, x1 + 4), GROUND - 28, 'gust front', { edge: LOOK.dusk[1] }), LOOK.cream(CX + 40, GROUND + 17, 'cold air spreading', { anchor: 'middle', color: NIGHT.ice }));
    } else {
      stage = 'Dying: cold air lies under the whole storm, and no warm air can reach it. The rain thins, the tower collapses, and the anvil drifts on alone.';
      const k = (min - 40) / 20;
      parts.push(
        pool(x0, x1, 26),
        rainfall(CX - 10, CX + 30, BASE, GROUND, { color: NIGHT.rain, step: 8, opacity: 0.7 - k * 0.6 }),
        svg('g', { opacity: 1 - k * 0.55 }, heap(CX + 6, BASE, 118 - k * 78, 34 - k * 4, 6)),
        anvil(CX + k * 20, LID + 2, CX - 90 + k * 40, CX + 166 + k * 50, 36, 16 - k * 5, 1 - k * 0.2),
        gust(CX + 10, BASE - 40, CX + 10, GROUND - 6, COL.ice, 6 - k * 2.5, INK.cream),
      );
      words.push(LOOK.cream(12, 30, 'Dying', { as: 'title' }), LOOK.cream(CX + 20, GROUND + 17, 'cold air under the whole storm', { anchor: 'middle', color: NIGHT.ice }),
        LOOK.cream(390, GROUND - 47, 'warm air', { anchor: 'end', color: NIGHT.parcel }), LOOK.cream(390, GROUND - 32, 'shut out', { anchor: 'end', color: NIGHT.parcel }));
    }
    redraw(g, ...parts);
    redraw(names, ...words, LOOK.pale(390, H - 9, `${Math.round(min)} minutes`, { anchor: 'end' }));
    inflow();
    if (q.asking()) f.readout.textContent = 'A storm like this one lives about an hour. What do you think kills it? Pick one, then run the storm.';
    else f.readout.textContent = `${Math.round(min)} minutes. ${stage}`;
    if (!q.asking() && min >= 50) {
      if (q.picked() >= 0) tellCard(t, q.mark());
      if (t.goal === 'end') t.done();
    }
  };
  // Two strokes of warm air on each side, made once and slid along the ground.
  const strokes = ([1, -1] as const).flatMap((way) => [0, 0.5].map((lag) => {
    const node = svg('g', {}, gust(-44 * way, 0, 0, 0, NIGHT.parcel, 5, INK.ink));
    drift.append(node);
    return { node, way, lag };
  }));
  /** Warm air coming in along the ground, until the cold air is in its way. */
  const inflow = () => {
    const [x0, x1] = min > 18 ? spread() : [CX - 20, CX + 20];
    const shut = min >= 40;
    for (const { node, way, lag } of strokes) {
      // How far in from its own edge of the drawing a stroke's tip can come.
      const room = way > 0 ? Math.min(CX - 26, x0 - 6) : W - Math.max(CX + 26, x1 + 6);
      const from = room * 0.35;
      const k = shut ? 1 : ((run * PACE) / Math.max(60, room - from) + 0.5 + lag) % 1;
      const tip = Math.max(24, from + (room - from) * k);
      const shown = room < 20 || (shut && lag) ? 0 : shut ? 0.75 : Math.min(1, k * 5, (1 - k) * 5);
      node.setAttribute('transform', `translate(${(way > 0 ? tip : W - tip).toFixed(2)} ${GROUND - 9})`);
      node.setAttribute('opacity', shown.toFixed(2));
    }
  };
  const time = slider('Time', 0, 60, 1, 0, (v) => `${v} min`, paint, 'ink');
  const q = ask(t, f.controls, { goal: 'end', options: STORM_ENDS, right: 1, button: 'Run the storm', sliders: [time], go: () => paint(time.value()) });
  const play = player(time, ctx, { seconds: 14 });
  f.controls.append(play.node);
  animate(f.node, ctx, (dt) => {
    if (!play.playing()) return;
    run += dt;
    inflow();
  });
  q.begin();
  paint(time.value());
  return f.node;
});
