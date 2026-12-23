// Lesson 2, Rain shadows in stone: a fossil soil's carbonate layer as a rain
// gauge, and the heavy water that rains out first as air climbs a range.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { air, drops, GROUND, H, land, paintRange, PEAK, UP, W } from './heavy-art';
import { COL, figure, frame, guessFirst, slider } from './kit';
import { LOOK, slab, wind } from './look';

// ---- Caliche: how deep the soil's carbonate sits -------------------------------

/**
 * Mean annual rain (mm) from the depth (cm) to a soil's carbonate layer:
 * Retallack's fit to modern soils (Geology, 2005), P = 139.6 + 6.388 D -
 * 0.01303 D². Good to about ±150 mm, and only for drier climates: above
 * roughly 1,000 mm carbonate is washed out of the soil altogether.
 */
export const rainFromDepth = (d: number) => 139.6 + 6.388 * d - 0.01303 * d * d;

/** The same fit run backwards: depth (cm) for a rain (mm), on the rising side of the curve; null where no carbonate stays. */
export function depthFromRain(p: number): number | null {
  if (p > 900) return null;
  const a = -0.01303;
  const b = 6.388;
  const c = 139.6 - p;
  const d = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return Math.max(0, d);
}

/** How deep the figure's column and chart go, cm, and how far the chart's rain runs, mm. */
const DEEP = 150;
const WET = 1400;

