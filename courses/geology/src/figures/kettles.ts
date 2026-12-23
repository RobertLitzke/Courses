// Lesson 17, A lake with no river: a drumlin field in western New York lit
// from a sun the reader moves; the crust pressed down under an ice sheet and
// rising again after it melts; and how a buried block of ice leaves a kettle.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { hillshade, loadRelief, mapView, reliefFor, type Relief } from 'didactics/maps';
import { asset } from '../asset';
import { axes } from '../../../../models/diagram-art/src/axes';
import { smooth } from '../../../../models/diagram-art/src/lines';
import { COL, dial, figure, frame, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { along, arrow, FILL, measure, said, shape, tuck } from './pieces';

const W = 400;

// ---- Drumlins under a moving sun ------------------------------------------------------

const DRUMLINS = 'maps/drumlins';
/** The compass bearing of the drumlins' long axes, a little west of north. */
const AXIS = 345;
/** How far the light is from shining along the drumlins, in degrees: 0 along them, 90 straight across. */
export const across = (az: number): number => 90 - Math.abs(((az - AXIS + 360) % 180) - 90);

export const sunFigure = figure(['lit'], (_ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 3 });
  let az = 345;
  let relief: Relief | null = null;
  let view: ReturnType<typeof mapView> | null = null;
  let isOpen: () => boolean = () => false;
  const marks = svg('g');
  const paint = () => {
    if (!relief || !view) return;
    view.paint({ shade: hillshade(relief, { azimuth: az, altitude: 25 }, 2.5), relief: 0.8, ground: '#fbf6ea' });
    const dir = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(az / 45) % 8];
    const d = across(az);
    if (!isOpen()) return;
    // Which way the ice went, once the light has shown it.
    const [mx, my] = [view.svg.viewBox.baseVal?.width || 0, view.svg.viewBox.baseVal?.height || 0];
    const [dx, dy] = [Math.sin((165 * Math.PI) / 180) * my * 0.3, -Math.cos((165 * Math.PI) / 180) * my * 0.3];
    redraw(marks, ...(d > 55 && mx ? [
      arrow(mx - 60 - dx, my / 2 - dy, mx - 60 + dx, my / 2 + dy, '#fffaf0', 7), arrow(mx - 60 - dx, my / 2 - dy, mx - 60 + dx, my / 2 + dy, LOOK.deep(COL.water), 4),
      LOOK.ink(mx - 60 + dx - 14, my / 2 + dy - 4, 'the ice moved', { anchor: 'end', edge: '#fffaf0' })] : []));
    f.readout.textContent = d < 30
      ? `Light from the ${dir}, nearly along the hills’ long axes: they almost vanish, because the light grazes their sides equally.`
      : d > 55
        ? `Light from the ${dir}, across the hills: each stands out, a smooth whaleback a kilometer or two long, blunt to the north and tapering south. The ice came from the north.`
        : `Light from the ${dir}. The hills show, but not as clearly as they could.`;
    if (d > 55 && t.goal === 'lit') t.done();
  };
  const sun = dial('Sun from', { value: az, labels: 'compass', show: (v) => `${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(v / 45) % 8]} (${v}°)`, onInput: (v) => { az = v; paint(); }, color: 'young' });
  f.controls.append(sun.node);
  isOpen = guessFirst(t, f, {
    ask: 'This is a lidar-style map of farmland near Palmyra, New York, lit from the north-northwest. The ice sheet that covered it left the low hills you can barely see. Which way did the ice move? Guess first, then move the sun.',
    options: ['From north to south', 'From south to north', 'From west to east'],
    answer: 0, reveal: 'done',
    sliders: [sun],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['north to south', 'south to north', 'west to east'][guess]}. Move the sun until the hills stand out, and look at their shapes.`;
    },
  });
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), DRUMLINS).then((r) => {
      relief = r;
      view = mapView(r, { alt: 'A shaded relief map of the drumlin field near Palmyra, New York: dozens of smooth, elongated hills, each a kilometre or two long, all aligned a little west of north.' });
      holder.replaceChildren(view.node, el('p.map-credit', {}, `Heights: ${r.meta.credit}`));
      view.svg.append(marks);
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});

// ---- The crust under an ice sheet -------------------------------------------------------

/** Ice is about 0.3 times as dense as the mantle rock that has to flow aside. */
const ICE_OVER_MANTLE = 917 / 3300;
/** How long the rebound takes to fall to 1/e of what is left, thousand years. */
const RELAX = 4.5;

// What it is for: seeing that ice sinks the crust by about 0.3 of its own
// thickness, and that the rise after it melts starts fast and slows. The
// section shows the first; the curve under it shows the second.
export const reboundFigure = figure(['raised'], (ctx, t) => {
  const FOOT = 204;
  const H = 322;
  const f = LOOK.frame(W, H, 3);
  f.svg.setAttribute('aria-label', 'A section through crust floating on the mantle. An ice sheet presses it down; when the ice melts it rises again, lifting an old beach above the sea. A graph below shows how far the crust has risen in the 20,000 years after the melt.');
  const g = svg('g');
  f.svg.append(g);
  let ice = 0;
  let kyr = 0;
  const SURF = 96;
  const KM = 26; // px per km, for the ice and the sinking alike
  const CRUST = 30;
  const shape_ = (x: number) => Math.exp(-(((x - 200) / 130) ** 2));
  const HILL_C = 34;
  const HILL_W = 30;
  const hillHeight = (x: number) => (Math.abs(x - HILL_C) >= HILL_W ? 0 : 20 * (1 + Math.cos((Math.PI * (x - HILL_C)) / HILL_W)));
  /** Where the sea met the hill's inland flank just after the melt, for a crust sunk by `sink` km. */
  const beachX = (sink: number) => {
    for (let x = HILL_C; x <= HILL_C + HILL_W; x += 0.5) if (sink * KM * shape_(x) >= hillHeight(x)) return x;
    return HILL_C + HILL_W;
  };
  const chart = axes(LOOK, { x: 48, y: 236, w: 334, h: 50,
    across: { from: 0, to: 20, marks: [0, 5, 10, 15, [20, '20,000 years']] },
    up: { from: 0, to: 900, marks: [0, [450, ''], [900, '900 m']], name: 'how far the crust has risen since the melt' } });
  tuck(chart.ground, 392, '20,000 years');
  const paint = () => {
    const sink = ICE_OVER_MANTLE * (ice / 1000); // km, at equilibrium under the ice
    const melted = kyr > 0;
    const left = melted ? sink * Math.exp(-kyr / RELAX) : sink;
    const ground = (x: number) => SURF + left * KM * shape_(x);
    // A coastal hill beyond the ice edge. It is always there and rides up and down with the
    // crust, so after the melt it carries the beach the sea cut when the ice left.
    const hill = (x: number) => ground(x) - hillHeight(x);
    const moho = along((x) => ground(x) + CRUST, 0, W);
    const parts: (SVGElement | null)[] = [
      shape([[0, FOOT], ...moho, [W, FOOT]], COL.mantle),
      bed(along(hill, 0, W, 4), moho, COL.landCrust, 4),
      svg('polyline', { points: said(along(hill, 0, W, 4)), fill: 'none', stroke: INK, 'stroke-width': 1.6 }),
      LOOK.ink(12, FOOT - 9, 'mantle: hot rock that flows, very slowly'),
      LOOK.ink(12, SURF + 23, 'crust'),
    ];
    if (!melted && ice > 0) {
      const top = along((x) => ground(x) - (ice / 1000) * KM * Math.sqrt(Math.max(0, 1 - ((x - 200) / 120) ** 2)), 80, 320);
      parts.push(shape([...top, ...along(ground, 80, 320).reverse()], FILL.ice, { stroke: FILL.iceEdge, 'stroke-width': 1.3 }));
      parts.push(LOOK.ink(200, Math.min(SURF - 12, ground(200) - (ice / 1000) * KM * 0.55), `ice, ${(ice / 1000).toFixed(1)} km thick`, { anchor: 'middle', edge: FILL.ice }));
      if (left * KM > 5) parts.push(measure(200, SURF, ground(200), LOOK.deep(COL.heat)), LOOK.ink(208, ground(200) + 18, `▼ ${Math.round(sink * 1000)} m`, { color: LOOK.deep(COL.heat), edge: COL.landCrust }));
      for (const s of [-1, 1]) parts.push(arrow(200 + s * 40, 172, 200 + s * 110, 172, LOOK.deep(COL.heat)));
    }
    if (melted && sink > 0) {
      // The beach the sea cut on the hill's flank when the ice had just gone, lifted since.
      const bx = beachX(sink);
      const raised = (sink - left) * shape_(bx) * 1000;
      const by = hill(bx);
      const blue = LOOK.deep(COL.water);
      parts.push(
        line(bx - 6, by, bx + 12, by, blue, 2.4),
        LOOK.ink(bx + 26, by - 22, `beach cut when the ice left, now ▲ ${Math.round(raised)} m`, { color: blue }),
        svg('path', { d: `M${bx + 23},${by - 22}L${bx + 8},${by - 4}`, stroke: blue, 'stroke-width': 1.3 }),
        arrow(200, FOOT - 34, 200, ground(200) + 6, LOOK.deep(COL.heat), 2.4),
      );
      for (const s of [-1, 1]) parts.push(arrow(200 + s * 110, 172, 200 + s * 40, 172, LOOK.deep(COL.heat)));
    }
    parts.push(line(0, SURF, W, SURF, LOOK.deep(COL.water), 1, { 'stroke-dasharray': '4 3' }), LOOK.soft(W - 10, SURF - 6, 'sea level', { anchor: 'end', color: LOOK.deep(COL.water) }));
    // The rise, against time: the whole curve pale, the part that has passed firm.
    const risen = (k: number) => sink * 1000 * (1 - Math.exp(-k / RELAX));
    const run = (to: number) => Array.from({ length: Math.round(to * 4) + 1 }, (_, i) => [i / 4, risen(i / 4)] as const);
    const purple = LOOK.deep(COL.old);
    parts.push(svg('rect', { y: FOOT, width: W, height: H - FOOT, fill: LOOK.paper[0] }), line(0, FOOT, W, FOOT, INK, 1.2), ...chart.ground,
      ice > 0 ? chart.curve([[0, sink * 1000], [20, sink * 1000]], purple, 1.3, '4 4') : null,
      ice > 0 ? LOOK.soft(382, chart.Y(sink * 1000) + (sink > 0.42 ? 15 : -5), 'all the way back', { anchor: 'end', color: purple }) : null,
      ...(melted && ice > 0 ? [chart.curve(run(20), purple, 1.3), chart.curve(run(kyr), purple), chart.dot(kyr, risen(kyr), COL.old, 5)] : []));
    redraw(g, ...parts);
    const rate = (left / RELAX) * 1000; // km per thousand years is m a year; this is mm a year
    f.readout.textContent = ice === 0
      ? 'Crust floating on the mantle, before the ice. Pile an ice sheet on it.'
      : !melted
        ? `${(ice / 1000).toFixed(1)} km of ice presses the crust about ${Math.round(sink * 1000)} m down; the mantle beneath flows slowly aside. Now melt the ice and let time pass.`
        : `${(kyr * 1000).toLocaleString('en')} years after the ice melted, the crust has risen ${Math.round((sink - left) * 1000)} m and is still rising ${(rate).toFixed(1)} mm a year, with ${Math.round(left * 1000)} m to go.`;
    if (melted && ice >= 1500 && kyr >= 8 && t.goal === 'raised') t.done();
  };
  const is = slider('Ice sheet', 0, 3000, 100, 0, (v) => `${(v / 1000).toFixed(1)} km thick`, (v) => { ice = v; paint(); }, 'water');
  const ts = slider('After the melt', 0, 20, 0.5, 0, (v) => (v === 0 ? 'ice still there' : `${(v * 1000).toLocaleString('en')} years`), (v) => { kyr = v; paint(); }, 'old');
  f.controls.append(is.node, player(ts, ctx).node, ts.node);
  paint();
  return f.node;
});

// ---- How a kettle forms: a still ----------------------------------------------------------

export const kettleStill = () => {
  const H = 200;
  const { node, svg: s } = LOOK.still(W, H);
  const PANEL = 124;
  const FOOT = 164;
  const WET = 104;
  const TOP = 82;
  /** One moment: `sag` is how far the ground has slumped, `ice` the half width and the top and foot of what is left of the block. */
  const panel = (i: number, lines: [string, string], sag: number, ice: [number, number, number] | null): (SVGElement | null)[] => {
    const x0 = 8 + i * (PANEL + 6);
    const mid = x0 + PANEL / 2;
    const top = (x: number) => TOP + sag * Math.exp(-(((x - mid) / 25) ** 4));
    const edge = along(top, x0, x0 + PANEL, 2);
    const wetX = edge.filter(([, y]) => y > WET);
    const blue = LOOK.deep(COL.water);
    return [
      bed(edge, [[x0, FOOT], [x0 + PANEL, FOOT]], FILL.gravel, i + 2),
      // Layers of outwash: laid flat, and let down where the ice went.
      ...[16, 32, 48, 64].map((d) => svg('path', { d: smooth(along((x) => top(x) + d + (ice && i === 0 ? 0 : -sag * Math.min(1, d / 74) * Math.exp(-(((x - mid) / 25) ** 4))), x0, x0 + PANEL, 6)), fill: 'none', stroke: '#fff4dc', 'stroke-width': 0.9, opacity: 0.75 })),
      sag > 30 && wetX.length ? shape([[wetX[0][0], WET], ...wetX, [wetX[wetX.length - 1][0], WET]], COL.water, { opacity: 0.85 }) : null,
      line(x0, WET, x0 + PANEL, WET, blue, 1.2, { 'stroke-dasharray': '4 3' }),
      ice ? svg('path', { d: `M${mid - ice[0]},${ice[2] - 4} L${mid - ice[0] + 5},${ice[1] + 4} L${mid - ice[0] * 0.3},${ice[1]} L${mid + ice[0] - 6},${ice[1] + 3} L${mid + ice[0]},${ice[2] - 8} L${mid + ice[0] * 0.5},${ice[2]} Z`, fill: FILL.ice, stroke: FILL.iceEdge, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }) : null,
      LOOK.ink(x0, 182, lines[0]),
      LOOK.soft(x0, 196, lines[1]),
    ];
  };
  const blue = LOOK.deep(COL.water);
  s.append(...[
    ...panel(0, ['1. Ice left behind', 'streams bury it'], 0, [28, 52, 122]),
    LOOK.ink(70, 92, 'ice', { anchor: 'middle' }),
    LOOK.soft(8, 24, 'meltwater, bringing', { color: blue }), LOOK.soft(8, 38, 'sand and gravel', { color: blue }),
    arrow(14, 50, 14, 74, blue), arrow(30, 50, 30, 74, blue),
    ...panel(1, ['2. Buried, it melts', 'decades or longer'], 7, [20, 100, 126]),
    LOOK.ink(200, 117, 'ice', { anchor: 'middle' }),
    LOOK.soft(200, 60, 'the ground sags', { anchor: 'middle', color: INK }), arrow(200, 66, 200, 84, INK),
    ...panel(2, ['3. A kettle lake', 'groundwater fills it'], 42, null),
    LOOK.soft(392, 60, 'water table', { anchor: 'end', color: blue }), svg('path', { d: `M384,64V${WET - 2}`, stroke: blue, 'stroke-width': 1.3 }),
  ].filter((e) => e !== null));
  s.setAttribute('aria-label', 'Three panels: a stranded block of glacier ice is buried in sand and gravel by meltwater streams; it melts slowly underground; the ground above slumps into a hollow that fills with water up to the water table, a kettle lake.');
  return { node };
};
