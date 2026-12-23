// Figures about the vertical giants and the rare ones: a thunderstorm on
// radar, standing waves over a ridge, and wind-shear billows. How tall heaps
// grow is in sounding.ts, a storm's life in storm-life.ts, and its charges,
// thunder and mammatus in thunder.ts.

import { G } from '../../core/air';
import { el, svg } from 'didactics/dom';
import { heading, line, points, radarImage, radarKey, redraw, small, still } from './draw';
import { fbm } from '../clouds/noise';
import { COL, animate, choices, figure, frame, lock, lockIn, slider, startRng, tellCard, type FigureFactory } from './kit';
import { between } from 'didactics/rng';

// ---- A thunderstorm on radar ------------------------------------------------

export const stormRadarDiagram: FigureFactory = (ctx) => {
  const W = 400;
  const H = 268;
  const d = still(W, H);
  const ground = 212;
  const kmPx = 14;
  const yOf = (km: number) => ground - km * kmPx;
  const panels = [24, 150, 276];
  const PW = 124;
  const bell = (v: number, s: number) => Math.exp(-((v / s) ** 2));
  // Each stage's echo, by distance from the tower's middle (px) and height (km).
  const stages: ((dx: number, km: number) => number)[] = [
    // Growing: the first rain forms high in the tower, where there is ice; none has reached the ground.
    (dx, km) => 38 * bell(dx, 15) * bell(km - 6, 1.5) + 4,
    // Mature: a core of heavy rain and hail from the ground up; a faint anvil drifting downwind.
    (dx, km) => Math.max(
      (km < 9.5 ? 52 + 12 * bell(km - 5, 1.6) - 3 * Math.max(0, km - 7) : 0) * bell(dx, 15 + km * 0.6),
      (18 - dx * 0.05) * bell(km - 10.9, 0.75) * bell((dx - 18) / 50, 1),
    ),
    // Dissipating: the downdraught has won; the last rain falls out of the bottom, the anvil lingers.
    (dx, km) => Math.max(
      (km < 4 ? 34 - km * 3 : 0) * bell(dx, 24),
      14 * bell(km - 10.5, 0.7) * bell((dx - 14) / 52, 1),
    ),
  ];
  const tower = (x: number, kind: number) => {
    const cx = x + 44;
    const base = yOf(1.4);
    const top = yOf(kind === 0 ? 8 : 12.2);
    const lobes = kind === 0
      ? `M${cx - 30},${base} C${cx - 36},${top + 60} ${cx - 22},${top} ${cx},${top} C${cx + 22},${top} ${cx + 36},${top + 60} ${cx + 30},${base} Z`
      : `M${cx - 26},${base} L${cx - 22},${yOf(9.6)} L${cx - 40},${yOf(10.2)} Q${cx - 30},${top} ${cx},${top} L${cx + 76},${yOf(11.7)} L${cx + 76},${yOf(10.3)} L${cx + 22},${yOf(9.6)} L${cx + 26},${base} Z`;
    return svg('path', { d: lobes, fill: '#ffffff', opacity: kind === 2 ? 0.55 : 0.85, stroke: COL.cloudShade, 'stroke-width': 1.2 });
  };
  const notes = [['Growing', 'first echo high up;', 'no rain at the ground'], ['Mature', 'a core from the ground', 'up; hail in the middle'], ['Dissipating', 'the rain falls out;', 'the anvil lingers']];
  d.svg.append(svg('rect', { x: 0, y: 0, width: W, height: ground, fill: COL.air }));
  panels.forEach((x, k) => d.svg.append(tower(x, k)));
  d.svg.append(radarImage(0, 0, W, ground, 3, (x, y) => {
    const k = panels.findIndex((p) => x >= p && x < p + PW);
    if (k < 0) return -Infinity;
    const km = (ground - y) / kmPx;
    const v = stages[k](x - (panels[k] + 44), km);
    const n = v + (fbm(x / 9, y / 9) - 0.5) * 8;
    return n < 8 ? -Infinity : n;
  }));
  d.svg.append(
    svg('rect', { x: 0, y: ground, width: W, height: H - ground, fill: COL.paper }),
    line(0, ground, W, ground, COL.ground, 3),
    ...[5, 10].map((km) => small(2, yOf(km) + 3, ctx.save.units === 'metric' ? `${km} km` : `${Math.round(km * 3.281)}k ft`, { soft: true })),
    ...panels.flatMap((x, k) => [
      heading(x + PW / 2, 14, notes[k][0]),
      small(x + PW / 2, ground + 12, notes[k][1], { anchor: 'middle' }),
      small(x + PW / 2, ground + 22, notes[k][2], { anchor: 'middle' }),
      k ? line(x - 2, 22, x - 2, ground, COL.grid, 1) : null,
    ].filter(Boolean) as SVGElement[]),
    small(panels[0] + 4, yOf(1.4) + 10, 'white: the cloud', { soft: true }),
    radarKey(12, 250, 376),
  );
  return { node: d.node };
};