export const calicheFigure = figure(['matched'], (_ctx, t) => {
  const f = LOOK.frame(W, 278, 4);
  let rain = 300;
  let open = false;
  const [top, per] = [48, 1.24]; // drawing units per cm
  const Y = (cm: number) => top + cm * per;
  const X = (mm: number) => 226 + (mm / WET) * 162;
  const [x, w] = [46, 128];
  const g = svg('g');
  const ink = LOOK.color.ink;
  f.svg.append(
    ...[0, 50, 100, 150].flatMap((cm) => [LOOK.soft(40, Y(cm) + 4, `${cm}`, { anchor: 'end' }), svg('line', { x1: x, y1: Y(cm), x2: 388, y2: Y(cm), stroke: ink, 'stroke-width': 0.8, opacity: 0.2 })]),
    LOOK.soft(8, 264, 'cm down'), g);
  const paint = () => {
    const d = depthFromRain(rain);
    const blue = LOOK.deep(COL.water);
    const parts: SVGElement[] = [
      LOOK.ink(x, 20, `${Math.round(rain).toLocaleString('en-US')} mm of rain a year`, { color: blue, as: 'title' }),
      slab(x, Y(0), w, DEEP * per, d === null ? '#b0603c' : '#c49672', 4), slab(x, Y(0), w, 15, '#6f5238', 9),
      ...Array.from({ length: 26 }, (_, i) => svg('path', { d: `M${x + 3 + i * 4.9},${Y(0) + 1}l${(i % 3) - 1},${-5 - (i % 4)}`, stroke: LOOK.deep(COL.plant), 'stroke-width': 1.5 })),
    ];
    // Water soaking in, to where it stops: as many streams as there is rain.
    const wet = d === null ? DEEP + 6 : d;
    const n = Math.max(2, Math.round(rain / 160));
    for (let i = 0; i < n; i++) {
      const px = x + (w * (i + 0.5)) / n;
      parts.push(svg('path', { d: wind([0, 1, 2, 3, 4, 5].map((k) => [px + Math.sin(k * 1.4 + i) * 1.6, Y(0) + 8 + (k / 5) * Math.max(8, wet * per - 24)] as const), 4.4, 2.2), fill: '#2f7aa8' }));
    }
    // The spread of the fit, about 150 mm of rain either way, as depth.
    const spread = (mm: number): [number, number] => [depthFromRain(Math.max(150, mm - 150)) ?? DEEP, Math.min(DEEP, depthFromRain(mm + 150) ?? DEEP)];
    if (d !== null) {
      const [lo, hi] = spread(rain);
      parts.push(
        svg('rect', { x, y: Y(lo), width: w, height: Math.max(2, Y(hi) - Y(lo)), fill: '#fffaf0', opacity: 0.3 }),
        slab(x, Y(d) - 6, w, 12, '#fdf8ea', 12),
        ...Array.from({ length: 13 }, (_, i) => svg('circle', { cx: x + 6 + i * 9.8, cy: Y(d) + ((i * 5) % 9) - 4, r: 2.4 + (i % 3) * 0.7, fill: '#ffffff', stroke: '#cbbf9f', 'stroke-width': 0.7 })),
        LOOK.ink(x + w / 2, Y(d) + 24, `carbonate at ${Math.round(d)} cm`, { anchor: 'middle', edge: '#f4e6d2' }));
    } else parts.push(svg('rect', { x: x + 6, y: Y(92), width: w - 12, height: 38, fill: LOOK.paper[0], opacity: 0.92 }), LOOK.ink(x + w / 2, Y(92) + 16, 'no carbonate:', { anchor: 'middle' }), LOOK.soft(x + w / 2, Y(92) + 31, 'rain washes it out', { anchor: 'middle' }));
    // The gauge itself, on the same scale of depth: shown once the guess is in.
    parts.push(svg('rect', { x: X(0), y: Y(0), width: X(WET) - X(0), height: DEEP * per, fill: '#ffffff', opacity: 0.4 }), LOOK.ink(X(0), 40, 'Layer’s depth by rain'));
    if (open) {
      const mm = Array.from({ length: 27 }, (_, i) => 150 + i * 25);
      const line = (pts: (readonly [number, number])[]) => pts.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');
      parts.push(
        svg('polygon', { points: line([...mm.map((v) => [v, spread(v)[0]] as const), ...mm.map((v) => [v, spread(v)[1]] as const).reverse()]), fill: '#c8a97a', opacity: 0.45 }),
        svg('polyline', { points: line(mm.map((v) => [v, depthFromRain(v) ?? DEEP] as const)), fill: 'none', stroke: ink, 'stroke-width': 2.4 }),
        svg('rect', { x: X(900), y: Y(0), width: X(WET) - X(900), height: DEEP * per, fill: '#b0603c', opacity: 0.28 }), LOOK.soft(X(1150), Y(66), 'none', { anchor: 'middle' }), LOOK.soft(X(1150), Y(66) + 14, 'left', { anchor: 'middle' }),
        svg('line', { x1: x, y1: Y(40), x2: X(WET), y2: Y(40), stroke: LOOK.deep(COL.soil), 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }), LOOK.ink(X(WET), Y(40) - 6, 'John Day: 40 cm', { anchor: 'end', color: LOOK.deep(COL.soil), edge: '#f4e6d2' }),
        ...(d === null ? [] : [svg('path', { d: `M${X(rain)},${Y(DEEP)}V${Y(d)}`, stroke: blue, 'stroke-width': 1.4 }), svg('circle', { cx: X(rain), cy: Y(d), r: 5, fill: blue, stroke: '#fff', 'stroke-width': 1.4 })]));
    } else parts.push(LOOK.ink(X(WET / 2), Y(84), '?', { as: 'figure', anchor: 'middle', color: LOOK.deep(COL.soil) }));
    parts.push(...([[0, '0'], [500, '500'], [1000, '1,000 mm']] as const).flatMap(([v, s]) => [svg('line', { x1: X(v), y1: Y(DEEP), x2: X(v), y2: Y(DEEP) + 5, stroke: ink, 'stroke-width': 1.2 }), LOOK.soft(X(v), Y(DEEP) + 18, s, { anchor: 'middle' })]));
    redraw(g, ...parts);
    if (!open) return;
    f.readout.textContent = d === null
      ? 'Above about 900 to 1,000 mm a year, water drains right through and carries the dissolved calcium away. A deep red soil with no carbonate marks a wet climate, but cannot say how wet.'
      : `Water soaks to about ${Math.round(d)} cm before the dry season pulls it back up and out, and the calcium carbonate it carried is left there. Wetter years push the layer deeper; drier ones bring it up.`;
    if (open && d !== null && Math.abs(d - 40) < 6 && t.goal === 'matched') t.done();
  };
  const rs = slider('Rain', 150, 1400, 10, rain, (v) => `${Math.round(v)} mm a year`, (v) => { rain = v; paint(); }, 'water');
  f.controls.append(rs.node);
  paint();
  guessFirst(t, f, {
    ask: 'A fossil soil at John Day has its carbonate layer 40 cm below the old surface. About how much rain fell there each year? Guess, then set the rain to match.',
    options: ['About 400 mm', 'About 800 mm', 'Over 1,500 mm'],
    answer: 0,
    sliders: [rs],
    reveal: 'done',
    why: [
      'A carbonate layer 40 cm down marks a dry climate, roughly 400 mm a year: semi-arid grassland or scrub.',
      'At around 800 mm the water soaks well over a metre down before the carbonate is left behind.',
      'In climates that wet, no carbonate stays in the soil at all: the rain washes it out.',
    ],
    after: () => {
      open = true;
      paint();
      f.readout.textContent = 'Move the rain until the carbonate layer sits 40 cm down.';
    },
  });
  return f.node;
});

