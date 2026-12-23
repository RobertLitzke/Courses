// Lesson 1, Why is the sky blue?: particles of a chosen size scattering
// sunlight (guess first: what happens to the side light as they grow), and
// the sky's mixture of colours as the air scatters it and the eye weighs it,
// with the violet turned up.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { figure, guessFirst, slider, toggles } from './kit';
import { brightness, colourOf, dominantWave, eye, sunlight, WAVES, waveColour } from './light';
import { INK, LIGHT, LOOK, blend } from './look';
import { scatterStrength } from './mie';

/** Names for the particle sizes along the slider. */
export function particleName(um: number): string {
  if (um < 0.005) return 'air molecules';
  if (um < 0.15) return 'fine smoke';
  if (um < 0.6) return 'haze and smoke';
  if (um < 3) return 'dust and volcanic haze';
  return 'cloud droplets';
}

/** The light the particles send sideways, and the beam left after a long path through them, as spectra. */
export function particleLight(um: number): { side: (nm: number) => number; beam: (nm: number) => number; ratio: number } {
  const at550 = scatterStrength(um, 550);
  const side = (nm: number) => sunlight(nm) * scatterStrength(um, nm);
  const beam = (nm: number) => sunlight(nm) * Math.exp((-3 * scatterStrength(um, nm)) / at550);
  return { side, beam, ratio: scatterStrength(um, 450) / scatterStrength(um, 650) };
}