// ---- Waves over a ridge -----------------------------------------------------

export const waveFigure = figure(['lens'], (_ctx, t) => {
  const W = 400;
  const H = 240;
  const f = frame(W, H, 4);
  let wind = 0.5;
  let level = 0.5;
  const ground = 210;
  const ridgeX = 90;
  const g = svg('g');
  f.svg.append(svg('rect', { x: 0, y: 0, width: W, height: H, fill: '#e0ebf3' }), g);
  const terrain = (x: number) => ground - 70 * Math.exp(-(((x - ridgeX) / 34) ** 2));
  const paint = () => {
    const lambda = 60 + wind * 90; // Faster wind, longer waves.
    const amp = 10 + wind * 18;
    const condY = 60 + (1 - level) * 90; // More moisture, lower condensation level.
    const stream = (y0: number) => {
      const pts: [number, number][] = [];
      for (let x = 0; x <= W; x += 4) {
        const decayUp = Math.exp(-(ground - y0) / 260);
        let y = y0 - (ground - terrain(x)) * decayUp * 0.9;
        if (x > ridgeX) y -= amp * decayUp * Math.sin(((x - ridgeX) / lambda) * Math.PI * 2 - Math.PI / 2) * Math.exp(-(x - ridgeX) / 600);
        pts.push([x, y]);
      }
      return pts;
    };
    const parts: SVGElement[] = [];
    let lenses = 0;
    for (const y0 of [70, 100, 130, 160, 190]) {
      const pts = stream(y0);
      parts.push(svg('polyline', { points: points(pts), fill: 'none', stroke: COL.ice, 'stroke-width': 1.2, opacity: 0.6 }));
      // Wherever this line of air is lifted above the condensation level, it is cloud.
      let run: [number, number][] = [];
      const flush = () => {
        if (run.length > 3) {
          const top = run.map(([x, y]) => `${x},${y}`).join(' ');
          const bottom = run.slice().reverse().map(([x, y]) => `${x},${Math.min(condY + 2, y + 10)}`).join(' ');
          parts.push(svg('polygon', { points: `${top} ${bottom}`, fill: '#fff', stroke: COL.cloudShade }));
          if (run[0][0] > ridgeX + 20) lenses++;
        }
        run = [];
      };
      for (const p of pts) (p[1] < condY ? run.push(p) : flush());
      flush();
    }
    const tp: [number, number][] = [];
    for (let x = 0; x <= W; x += 4) tp.push([x, terrain(x)]);
    parts.push(
      line(0, condY, W, condY, COL.dew, 1, { 'stroke-dasharray': '5 4' }),
      small(W - 6, condY + 12, 'condensation level', { anchor: 'end', fill: COL.dew }),
      svg('polygon', { points: `0,${H} ${points(tp)} ${W},${H}`, fill: COL.ground }),
    );
    redraw(g, ...parts);
    f.readout.textContent = lenses
      ? 'Lenticular clouds: where a standing wave lifts the air above its condensation level, a smooth lens forms. The air streams through it, but the cloud stays put.'
      : 'Air flowing over the ridge bobs in waves downwind of it. Lower the condensation level (more moisture) or strengthen the wind until the crests turn to cloud.';
    if (t.goal === 'lens' && lenses > 0) t.done();
  };
  f.controls.append(
    slider('Wind', 0, 1, 0.01, wind, (v) => (v < 0.35 ? 'light' : v < 0.7 ? 'strong' : 'gale'), (v) => { wind = v; paint(); }, 'ice').node,
    slider('Moisture', 0, 1, 0.01, level, (v) => (v < 0.35 ? 'dry' : v < 0.7 ? 'moist' : 'very moist'), (v) => { level = v; paint(); }, 'dew').node,
  );
  paint();
  return f.node;
});

// ---- Kelvin-Helmholtz billows -----------------------------------------------

// Billows curl over when the shear across the boundary beats the stiffness of
// warmer air lying on colder: when the Richardson number, g·(Δθ/θ)·depth ÷
// (Δwind)², falls below a quarter. Here the layer is 300 m deep at about 280 K.
const BILLOW_DEPTH = 300;
/** The wind difference, m/s, at which billows start to curl over a lid `lidC` warmer. */
const curlWind = (lidC: number) => Math.sqrt((G * (lidC / 280) * BILLOW_DEPTH) / 0.25);
const STRONG_LID = 3;
const LID_GUESSES = ['More difference in wind', 'Less difference in wind', 'The same'] as const;