// ---- Heavy water across a range --------------------------------------------------

/** Saturation vapour pressure (hPa) at a temperature (°C), Magnus's formula. */
export const satVapour = (c: number) => 6.112 * Math.exp((17.62 * c) / (243.12 + c));

/** The heavy-oxygen fractionation between liquid and vapour at a temperature (°C): about 1.0098 at 20 °C and 1.0117 at 0 °C (Majoube, 1971). */
export const alpha = (c: number) => {
  const k = c + 273.15;
  return Math.exp(1137 / (k * k) - 0.4156 / k - 0.0020667);
};

export interface Crossing {
  /** Fraction of the air's water vapour still in it at the crest. */
  left: number;
  /** Heavy oxygen (δ18O, per mil against sea water) of the first rain on the windward slope. */
  windward: number;
  /** Of the rain or snow falling at the crest, which is what reaches the lee. */
  lee: number;
}

/**
 * Air from the sea, saturated at a cloud base 500 m up, climbs a range of
 * `height` metres cooling at the cloudy rate of 5 °C per km and rains out as
 * it goes (Rayleigh distillation: each drop takes heavy water first and none
 * is put back). `sea` is the temperature at sea level. A sketch, not a
 * forecast: real lee rain also mixes with other air.
 */
export function crossing(height: number, sea = 12): Crossing {
  const base = sea - 5; // dry cooling, 10 °C per km, to a 500 m cloud base
  const crest = base - (5 * Math.max(0, height - 500)) / 1000;
  const left = satVapour(crest) / satVapour(base);
  // Vapour off the sea, per mil. A colder world's air has rained out more on
  // its way in from the tropics: about 0.5 per mil lighter for each degree
  // colder at middle latitudes, the observed spread of rain with temperature.
  const vapour0 = -12 - 0.5 * (12 - sea);
  // Step the climb in small pieces, with the fractionation at each temperature.
  let dv = vapour0;
  const steps = 60;
  let f0 = 1;
  for (let i = 1; i <= steps; i++) {
    const temp = base + ((crest - base) * i) / steps;
    const fi = satVapour(temp) / satVapour(base);
    const a = alpha(temp);
    dv = (dv + 1000) * Math.pow(fi / f0, a - 1) - 1000;
    f0 = fi;
  }
  const rain = (v: number, c: number) => alpha(c) * (v + 1000) - 1000;
  return { left, windward: rain(vapour0, base), lee: rain(dv, crest) };
}

const per = (v: number) => `${v < -0.05 ? '−' : ''}${Math.abs(v).toFixed(1)}‰`;