// What the reader should work out: blue light is sent sideways because the
// particles are tiny next to a wavelength. Grow them and every color goes
// sideways alike, so the side light turns white and the beam keeps its color.
export const particlesFigure = figure(['droplet'], (_ctx, t) => {
  const [W, H, BEAM] = [400, 276, 96];
  const f = LOOK.frame(W, H, 3, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let um = 0.001;
  const rng = makeRng(4);
  // Particles, placed once; drawn bigger as they grow (not to scale).
  const spots = Array.from({ length: 40 }, (_, i) => [104 + (i % 10) * 18 + rng() * 14, 60 + Math.floor(i / 10) * 19 + rng() * 14] as const);
  const swatch = (x: number, w: number, fill: string, name: string, more: string) => [
    svg('rect', { x: x - w / 2, y: 178, width: w, height: 44, rx: 3, fill, stroke: INK.cream, 'stroke-width': 1 }),
    LOOK.cream(x, 241, name, { anchor: 'middle' }), LOOK.pale(x, 257, more, { anchor: 'middle' }),
  ];
  const paint = () => {
    const { side, beam, ratio } = particleLight(um);
    const sideCol = colourOf(side);
    const beamCol = colourOf(beam);
    const left = brightness(beam);
    const r = Math.max(1.5, Math.min(7, 1.6 + Math.log10(um / 0.001) * 1.5));
    const ray = blend([0, 0, W, 0], [[0, '#ffffff', 0.85], [0.24, '#ffffff', 0.8], [0.7, beamCol, 0.55], [1, beamCol, 0.5]]);
    const down = blend([0, BEAM + 30, 0, 178], [[0, sideCol, 0.4], [1, sideCol, 0.12]]);
    const most = Math.max(1, ratio);
    redraw(
      g, ray.node, down.node,
      svg('path', { d: `M124,${BEAM + 30} H240 L236,178 H128Z`, fill: down.fill }),
      svg('path', { d: `M306,${BEAM + 8} h40 l0,${178 - BEAM - 8} h-40Z`, fill: beamCol, opacity: 0.1 }),
      svg('rect', { x: 0, y: BEAM - 8, width: W, height: 16, fill: ray.fill }),
      ...spots.flatMap(([x, y]) => [svg('circle', { cx: x, cy: y, r: r * 2 + 1, fill: sideCol, opacity: 0.16 }), svg('circle', { cx: x, cy: y, r, fill: sideCol })]),
      LOOK.cream(14, 30, particleName(um), { as: 'title', color: LIGHT }),
      LOOK.pale(W - 14, 30, 'drawn far too big', { anchor: 'end' }),
      LOOK.cream(12, BEAM - 16, 'sunlight'),
      ...swatch(182, 108, sideCol, 'sent sideways', 'toward you'),
      ...swatch(326, 96, beamCol, `${left < 0.01 ? 'under 1' : Math.round(left * 100)}% left`, 'after a long path'),
      // How strongly blue and red are scattered, side by side.
      ...([['blue', ratio, 450], ['red', 1, 650]] as const).flatMap(([name, v, nm], i) => {
        const [x, tall] = [22 + i * 38, (v / most) * 52];
        return [svg('rect', { x, y: 222 - tall, width: 22, height: tall, fill: waveColour(nm) }), LOOK.cream(x + 11, 217 - tall, v.toFixed(1), { anchor: 'middle' }), LOOK.pale(x + 11, 241, name, { anchor: 'middle' })];
      }),
      svg('path', { d: 'M14,222 H90', stroke: INK.cream, 'stroke-width': 1.3 }),
      LOOK.pale(52, 257, 'scattered', { anchor: 'middle' }),
    );
    const name = particleName(um);
    f.readout.textContent = `${name[0].toUpperCase()}${name.slice(1)}, about ${um < 0.01 ? 'a third of a nanometer' : `${um < 1 ? um.toFixed(2) : um.toFixed(1)} micrometers`} across. They scatter blue light ${ratio >= 1.05 ? `${ratio.toFixed(1)} times as strongly as red` : ratio <= 0.95 ? `less than red (${ratio.toFixed(1)} times), so the beam left over turns bluish` : 'about as strongly as red: every color alike'}.`;
    if (um >= 8 && t.goal === 'droplet' && guessed()) t.done();
  };
  const size = slider('Particle size', { min: 0.001, max: 20, scale: 'log', value: um, show: (v) => (v < 0.01 ? 'molecule' : `${v < 1 ? v.toFixed(2) : v.toFixed(1)} µm`), onInput: (v) => { um = v; paint(); }, color: 'sky' });
  f.controls.append(size.node);
  const guessed = guessFirst(t, f, {
    ask: 'As the particles grow from molecules to cloud droplets, what happens to the light they send sideways?',
    options: ['It stays blue', 'It turns white', 'It turns red'],
    answer: 1,
    why: [
      'Only particles much smaller than a wavelength favor blue so strongly; bigger ones scatter more evenly.',
      'Particles many wavelengths across scatter every color about equally, so the side light turns white, as a cloud is.',
      'Red is what is left in the beam after blue has been scattered out. Side light favors red only slightly, and only for particles near one micrometer.',
    ],
    sliders: [size],
    reveal: 'done',
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** The sky's light at each wavelength: sunlight times Rayleigh's 1 / λ⁴, with the violet below 430 nm boosted by `violet`. */
export function skySpectrum(scatter: boolean, violet: number): (nm: number) => number {
  return (nm) => sunlight(nm) * (scatter ? (550 / nm) ** 4 : 1) * (nm < 430 ? violet : 1);
}

/** The wavelength where a spectrum is strongest, and where it looks brightest to the eye. */
export function peaks(spec: (nm: number) => number): { light: number; eye: number } {
  let light = WAVES[0];
  let bright = WAVES[0];
  for (const w of WAVES) {
    if (spec(w) > spec(light)) light = w;
    if (spec(w) * eye(w)[1] > spec(bright) * eye(bright)[1]) bright = w;
  }
  return { light, eye: bright };
}

// What the reader should work out: the sky does send violet, the most of all,
// but the eye weighs it at almost nothing, so more violet hardly shows.
export const skyMixFigure = figure(['violet'], (_ctx, t) => {
  const [W, H] = [400, 308];
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  let scatter = true;
  let violet = 1;
  const [x0, bw, tall] = [16, 4.1, 92];
  const [ONE, TWO] = [126, 266];
  const xOf = (nm: number) => x0 + ((nm - 380) / 5) * bw;
  const right = xOf(725);
  const paint = () => {
    const plain = skySpectrum(scatter, 1);
    const spec = skySpectrum(scatter, violet);
    const max = Math.max(...WAVES.map(spec));
    const seen = (w: number) => spec(w) * eye(w)[1];
    // The eye's chart keeps one scale, so what the extra violet adds to it can be seen for what it is.
    const maxSeen = Math.max(...WAVES.map((w) => plain(w) * eye(w)[1]));
    const p = peaks(spec);
    const col = colourOf(spec);
    const bars = (base: number, v: (w: number) => number) => WAVES.map((w) => svg('rect', { x: xOf(w).toFixed(1), y: (base - v(w) * tall).toFixed(1), width: bw + 0.2, height: (v(w) * tall).toFixed(1), fill: waveColour(w) }));
    const was = (base: number, v: (w: number) => number) => svg('path', { d: `M${WAVES.filter((w) => w <= 430).map((w) => `${(xOf(w) + bw / 2).toFixed(1)},${(base - v(w) * tall).toFixed(1)}`).join('L')}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, 'stroke-dasharray': '5 3' });
    const panel = (base: number) => svg('rect', { x: x0, y: base - tall, width: right - x0, height: tall, fill: '#ffffff', opacity: 0.4 });
    const floor = (base: number) => svg('path', { d: `M${x0},${base} H${right}`, stroke: INK.ink, 'stroke-width': 1.3 });
    const pane = blend([0, 34, 0, TWO], [[0, col], [1, col, 0.72]]);
    redraw(
      g, pane.node,
      LOOK.ink(x0, 24, scatter ? 'Light the air scatters toward you' : 'Sunlight, before the air'),
      panel(ONE), ...bars(ONE, (w) => spec(w) / max), floor(ONE),
      ...(violet > 1.05 ? [was(ONE, (w) => plain(w) / max), LOOK.soft(xOf(436), ONE - tall + 14, 'dashed: the real amount')] : []),
      LOOK.ink(x0, TWO - tall - 10, 'The same light, as bright as the eye sees it'),
      panel(TWO), ...bars(TWO, (w) => seen(w) / maxSeen), floor(TWO),
      ...[400, 500, 600, 700].flatMap((w) => [svg('path', { d: `M${xOf(w)},${TWO} v5`, stroke: INK.ink, 'stroke-width': 1.2 }), LOOK.soft(xOf(w), TWO + 19, String(w), { anchor: 'middle' })]),
      LOOK.soft(right, TWO + 35, 'wavelength, nm', { anchor: 'end' }),
      svg('rect', { x: 316, y: ONE - tall, width: 68, height: TWO - ONE + tall, rx: 3, fill: '#ffffff' }),
      svg('rect', { x: 316, y: ONE - tall, width: 68, height: TWO - ONE + tall, rx: 3, fill: pane.fill, stroke: INK.ink, 'stroke-width': 1.3 }),
      LOOK.ink(350, TWO + 19, scatter ? 'the sky' : 'sunlight', { anchor: 'middle' }), LOOK.soft(350, TWO + 35, 'you see', { anchor: 'middle' }),
    );
    const hue = dominantWave(spec);
    f.readout.textContent = !scatter
      ? 'Without scattering this is sunlight itself, which the eye sees as white.'
      : `The strongest light is at ${p.light} nm, in the violet, yet the eye matches the whole mixture to pure light of about ${Number.isNaN(hue) ? '?' : hue} nm, a pale blue.${violet > 1 ? ` With ${violet.toFixed(1)} times the violet it only tints toward lavender, because the eye barely registers that end.` : ''}`;
    if (scatter && violet >= 3.9 && t.goal === 'violet') t.done();
  };
  const v = slider('Extra violet', { min: 1, max: 4, step: 0.1, value: violet, show: (x) => `× ${x.toFixed(1)}`, onInput: (x) => { violet = x; paint(); }, color: 'violet' });
  const sw = toggles(['Scattering'], [true], (on) => { scatter = on[0]; paint(); });
  f.controls.append(sw.node, v.node);
  paint();
  return f.node;
});
