// How a droplet becomes rain: how fast each size falls and how far it gets
// (core/drops), and how a drop that gets ahead sweeps up the rest.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { dropFate, fallSpeed } from '../../core/drops';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { redraw } from './draw';
import { COL, animate, figure, height, slider, type FigureFactory } from './kit';
import { along, sheetCloud } from './layer-art';
import { INK, LOOK, TONES, bands, type Pt } from './look';
import { gust } from './storm-art';

const [orange, blue, teal] = [LOOK.deep(COL.parcel), LOOK.deep(COL.blue), LOOK.deep(COL.dew)];

// ---- Droplets and drops ----------------------------------------------------------------------
// What the reader should work out: size decides everything. A drop has to
// fall faster than the air rises, and then outlast a kilometer of drier air.

const BASE_M = 1000;

export const dropsFigure = figure(['rain'], (ctx, t) => {
  const [W, H, SIDE, TOP, BASE, GROUND, X] = [400, 268, 196, 34, 88, 236, 98];
  const f = LOOK.frame(W, H, 5);
  let logD = -2;
  let up = 0.3;
  let humidity = 0.7;
  const { units } = ctx.save;
  const mPerUnit = BASE_M / (GROUND - BASE);
  const a = axes(LOOK, {
    x: 258, y: 34, w: 132, h: 168,
    across: { from: 0.01, to: 5, log: true, marks: [[0.01, '0.01'], [0.1, '0.1'], [1, '1 mm']] },
    up: { from: 0.001, to: 10, log: true, marks: [[0.01, '1 cm/s'], [0.1, '10 cm/s'], [1, '1 m/s'], [10, '10 m/s']], name: 'fall speed by size' },
  });
  const run = (from: number, to: number, y: (mm: number) => number): Pt[] => Array.from({ length: 46 }, (_, i) => { const mm = 10 ** (from + ((to - from) * i) / 45); return [mm, y(mm)] as const; });
  const scene = svg('g');
  const chart = svg('g');
  const pop = svg('g');
  const dot = svg('circle', { cx: X, r: 3, fill: COL.rain, stroke: '#ffffff', 'stroke-width': 1.3 });
  const tail = svg('path', { fill: COL.rain, opacity: 0.35 });
  f.svg.append(
    bands(SIDE, GROUND), svg('rect', { x: SIDE, y: 0, width: W - SIDE, height: H, fill: '#f3ebf2' }),
    sheetCloud(along(-6, SIDE, (x) => TOP + 4 + Math.sin(x / 9) * 2.4, 6), along(-6, SIDE, () => BASE, 20), 0.55),
    svg('rect', { x: 0, y: GROUND, width: SIDE, height: H - GROUND, fill: '#a5894e' }),
    LOOK.ink(12, 22, 'cloud'), LOOK.cream(12, GROUND + 21, 'the wheat'),
    LOOK.soft(12, BASE + 17, 'cloud base,'), LOOK.soft(12, BASE + 32, `${height(BASE_M, units)} up`),
    ...a.ground.slice(0, 1), ...a.ground.slice(1),
    a.curve(run(-2, Math.log10(0.57), (mm) => 0.003 * (mm / 0.01) ** 2), INK.soft, 1.4, '4 3'), a.curve(run(-2, 0.69, fallSpeed), COL.rain, 2.6),
    LOOK.ink(388, a.Y(0.4), 'drag', { anchor: 'end', color: blue, edge: '#ffffff' }), LOOK.ink(388, a.Y(0.4) + 15, 'bends it', { anchor: 'end', color: blue, edge: '#ffffff' }),
    LOOK.soft(390, 244, 'dashed: if speed grew', { anchor: 'end' }), LOOK.soft(390, 259, 'as size squared', { anchor: 'end' }),
    scene, tail, dot, pop, chart,
  );

  // The drop's trip, worked out once per setting and then played over and over.
  let trip: ReturnType<typeof dropFate>;
  let y = TOP + 24;
  let pause = 0;
  const kindOf = (mm: number) => (mm < 0.05 ? 'cloud droplet' : mm < 0.5 ? 'drizzle drop' : mm < 2.5 ? 'raindrop' : 'big shower drop');
  const speed = (v: number) => (v < 0.1 ? `${(v * 100).toFixed(v < 0.01 ? 1 : 0)} cm` : `${v.toFixed(1)} m`);
  const show = (r: number, gone = false) => {
    dot.style.display = tail.style.display = gone ? 'none' : '';
    const size = Math.max(1.2, r);
    dot.setAttribute('cy', y.toFixed(1));
    dot.setAttribute('r', size.toFixed(2));
    const back = trip.net > 0 ? -1 : 1;
    tail.setAttribute('d', `M${X - size},${y}L${X},${(y + back * (size + 16)).toFixed(1)}L${X + size},${y}Z`);
  };

  const paint = () => {
    trip = dropFate(10 ** logD, up, humidity, BASE_M);
    y = TOP + 22;
    pause = 0;
    const { mm, fall, net, lastsM, lands } = trip;
    const gone = Math.min(GROUND, BASE + lastsM / mPerUnit);
    const tall = Math.min(44, 14 + up * 9);
    redraw(pop);
    redraw(scene,
      ...(up >= 0.02 ? [18, 178].map((x) => gust(x, BASE - 4, x, BASE - 4 - tall, orange, 5)) : []),
      up >= 0.02 ? LOOK.ink(SIDE - 10, 22, `updraft ${speed(up)}/s`, { anchor: 'end', color: orange }) : null,
      net > 0 ? line(X, BASE, X, gone, blue, 1.2, { 'stroke-dasharray': '3 4', opacity: 0.7 }) : null,
      ...(net > 0 && !lands ? [LOOK.ink(X + 12, Math.min(GROUND - 22, Math.max(gone, BASE + 42)), 'gone after', { color: blue }), LOOK.ink(X + 12, Math.min(GROUND - 22, Math.max(gone, BASE + 42)) + 15, lastsM < 1 ? 'a few cm' : height(lastsM, units), { color: blue })] : []),
    );
    if (lastsM >= 0.1 && lastsM < 1) for (const n of scene.querySelectorAll('text')) if (n.textContent === 'a few cm') n.textContent = 'under 1 m';
    redraw(chart,
      up >= 0.02 ? line(258, a.Y(up), 390, a.Y(up), orange, 1.6, { 'stroke-dasharray': '5 4' }) : null,
      up >= 0.02 ? LOOK.ink(262, a.Y(up) - 5, 'updraft', { color: orange, edge: '#ffffff' }) : null,
      a.dot(mm, fall, COL.rain, 5.5),
    );
    const size = `${mm < 0.1 ? mm.toFixed(3) : mm.toFixed(2)} mm`;
    const air = humidity > 0.85 ? 'humid' : humidity > 0.55 ? 'fairly dry' : 'dry';
    f.readout.textContent = net <= 0
      ? `A ${size} ${kindOf(mm)} falls ${speed(fall)} a second through the air, but the air is rising faster, so it is carried up and stays in the cloud, where it can go on growing.`
      : lands
        ? `A ${size} ${kindOf(mm)} falls ${speed(fall)} a second${up >= 0.02 ? ', faster than the updraft,' : ''} and is big enough to cross a kilometer of ${air} air: it reaches the ground${mm < 0.5 ? ' as drizzle' : ' as rain'}.`
        : `A ${size} ${kindOf(mm)} falls ${speed(fall)} a second and drops out of the base, but in ${air} air it evaporates after ${lastsM < 0.1 ? 'a few centimeters' : lastsM < 1 ? 'less than a meter' : `about ${height(lastsM, units)}`}${mm >= 0.2 ? ': a gray streak hanging under the cloud that never reaches the ground' : ''}.`;
    show(rOf(mm));
    if (t.goal === 'rain' && lands) t.done();
  };
  const rOf = (mm: number) => 2.6 + Math.max(0, Math.log10(mm / 0.01)) * 3.2;

  animate(f.node, ctx, (dt) => {
    const { mm, net, lastsM } = trip;
    let r = rOf(mm);
    if (pause > 0) {
      pause -= dt;
      if (pause > 0) return;
      y = TOP + 22;
      redraw(pop);
    } else if (net <= 0) {
      // Carried up: it rides the updraft to the top of the cloud and comes round again.
      y -= dt * (26 + Math.min(70, -net * 22));
      if (y < TOP + 12) y = BASE - 8;
    } else {
      // Time is sped up, more for the slow ones, so every trip takes a second or two.
      y += dt * (60 + Math.min(150, Math.log10(1 + net * 100) * 52));
      const below = (y - BASE) * mPerUnit;
      if (below >= lastsM || y >= GROUND) {
        const wet = y >= GROUND && lastsM > BASE_M;
        pause = 0.6;
        redraw(pop, wet
          ? svg('path', { d: `M${X - 12},${GROUND - 1}q-3,-9 -8,-11M${X},${GROUND - 3}v-14M${X + 12},${GROUND - 1}q3,-9 8,-11`, fill: 'none', stroke: COL.rain, 'stroke-width': 2.4, 'stroke-linecap': 'round' })
          : svg('circle', { cx: X, cy: BASE + lastsM / mPerUnit, r: r + 4, fill: 'none', stroke: blue, 'stroke-width': 1.4, 'stroke-dasharray': '2 3' }));
        show(r, true);
        return;
      }
      if (below > 0) r *= (1 - below / lastsM) ** 0.25;
    }
    show(r);
  });

  f.controls.append(
    slider('Drop size', -2, 0.7, 0.01, logD, (v) => `${10 ** v < 0.1 ? (10 ** v).toFixed(3) : (10 ** v).toFixed(2)} mm`, (v) => { logD = v; paint(); }, 'dew').node,
    slider('Updraft', 0, 5, 0.05, up, (v) => (v < 0.02 ? 'none' : `${v < 0.1 ? (v * 100).toFixed(0) + ' cm' : v.toFixed(1) + ' m'}/s`), (v) => { up = v; paint(); }, 'parcel').node,
    slider('Air below', 0.3, 0.95, 0.01, humidity, (v) => `${Math.round(v * 100)}% humid`, (v) => { humidity = v; paint(); }, 'env').node,
  );
  paint();
  return f.node;
});