export const billowFigure = figure(['curl'], (ctx, t) => {
  // A flash card starts from readings of its own.
  const rnd = t.card ? startRng(t) : null;
  const W = 400;
  const H = 200;
  const f = frame(W, H, 4);
  let wind = rnd ? between(rnd, 1, 6, 1) : 3;
  let lid = rnd ? between(rnd, 0.5, 2, 0.5) : 1;
  let phase = 0;
  // How far past the curling point: under 1 the layer holds, over 1 it breaks.
  const k = () => wind / curlWind(lid);
  const upper = svg('rect', { x: 0, y: 0, width: W, height: 100 });
  const g = svg('g');
  f.svg.append(upper, svg('rect', { x: 0, y: 100, width: W, height: 100, fill: '#a9c9e4' }), g);
  animate(f.node, ctx, (dt) => {
    const shear = Math.min(1, 0.55 * k());
    phase += dt * (0.4 + wind / 20);
    const parts: SVGElement[] = [];
    const amp = shear * 22;
    const curl = Math.max(0, shear - 0.5) * 2; // Beyond a point the waves overturn.
    for (let i = -1; i < 6; i++) {
      const x0 = i * 80 + ((phase * 30) % 80);
      // Each billow: the crest of the cloud layer pushed forward by the faster air above.
      parts.push(svg('path', {
        d: `M${x0},112 q20,${-amp} 40,${-amp * 1.2} q${20 + curl * 20},${-curl * 10} ${10 + curl * 26},${curl * 18} q-10,${10 + curl * 6} -20,${4} L${x0 + 80},112 Z`,
        fill: '#fff', stroke: COL.cloudShade,
      }));
    }
    parts.push(svg('rect', { x: 0, y: 110, width: W, height: 22, fill: '#fff', stroke: 'none' }));
    parts.push(
      svg('g', { opacity: 0.7 }, line(10, 30, 10 + 40 + wind * 4, 30, '#fff', 2), small(16, 22, `fast air above, ${lid} °C warmer`, { fill: '#fff' })),
      svg('g', { opacity: 0.7 }, line(10, 170, 40, 170, '#fff', 2), small(16, 162, 'slow, colder air below', { fill: '#fff' })),
    );
    redraw(g, ...parts);
  });
  const paint = () => {
    // The warmer the top layer, the warmer its blue.
    const mix = (a: number, b: number) => Math.round(a + (b - a) * (lid / 5) * 0.55);
    upper.setAttribute('fill', `rgb(${mix(0x88, 0xe8)}, ${mix(0xb6, 0xb0)}, ${mix(0xdc, 0xa0)})`);
    const state = k() < 0.55
      ? 'The top of the cloud layer stays smooth: the warm air above holds it flat.'
      : k() < 1
        ? 'The faster upper air drags waves into the top of the layer, but the warm lid holds them down.'
        : 'Kelvin-Helmholtz billows (fluctus): the waves curl over like breakers. They last only minutes, and they mark turbulence pilots avoid.';
    if (asking) f.readout.textContent = 'Warmer air lying on colder holds the boundary flat. If the warm layer on top is warmer still, will it take more or less difference in wind to make the waves curl over?';
    else if (t.goal === 'curl' && k() >= 1 && lid >= STRONG_LID) f.readout.textContent = `${state} With a ${lid} °C lid it took ${Math.ceil(curlWind(lid))} m/s; a 1 °C lid curls at ${Math.ceil(curlWind(1))}. ` + (pick.picked() === 0 ? 'You guessed right.' : 'Not what you guessed.');
    else f.readout.textContent = state;
    if (t.goal === 'curl' && !asking && k() >= 1 && lid >= STRONG_LID) t.done();
    if (t.goal === 'curl' && !asking && pick.picked() >= 0 && k() >= 1 && lid >= STRONG_LID) tellCard(t, pick.mark(0));
  };
  let asking = t.goal === 'curl';
  const shear = slider('Difference in wind', 0, 25, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; paint(); }, 'ice');
  const stiff = slider('Warmer on top by', 0.5, 5, 0.5, lid, (v) => `${v} °C`, (v) => { lid = v; paint(); }, 'parcel');
  const pick = choices(LID_GUESSES, () => (markIt.disabled = false));
  const markIt = lockIn('Mark it', () => {
    asking = false;
    t.keep(pick.picked());
    pick.freeze(true);
    markIt.hidden = true;
    lock([shear, stiff], false);
    paint();
  });
  markIt.disabled = true;
  if (asking) f.controls.append(el('div.fig-guess', {}, pick.node, markIt));
  f.controls.append(shear.node, stiff.node);
  lock([shear, stiff], asking);
  if (asking && typeof t.kept === 'number' && LID_GUESSES[t.kept]) {
    pick.pick(t.kept);
    markIt.click();
  }
  paint();
  return f.node;
}, {
  card: {
    front: 'Warm air lying on colder holds a cloud layer’s top flat. Make the warm layer warmer still: does it take more or less difference in wind to curl the waves over? Guess, then make them curl.',
    back: 'More: a warmer lid holds the boundary more firmly, so the wind above has to run faster before the waves curl over (Kelvin-Helmholtz billows).',
  },
});
