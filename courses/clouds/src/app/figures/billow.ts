// Waves that break along a cloud's top. What the reader should work out: a
// warmer lid holds the boundary flatter, so it takes more difference in wind
// to make the waves curl over. The boundary is a flat line wound up by a row
// of rolls, so it goes from smooth, to waves, to breakers in one piece.

import { svg } from 'didactics/dom';
import { G } from '../../core/air';
import { between } from 'didactics/rng';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { ask } from './ask';
import { redraw } from './draw';
import { COL, figure, slider, startRng, tellCard, tint } from './kit';
import { airTraffic } from './layer-art';
import { INK, LOOK, TONES, blend, type Pt } from './look';

// Billows curl over when the shear across the boundary beats the stiffness of
// warmer air lying on colder: when the Richardson number, g·(Δθ/θ)·depth ÷
// (Δwind)², falls below a quarter. Here the layer is 300 m deep at about 280 K.
const BILLOW_DEPTH = 300;
/** The wind difference, m/s, at which billows start to curl over a lid `lidC` warmer. */
export const curlWind = (lidC: number) => Math.sqrt((G * (lidC / 280) * BILLOW_DEPTH) / 0.25);
const STRONG_LID = 3;
const LID_GUESSES = ['More difference in wind', 'Less difference in wind', 'The same'] as const;

const [W, H, LINE, PITCH] = [400, 236, 128, 134];

/** The boundary, wound clockwise about a roll in the middle of each pitch by up to `turn` radians. */
function boundary(turn: number): Pt[] {
  const out: Pt[] = [];
  for (let i = -1; i < 5; i++) for (let k = 0; k < 60; k++) {
    const d = (k / 60 - 0.5) * PITCH;
    const a = turn * Math.exp(-((d / 30) ** 2));
    out.push([(i + 0.5) * PITCH + d * Math.cos(a), LINE + d * Math.sin(a) * 0.82]);
  }
  return out;
}

export const billowFigure = figure(['curl'], (ctx, t) => {
  // A flash card starts from readings of its own.
  const rnd = t.card ? startRng(t) : null;
  const f = LOOK.frame(W, H, 4);
  let wind = rnd ? between(rnd, 1, 6, 1) : 3;
  let lid = rnd ? between(rnd, 0.5, 2, 0.5) : 1;
  // How far past the curling point: under 1 the layer holds, over 1 it breaks.
  const k = () => wind / curlWind(lid);
  const light = blend([0, LINE - 34, 0, H], [[0, '#ffffff'], [0.16, '#f3e6ef'], [0.42, '#cdb7d9'], [0.7, TONES.shade], [1, '#8672ad']], true);
  const warm = svg('rect', { x: 0, y: 0, width: W, height: LINE + 40, fill: COL.warm });
  const waves = svg('path', { fill: light.fill });
  const rim = svg('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 2.4 });
  const drift = svg('g', {}, waves, rim);
  const said = svg('g');
  const air = airTraffic({ edge: INK.cream });
  f.svg.append(light.node, warm, drift, air.node, said);
  let gone = 0;
  const slide = () => drift.setAttribute('transform', `translate(${(gone % PITCH).toFixed(2)} 0)`);
  const motion = stir(f.node, ctx, (dt) => { gone += dt * 60; slide(); air.move(dt); }, 5);

  const paint = () => {
    const turn = k() < 1 ? 0.62 * Math.min(1, k()) ** 2 : Math.min(3.7, 2.1 + (k() - 1) * 2.4);
    const line = smooth(boundary(turn));
    waves.setAttribute('d', `${line}L${4.5 * PITCH + 70},${H + 4}L${-PITCH - 10},${H + 4}Z`);
    rim.setAttribute('d', line);
    warm.setAttribute('opacity', (0.04 + lid * 0.075).toFixed(2));
    slide();
    const fast = 110 + wind * 11;
    air.set([
      { key: 'up', pts: [[0, 62], [W, 62]], color: COL.parcel, speed: fast, gap: 60 + fast * 0.5 },
      { key: 'low', pts: [[0, 200], [W, 200]], color: COL.blue, speed: 110, gap: 115 },
    ]);
    redraw(said,
      LOOK.ink(12, 24, `${lid} °C warmer on top`, { as: 'title', color: LOOK.deep(COL.parcel) }), LOOK.ink(12, 42, `and ${wind} m/s faster`, { color: LOOK.deep(COL.parcel) }),
      LOOK.ink(388, 24, k() < 0.55 ? 'smooth' : k() < 1 ? 'waves, held down' : 'breaking', { anchor: 'end' }),
      LOOK.ink(12, H - 11, 'slower, colder air and cloud', { color: INK.ink, edge: tint(COL.cloudShade, 0.7) }),
    );
    const state = k() < 0.55
      ? 'The top of the cloud layer stays smooth: the warm air above holds it flat.'
      : k() < 1
        ? 'The faster upper air drags waves into the top of the layer, but the warm lid holds them down.'
        : 'Kelvin-Helmholtz billows (fluctus): the waves curl over like breakers. They last only minutes, and they mark turbulence pilots avoid.';
    const there = k() >= 1 && lid >= STRONG_LID;
    if (g.asking()) f.readout.textContent = 'Warmer air lying on colder holds the boundary flat. If the warm layer on top is warmer still, will it take more or less difference in wind to make the waves curl over?';
    else if (t.goal === 'curl' && there) f.readout.textContent = `${state} With a ${lid} °C lid it took ${Math.ceil(curlWind(lid))} m/s; a 1 °C lid curls at ${Math.ceil(curlWind(1))}. ${g.picked() === 0 ? 'You guessed right.' : 'Not what you guessed.'}`;
    else f.readout.textContent = state;
    if (t.goal === 'curl' && !g.asking() && there) {
      if (g.picked() >= 0) tellCard(t, g.mark());
      t.done();
    }
  };
  const shear = slider('Difference in wind', 0, 25, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; paint(); motion.wake(); }, 'ice');
  const stiff = slider('Warmer on top by', 0.5, 5, 0.5, lid, (v) => `${v} °C`, (v) => { lid = v; paint(); motion.wake(); }, 'parcel');
  const g = ask(t, f.controls, { goal: 'curl', options: LID_GUESSES, right: 0, button: 'Mark it', sliders: [shear, stiff], go: () => paint() });
  g.begin();
  paint();
  return f.node;
}, {
  card: {
    front: 'Warm air lying on colder holds a cloud layer’s top flat. Make the warm layer warmer still: does it take more or less difference in wind to curl the waves over? Guess, then make them curl.',
    back: 'More: a warmer lid holds the boundary more firmly, so the wind above has to run faster before the waves curl over (Kelvin-Helmholtz billows).',
  },
});