// ---- Collecting ----------------------------------------------------------------------------------
// The purpose: a drop that starts a little bigger falls faster, sweeps up what
// is in its path, and so gets bigger and faster still.

export const collideDiagram: FigureFactory = () => {
  const [W, H, SPLIT, X, Y0, R0, Y1, R1] = [400, 300, 226, 86, 72, 12, 244, 19];
  const d = LOOK.still(W, H);
  const half = (y: number) => R0 + ((R1 - R0) * (y - Y0)) / (Y1 - Y0);
  const rng = makeRng(11);
  const specks: SVGElement[] = [];
  for (let i = 0; i < 96; i++) {
    const [x, y, r] = [10 + (i % 8) * 27 + rng() * 22, 42 + Math.floor(i / 8) * 21 + rng() * 17, 2 + rng() * 1.6];
    const inPath = y > Y0 && Math.abs(x - X) < half(y);
    if (Math.hypot(x - X, y - Y0) < R0 + 8 || Math.hypot(x - X, y - Y1) < R1 + 6 || (inPath && y < Y0 + 60)) continue;
    if (y > 272 || (inPath && y > Y1)) continue;
    // Room for the words.
    if (x > X + R0 && ((y > 54 && y < 88) || (y > 136 && y < 178) || (y > 226 && y < 262))) continue;
    specks.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: inPath ? r + 0.8 : r, fill: inPath ? teal : '#7e9fd8', stroke: '#ffffff', 'stroke-width': 0.8, opacity: inPath ? 1 : 0.7 }));
  }
  const drop = (x: number, y: number, r: number) => svg('g', {}, svg('circle', { cx: x, cy: y, r, fill: COL.rain, stroke: '#ffffff', 'stroke-width': 1.4 }), svg('circle', { cx: x + r * 0.32, cy: y - r * 0.36, r: r * 0.24, fill: '#ffffff', opacity: 0.8 }));
  const stages: [number, number, number, string, string][] = [[62, 6, 18, 'grows a little,', 'falls faster'], [134, 11, 30, 'catches more,', 'grows faster'], [216, 17, 46, 'sweeps widely,', 'very fast']];
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: SPLIT, height: H, fill: TONES.shade, opacity: 0.42 }),
    LOOK.ink(12, 26, 'Inside a warm cloud', { as: 'title' }),
    svg('path', { d: `M${X - R0},${Y0}L${X - R1},${Y1}H${X + R1}L${X + R0},${Y0}Z`, fill: '#ffffff', opacity: 0.5 }),
    line(X - R0, Y0, X - R1, Y1, teal, 1.4, { 'stroke-dasharray': '4 4' }), line(X + R0, Y0, X + R1, Y1, teal, 1.4, { 'stroke-dasharray': '4 4' }),
    ...specks, drop(X, Y0, R0), gust(X, Y0 + R0 + 4, X, Y0 + R0 + 46, INK.ink, 6),
    svg('circle', { cx: X, cy: Y1, r: R1, fill: '#ffffff', 'fill-opacity': 0.5, stroke: blue, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }),
    LOOK.ink(X + 20, 68, 'a bigger drop'), LOOK.ink(X + 20, 83, 'falls faster'),
    LOOK.ink(X + 24, 152, 'droplets in its path', { color: teal }), LOOK.ink(X + 24, 167, 'are swept up', { color: teal }),
    LOOK.ink(X + 28, 241, 'later: bigger,', { color: blue }), LOOK.ink(X + 28, 256, 'on a wider path', { color: blue }),
    LOOK.soft(12, 288, 'small droplets barely fall'),
    LOOK.ink(SPLIT + 16, 26, 'It snowballs', { as: 'title' }),
    ...stages.flatMap(([y, r, long, one, two]) => [drop(SPLIT + 32, y, r), gust(SPLIT + 32, y + r + 3, SPLIT + 32, y + r + 3 + long, INK.ink, 4 + r / 7), LOOK.ink(SPLIT + 56, y + 1, one), LOOK.ink(SPLIT + 56, y + 16, two)]),
  );
  return { node: d.node };
};
