// Lesson 2, Red sunsets and the green flash: the beam's path through the air
// and what survives it; the stacked coloured images of the setting Sun in its
// last seconds; and the red Moon of a lunar eclipse. Clouds after sunset are
// in afterglow.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glowLine } from '../../../../models/diagram-art/src/lines';
import { COL, figure, player, sig, slider, toggles } from './kit';
import { airMass, brightness, colourOf, horizonLift, rayleighDepth, throughAir, waveColour } from './light';
import { EARTH, INK, LIGHT, LOOK, blend, clip, halo, sky } from './look';

/** The wavelengths whose share of the beam the path figure shows as bars. */
const BARS = [420, 460, 500, 540, 580, 620, 660, 700];

/** The fraction of light at `nm` that crosses the air with the Sun `deg` up and haze depth `haze`. */
export const transmitted = (nm: number, deg: number, haze: number) => Math.exp(-airMass(deg) * (rayleighDepth(nm) + haze * (nm / 550) ** -1.3));

// What the reader should work out: a low Sun is red because its light takes
// the long way through the air, and what the air scatters out on the way is
// mostly blue.
export const pathFigure = figure(['horizon'], (_ctx, t) => {
  const [W, H, CUT] = [400, 312, 202];
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  let h = 50;
  let haze = 0.005;
  // The Earth as a circle of radius R, with an atmosphere A thick, drawn far thicker than it is.
  const [R, A] = [700, 72];
  const O: [number, number] = [262, 176];
  const C: [number, number] = [O[0], O[1] + R];
  const air = blend([0, O[1] - A, 0, O[1] + 40], [[0, '#a9c6ee', 0.5], [1, '#7ea6de']]);
  const top = clip(svg('rect', { x: 0, y: 0, width: W, height: CUT }));
  f.svg.append(top.node, air.node, svg('g', { 'clip-path': top.path },
    svg('circle', { cx: C[0], cy: C[1], r: R + A, fill: air.fill }),
    svg('circle', { cx: C[0], cy: C[1], r: R, fill: '#5b4f78' })), g);
  const paint = () => {
    const a = (h * Math.PI) / 180;
    const d: [number, number] = [-Math.cos(a), -Math.sin(a)];
    // Where the ray toward the Sun leaves the top of the air.
    const [ox, oy] = [O[0] - C[0], O[1] - C[1]];
    const b = ox * d[0] + oy * d[1];
    const s = -b + Math.sqrt(b * b - (ox * ox + oy * oy - (R + A) ** 2));
    const far = Math.min(236, h > 1 ? (O[1] - 22) / Math.sin(a) : 236);
    const at = (k: number): [number, number] => [O[0] + d[0] * k, O[1] + d[1] * k];
    const [edge, sun] = [at(Math.min(s, far)), at(far)];
    const beam = throughAir(h, haze);
    const col = colourOf(beam);
    const bright = brightness(beam);
    // Its color fades from white to what is left, along the way through the air.
    const ray = blend([...edge, ...O], [[0, '#fffdf4'], [1, col]]);
    const path = `M${edge.join(',')} L${O.join(',')}`;
    const label = at(Math.min(s, far) * 0.5);
    redraw(
      g, ray.node,
      ...(s < far ? [svg('path', { d: `M${sun.join(',')} L${edge.join(',')}`, stroke: '#ffffff', 'stroke-width': 5, opacity: 0.9 }), svg('path', { d: `M${sun.join(',')} L${edge.join(',')}`, stroke: LOOK.deep(COL.sun), 'stroke-width': 1.2, 'stroke-dasharray': '5 4' })] : []),
      svg('path', { d: path, stroke: INK.ink, 'stroke-width': 8.4, 'stroke-linecap': 'round' }), svg('path', { d: path, stroke: ray.fill, 'stroke-width': 6, 'stroke-linecap': 'round' }),
      svg('circle', { cx: sun[0], cy: sun[1], r: 19, fill: '#ffffff', opacity: 0.5 }),
      svg('circle', { cx: sun[0], cy: sun[1], r: 13, fill: col, stroke: INK.ink, 'stroke-width': 1.3 }),
      svg('circle', { cx: O[0], cy: O[1] - 1, r: 4.6, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.4 }),
      LOOK.ink(O[0] + 11, O[1] - 6, 'you'),
      LOOK.ink(W - 12, 24, `${sig(airMass(h))} × the air overhead`, { as: 'title', anchor: 'end' }),
      ...(h < 40 ? [LOOK.ink(label[0] + 8, label[1] - 14, 'the way through', { anchor: 'middle' })] : [LOOK.ink(label[0] - 14, label[1] + 10, 'the way through', { anchor: 'end' })]),
      LOOK.soft(W - 12, 152, 'the air', { anchor: 'end', color: INK.ink }),
      LOOK.ink(14, CUT + 21, 'How much of each color gets through'),
      ...BARS.flatMap((w, i) => {
        const [tr, x] = [transmitted(w, h, haze), 16 + i * 46.5];
        return [
          svg('rect', { x, y: 244, width: 40, height: 42, fill: '#ffffff', opacity: 0.5 }),
          svg('rect', { x, y: 286 - tr * 42, width: 40, height: Math.max(0.8, tr * 42), fill: waveColour(w) }),
          svg('path', { d: `M${x},286 h40`, stroke: INK.ink, 'stroke-width': 1.3 }),
          LOOK.ink(x + 20, 240, `${tr < 0.01 ? '<1' : Math.round(tr * 100)}%`, { anchor: 'middle' }),
          LOOK.soft(x + 20, 302, i ? String(w) : '420 nm', { anchor: 'middle' }),
        ];
      }),
    );
    // How far blue has fallen behind red, which is what the Sun's color turns on.
    const lag = transmitted(460, h, haze) / transmitted(700, h, haze);
    f.readout.textContent = `Sun ${h.toFixed(h < 5 ? 1 : 0)}° up: its light crosses ${sig(airMass(h))} air masses and arrives at ${bright < 0.01 ? 'under 1' : Math.round(bright * 100)}% of its brightness above the air. ${lag < 0.03 ? 'Blue is almost gone; the Sun is red.' : lag < 0.36 ? 'Blue is thinning out; the Sun is yellow to orange.' : 'Every color still gets through well; the Sun is white.'}`;
    if (h <= 0.5 && t.goal === 'horizon') t.done();
  };
  f.controls.append(
    slider('Sun height', { min: 0, max: 60, step: 0.5, value: h, show: (v) => `${v}°`, onInput: (v) => { h = v; paint(); }, color: 'sun' }).node,
    slider('Haze and smoke', { min: 0.005, max: 1.5, scale: 'log', value: haze, show: (v) => (v < 0.08 ? 'clean' : v < 0.3 ? 'hazy' : v < 0.8 ? 'smoky' : 'thick smoke'), onInput: (v) => { haze = v; paint(); }, color: 'soft' }).node,
  );
  paint();
  return f.node;
});

