// Lesson 1, Why is the sky blue?: particles of a chosen size scattering
// sunlight (guess first: what happens to the side light as they grow), and
// the sky's mixture of colours as the air scatters it and the eye weighs it,
// with the violet turned up.

import { svg } from 'didactics/dom';
import { label, line, redraw, small } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, toggles } from './kit';
import { brightness, colourOf, dominantWave, eye, sunlight, WAVES, waveColour } from './light';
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

export const particlesFigure = figure(['droplet'], (_ctx, t) => {
  const f = frame(400, 250, 3);
  const g = svg('g');
  f.svg.append(svg('rect', { x: 0, y: 0, width: 400, height: 250, rx: 8, fill: COL.night }), g);
  let um = 0.001;
  // Particles, placed once; drawn bigger as they grow (not to scale).
  const spots = Array.from({ length: 40 }, (_, i) => [120 + ((i * 53) % 150), 60 + ((i * 37) % 70)]);
  const paint = () => {
    const { side, beam, ratio } = particleLight(um);
    const sideCol = colourOf(side);
    const beamCol = colourOf(beam);
    const left = brightness(beam);
    const r = Math.max(1, Math.min(7, 1.2 + Math.log10(um / 0.001) * 1.6));
    redraw(
      g,
      line(10, 95, 390, 95, '#fffbe8', 10, { opacity: 0.25 }),
      label(14, 80, 'sunlight', { fill: '#fffbe8', size: 'small' }),
      ...spots.map(([x, y]) => svg('circle', { cx: x, cy: y, r, fill: sideCol, opacity: 0.85 })),
      svg('rect', { x: 120, y: 165, width: 120, height: 50, rx: 6, fill: sideCol }),
      small(180, 232, 'sent sideways', { anchor: 'middle', fill: '#e8ecf5' }),
      line(180, 140, 180, 162, sideCol, 2, { 'stroke-dasharray': '3 3' }),
      svg('rect', { x: 290, y: 165, width: 90, height: 50, rx: 6, fill: beamCol }),
      small(335, 160, `${left < 0.01 ? '<1' : Math.round(left * 100)}% left`, { anchor: 'middle', fill: '#e8ecf5' }),
      small(335, 232, 'beam after a long path', { anchor: 'middle', fill: '#e8ecf5' }),
      label(200, 26, particleName(um), { anchor: 'middle', fill: '#fffbe8', bold: true }),
    );
    f.readout.textContent = `${particleName(um)}, about ${um < 0.01 ? 'a third of a nanometre' : `${um < 1 ? um.toFixed(2) : um.toFixed(1)} micrometres`} across. They scatter blue light ${ratio >= 1.05 ? `${ratio.toFixed(1)} times as strongly as red` : ratio <= 0.95 ? `less than red (${ratio.toFixed(1)} times), so the beam left over turns bluish` : 'about as strongly as red: every colour alike'}.`;
    if (um >= 8 && t.goal === 'droplet' && guessed()) t.done();
  };
  const size = slider('Particle size', { min: 0.001, max: 20, scale: 'log', value: um, show: (v) => (v < 0.01 ? 'molecule' : `${v < 1 ? v.toFixed(2) : v.toFixed(1)} µm`), onInput: (v) => { um = v; paint(); }, color: 'sky' });
  f.controls.append(size.node);
  const guessed = guessFirst(t, f, {
    ask: 'As the particles grow from molecules to cloud droplets, what happens to the light they send sideways?',
    options: ['It stays blue', 'It turns white', 'It turns red'],
    answer: 1,
    why: [
      'Only particles much smaller than a wavelength favour blue so strongly; bigger ones scatter more evenly.',
      'Particles many wavelengths across scatter every colour about equally, so the side light turns white, as a cloud is.',
      'Red is what is left in the beam after blue has been scattered out; the side light never favours red.',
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

export const skyMixFigure = figure(['violet'], (_ctx, t) => {
  const f = frame(400, 270, 3);
  const g = svg('g');
  f.svg.append(g);
  let scatter = true;
  let violet = 1;
  const x0 = 40;
  const bw = 4.6;
  const xOf = (nm: number) => x0 + ((nm - 380) / 5) * bw;
  const paint = () => {
    const spec = skySpectrum(scatter, violet);
    const max = Math.max(...WAVES.map(spec));
    const seen = (w: number) => spec(w) * eye(w)[1];
    const maxSeen = Math.max(...WAVES.map(seen));
    const p = peaks(spec);
    const col = colourOf(spec);
    redraw(
      g,
      small(x0, 16, scatter ? 'Light the air scatters toward you, by wavelength' : 'Sunlight, by wavelength', { bold: true }),
      ...WAVES.map((w) => svg('rect', { x: xOf(w), y: 110 - (spec(w) / max) * 88, width: bw - 0.8, height: (spec(w) / max) * 88, fill: waveColour(w) })),
      line(x0, 110, xOf(720), 110, COL.soft, 1),
      small(x0, 132, 'How bright each part looks to the eye', { bold: true }),
      ...WAVES.map((w) => svg('rect', { x: xOf(w), y: 225 - (seen(w) / maxSeen) * 88, width: bw - 0.8, height: (seen(w) / maxSeen) * 88, fill: waveColour(w) })),
      line(x0, 225, xOf(720), 225, COL.soft, 1),
      ...[400, 500, 600, 700].map((w) => small(xOf(w), 240, `${w} nm`, { anchor: 'middle' })),
      svg('rect', { x: 352, y: 60, width: 40, height: 140, rx: 6, fill: col, stroke: COL.ink, 'stroke-width': 1 }),
      small(372, 214, 'looks', { anchor: 'middle' }),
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