export const heavyRainFigure = figure(['tall'], (ctx, t) => {
  let height = 1000;
  let cold = false;
  let run = 0;
  let c = crossing(height);
  const sea = () => (cold ? 7 : 12);
  /** How far up the climb the air is at a place across the drawing, as meters of height. */
  const climbed = (x: number) => Math.min(height, x >= PEAK ? height : ((GROUND - land(x, height)) / UP));
  const art: Stage = stage(W, H, (k) => {
    paintRange(k, art, {
      height, run,
      left: (x) => crossing(climbed(x), sea()).left,
      heavy: (x) => { const v = crossing(climbed(x), sea()).lee; return Math.max(0, Math.min(1, (v + 12) / 11)); },
      frost: 500 + (sea() - 5) * 200,
    });
    if (height > 560) drops(k, 124, land(136, height) - 3, 40, 7, 11, '#bcd6ff');
    if (height > 560) drops(k, 292, Math.max(150, air(300, height) + 14), 26, 4, 10, '#e2eeff');
  });
  const f = frame({ drawing: art.node, lines: 4 });
  const flow = stir(art.node, ctx, (dt) => { run += dt * PACE; art.flow(); });
  // The scale: heavier rain to the left, lighter to the right.
  const X = (v: number) => 26 + (Math.min(0, v) / -18) * 350;
  const g = svg('g');
  art.svg.append(g);
  const [say, quiet] = [LOOK.cream, LOOK.pale];
  const plum = '#d3b3ff';
  const mark = (v: number, up: boolean, name: string, ghost = false) => svg('g', { opacity: ghost ? 0.55 : 1 },
    svg('path', { d: up ? `M${X(v)},296l-6,-10h12Z` : `M${X(v)},300l-6,10h12Z`, fill: ghost ? 'none' : plum, stroke: plum, 'stroke-width': 1.4 }),
    ...(name ? [say(X(v) + (up ? -2 : 10), up ? 281 : 312, name, { color: plum })] : []));
  const paint = () => {
    c = crossing(height, sea());
    const was = crossing(height, 12);
    const crest = land(PEAK, height);
    art.paint();
    redraw(g,
      say(12, 24, `${Math.round(height).toLocaleString('en-US')} m range`, { as: 'title' }), quiet(12, 41, 'the air stream is as wide as its vapor'),
      say(388, 24, `${Math.round(c.left * 100)}% of the vapor left`, { anchor: 'end', color: '#d9ecff' }), quiet(388, 41, 'past the crest', { anchor: 'end' }),
      say(8, GROUND + 9, 'sea', { edge: '#2d3d74' }),
      say(94, GROUND + 8, 'windward', { edge: '#3a3156' }), say(366, GROUND + 8, 'lee', { anchor: 'end', edge: '#7c5b70' }),
      ...(height > 300 ? [svg('circle', { cx: PEAK, cy: crest, r: 2.6, fill: '#fff' })] : []),
      say(12, 260, 'Heavy oxygen in the rain'), quiet(388, 260, '‰ against seawater', { anchor: 'end' }),
      svg('line', { x1: X(0), y1: 298, x2: X(-18), y2: 298, stroke: LOOK.color.cream, 'stroke-width': 1.3 }),
      ...[0, -5, -10, -15].flatMap((v) => [svg('line', { x1: X(v), y1: 294, x2: X(v), y2: 302, stroke: LOOK.color.cream, 'stroke-width': 1.3 }), quiet(X(v), 334, `${v}`.replace('-', '−'), { anchor: 'middle' })]),
      quiet(388, 334, 'lighter', { anchor: 'end' }),
      svg('rect', { x: X(c.windward), y: 295, width: Math.max(0, X(c.lee) - X(c.windward)), height: 6, fill: plum, opacity: 0.85 }),
      ...(cold ? [mark(was.windward, true, '', true), mark(was.lee, false, '', true)] : []),
      mark(c.windward, true, `windward rain ${per(c.windward)}`), mark(c.lee, false, `lee rain ${per(c.lee)}`));
    const gap = c.windward - c.lee;
    f.readout.textContent = height < 560
      ? 'With hardly a hill in the way the air is not lifted to its cloud base, nothing rains out, and the rain is alike on both sides.'
      : `The climb wrings out ${Math.round((1 - c.left) * 100)}% of the air's vapor, heavy water first. ${cold ? `Lee rain is ${gap.toFixed(1)}‰ lighter than windward. The cold moved both sides together (outlines: as now); the gap hardly changed.` : `The rain left for the lee is ${gap.toFixed(1)}‰ lighter than the first rain on the windward side.`}`;
    if (height >= 2000 && t.goal === 'tall') t.done();
  };
  const hs = slider('Range height', 0, 3500, 50, height, (v) => `${Math.round(v).toLocaleString('en-US')} m`, (v) => { height = v; paint(); flow.wake(); }, 'rock');
  f.controls.append(
    segmented([{ value: 'warm', label: 'Climate as now' }, { value: 'cold', label: '5 °C colder' }] as const, 'warm', (v) => { cold = v === 'cold'; paint(); flow.wake(); }),
    hs.node,
  );
  paint();
  return f.node;
});

/** The rain-out curve (lee rain against range height), for the test and a still if wanted. */
export const leeCurve = (sea = 12) => Array.from({ length: 36 }, (_, i) => [i * 100, crossing(i * 100, sea).lee] as [number, number]);

export const FIGS = {
  caliche: calicheFigure,
  'heavy-rain': heavyRainFigure,
};