/** How far above the red image the green and blue images of the setting Sun sit, in arcseconds. */
export const OFFSETS = { green: horizonLift(530) - horizonLift(650), blue: horizonLift(450) - horizonLift(530) };

/** How bright each image is on the horizon, relative to the red one, softened as the eye adapts to a dim sky. */
export function imageBrightness(extinction: boolean): { red: number; green: number; blue: number } {
  if (!extinction) return { red: 1, green: 1, blue: 1 };
  const tr = (nm: number) => transmitted(nm, 0, 0.05);
  const k = (nm: number) => Math.min(1, (tr(nm) / tr(650)) ** 0.35);
  return { red: 1, green: k(530), blue: k(450) };
}

// What the reader should work out: the air lifts the green picture of the Sun
// a little higher than the red one, so green sets last, and blue, higher
// still, never shows because the long path has scattered it away.
export const flashFigure = figure(['green'], (ctx, t) => {
  const [W, H, HZ, R, CX] = [400, 272, 206, 160, 168];
  const f = LOOK.frame(W, H, 3, LOOK.dusk);
  const up = clip(svg('rect', { x: 0, y: 0, width: W, height: HZ }));
  const g = svg('g');
  const suns = svg('g', { 'clip-path': up.path });
  const sea = blend([0, HZ, 0, H], [[0, '#3a4a86'], [1, '#17204a']]);
  f.svg.append(up.node, sea.node, sky(W, HZ, ['#2c2458', '#6b4678', '#b9696f'], 0.1), suns,
    svg('rect', { x: 0, y: HZ, width: W, height: H - HZ, fill: sea.fill }), g);
  let time = -4;
  let extinction = true;
  let mirage = false;
  /** Pixels per arcsecond, with the images pulled apart about a dozen times wider than they are. */
  const PX = 0.3125 * 12;
  /** The Sun sinks about 10 arcseconds a second at Seattle; drawn at the same exaggerated scale. */
  const RATE = 10 * PX;
  const paint = () => {
    const k = mirage ? 3 : 1;
    const yRed = HZ + RATE * time;
    const tops = { red: yRed, green: yRed - OFFSETS.green * PX * k, blue: yRed - (OFFSETS.green + OFFSETS.blue) * PX * k };
    const b = imageBrightness(extinction);
    const showing = (['blue', 'green', 'red'] as const).filter((c) => tops[c] < HZ && b[c] > 0.2);
    const last = showing.length === 1 ? showing[0] : showing.length ? 'mixed' : 'none';
    // Where the three pictures overlap their light adds up; only the rims show one color.
    const fills = extinction ? { red: '#ffa94f', green: '#35c46a', blue: '#5b7dff' } : { red: '#fff1cf', green: '#5fd0cf', blue: '#5b7dff' };
    const side = 0.62; // where along each rim its name's line starts, radians from the top
    const names = ([['blue', extinction ? 'blue: scattered away' : 'blue on top', '#a9b8ff'], ['green', 'green', '#7fe0a0'], ['red', extinction ? 'all three: yellow-orange' : 'all three: white', '#ffd2a0']] as const)
      .map(([c, text, color], i) => {
        const y = tops[c] + R - R * Math.cos(side - i * 0.12);
        return { c, text, color, x: CX + R * Math.sin(side - i * 0.12), y: y + (c === 'red' ? 7 : 5) };
      }).filter((n) => n.y > 6 && n.y < HZ - 3);
    suns.replaceChildren(
      halo(CX, HZ, last === 'none' ? 90 : 190, '#ffb27a', last === 'none' ? 0.5 : 1),
      ...(['blue', 'green', 'red'] as const).map((c) => svg('circle', { cx: CX, cy: tops[c] + R, r: R, fill: fills[c], opacity: Math.max(c === 'blue' ? 0.22 : 0.5, b[c]) })),
    );
    let floor = 0;
    redraw(
      g,
      svg('path', { d: `M0,${HZ} H${W}`, stroke: INK.cream, 'stroke-width': 1.3 }),
      ...[0, 1, 2, 3].map((i) => svg('path', { d: `M${CX - 60 + i * 13},${HZ + 11 + i * 13} h${120 - i * 26}`, stroke: last === 'none' ? '#8f94c4' : last === 'green' ? '#7fe0a0' : '#ffc890', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.55 })),
      ...names.flatMap((n) => {
        const y = Math.max(n.y, floor + 17, 40);
        floor = y;
        const line = `M${n.x.toFixed(1)},${n.y.toFixed(1)} L${W - 104},${(y - 4).toFixed(1)} h4`;
        const [one, two] = n.text.split(': ');
        floor = two ? y + 14 : y;
        return [svg('path', { d: line, fill: 'none', stroke: '#1b1740', 'stroke-width': 3.4, opacity: 0.6 }), svg('path', { d: line, fill: 'none', stroke: n.color, 'stroke-width': 1.3 }),
          LOOK.cream(W - 96, y, two ? `${one}:` : one, { color: n.color, edge: '#2c2458' }), ...(two ? [LOOK.cream(W - 96, y + 14, two, { color: n.color, edge: '#2c2458' })] : [])];
      }),
      LOOK.pale(12, HZ + 22, 'sea horizon', { color: INK.cream }),
      LOOK.cream(12, 22, mirage ? 'with a mirage layer' : 'ordinary air'),
    );
    const said = { red: 'red', green: 'green', blue: 'blue', mixed: extinction ? 'yellow-orange, the colors overlapping' : 'white, the colors overlapping, with a blue rim', none: 'gone: the Sun has set' } as const;
    f.readout.textContent = `${time < 0 ? `${(-time).toFixed(1)} s before the red image sets` : `${time.toFixed(1)} s after the red image has set`}. The last of the Sun is ${last === 'mixed' && time >= 0 ? 'green, with a blue rim' : said[last]}.`;
    if (extinction && last === 'green' && t.goal === 'green') t.done();
  };
  const s = slider('Seconds', { min: -4, max: 4, step: 0.1, value: time, show: (v) => `${v.toFixed(1).replace('-', '−')} s`, onInput: (v) => { time = v; paint(); }, color: 'sun' });
  const p = player(s, ctx, { seconds: 8 });
  const sw = toggles(['Air scatters the blue', 'Mirage layer'], [true, false], (on) => { extinction = on[0]; mirage = on[1]; paint(); });
  f.controls.append(sw.node, p.node, s.node);
  paint();
  return f.node;
});

/** A total eclipse of the Moon: sunlight bent through the Earth's air into its shadow, lighting the Moon red. */
export function eclipseStill() {
  const [W, H, Y, EX, ER, MX] = [400, 262, 92, 148, 38, 330];
  const st = LOOK.still(W, H, LOOK.dusk);
  const red = '#e8694a';
  const cone = blend([EX, 0, W, 0], [[0, '#03051a', 0.95], [1, '#03051a', 0.7]]);
  const dark = blend([EX, 0, EX + ER, 0], [[0, '#06091f', 0], [0.35, '#06091f', 0.72], [1, '#06091f', 0.85]]);
  const sunbeam = (s: 1 | -1) => {
    const y = Y + s * (ER + 2);
    return [glowLine(`M58,${Y + s * 26} L${EX - 14},${y}`, LIGHT, 1.6, 0.9), glowLine(`M${EX - 14},${y} Q${EX + 10},${y + s} ${EX + 40},${Y + s * (ER - 8)} L${MX - 8},${Y + s * 4}`, red, 1.8, 0.95)];
  };
  // The Earth as the Moon sees it.
  const [VX, VY, VR] = [330, 210, 24];
  st.svg.append(
    cone.node, dark.node,
    svg('path', { d: `M${EX},${Y - ER} L${W},${Y - 12} V${Y + 12} L${EX},${Y + ER}Z`, fill: cone.fill }),
    halo(18, Y, 74, COL.sun, 1.3), svg('circle', { cx: 18, cy: Y, r: 32, fill: COL.sun }),
    ...sunbeam(-1), ...sunbeam(1),
    svg('circle', { cx: EX, cy: Y, r: ER + 3.4, fill: 'none', stroke: '#9cc4f0', 'stroke-width': 3, opacity: 0.55 }),
    svg('circle', { cx: EX, cy: Y, r: ER, fill: EARTH }), svg('path', { d: `M${EX},${Y - ER} a${ER},${ER} 0 0 1 0,${2 * ER}Z`, fill: dark.fill }),
    halo(MX, Y, 26, red, 0.8), svg('circle', { cx: MX, cy: Y, r: 11, fill: '#b04a34' }), svg('path', { d: `M${MX + 3},${Y - 10.5} a11,11 0 0 1 0,21 a16,16 0 0 0 0,-21Z`, fill: '#5e2430', opacity: 0.6 }),
    LOOK.cream(12, Y + 58, 'the Sun'),
    LOOK.cream(EX, Y + 62, 'the Earth, ringed by its air', { anchor: 'middle' }),
    LOOK.cream(MX, Y - 32, 'the Moon,', { anchor: 'middle' }), LOOK.cream(MX, Y - 17, 'in the shadow', { anchor: 'middle' }),
    svg('path', { d: `M${MX},${Y + 15} V${VY - VR - 12}`, stroke: INK.pale, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }),
    halo(VX, VY, VR + 12, red, 1), svg('circle', { cx: VX, cy: VY, r: VR, fill: '#05071c', stroke: red, 'stroke-width': 2.6 }),
    LOOK.cream(VX - VR - 16, VY - 10, 'What the Moon sees:', { anchor: 'end' }), LOOK.pale(VX - VR - 16, VY + 6, 'a black Earth in a red ring of every', { anchor: 'end' }), LOOK.pale(VX - VR - 16, VY + 21, 'sunrise and sunset at once', { anchor: 'end' }),
  );
  return { node: st.node };
}
