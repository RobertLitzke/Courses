// Lesson 2, Rain shadows in stone: a fossil soil's carbonate layer as a rain
// gauge, and the heavy water that rains out first as air climbs a range.

import { svg } from 'didactics/dom';
import { arrow, line, note, redraw, small } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, frame, guessFirst, slider, tint } from './kit';

const W = 400;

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

/** The bands of a soil profile, coloured by what has happened to it. */
export const calicheFigure = figure(['matched'], (_ctx, t) => {
  const f = frame(W, 230, 3);
  const g = svg('g');
  f.svg.append(g);
  let rain = 300;
  let open = false;
  const top = 40;
  const scale = 1.2; // drawing units per cm
  const paint = () => {
    const d = depthFromRain(rain);
    const parts: SVGElement[] = [
      // Sky and rain.
      note(20, 22, `${Math.round(rain)} mm of rain a year`, { bold: true, fill: COL.water }),
      // The soil column.
      svg('rect', { x: 80, y: top, width: 150, height: 180, fill: tint(COL.soil, 0.35) }),
      svg('rect', { x: 80, y: top, width: 150, height: 14, fill: tint(COL.plant, 0.5) }),
      small(76, top + 10, 'surface', { anchor: 'end', soft: true }),
    ];
    for (const cm of [0, 50, 100, 150]) {
      parts.push(line(230, top + cm * scale, 236, top + cm * scale, COL.ink, 1), small(240, top + cm * scale + 3, `${cm} cm`, { soft: true }));
    }
    // Water soaking in: arrows down to where it stops.
    const wet = d === null ? 150 : d;
    for (const x of [110, 155, 200]) parts.push(arrow(x, top + 18, x, top + Math.max(24, wet * scale - 4), COL.water, 1.6));
    if (d === null) {
      parts.push(
        svg('rect', { x: 80, y: top + 14, width: 150, height: 166, fill: tint(COL.warm, 0.25) }),
        note(155, top + 120, 'no carbonate layer:', { anchor: 'middle', bold: true }),
        small(155, top + 134, 'rain washes it out of the soil', { anchor: 'middle' }),
      );
    } else {
      const y = top + d * scale;
      // The error band: about ±150 mm of rain, as depth.
      const lo = depthFromRain(Math.max(150, rain - 150)) ?? 0;
      const hi = depthFromRain(rain + 150) ?? 160;
      parts.push(
        svg('rect', { x: 80, y: top + lo * scale, width: 150, height: Math.max(2, (Math.min(hi, 150) - lo) * scale), fill: tint(COL.lime, 0.45) }),
        svg('rect', { x: 80, y: y - 6, width: 150, height: 12, fill: COL.lime, stroke: '#b9ae93' }),
        note(250, y + 4, `carbonate at ${Math.round(d)} cm`, { bold: true }),
        small(250, y + 17, 'pale band: the fit\'s spread', { soft: true }),
      );
    }
    redraw(g, ...parts);
    if (!open) return;
    f.readout.textContent = d === null
      ? 'Above about 900 to 1,000 mm a year, water drains right through the soil and carries the dissolved calcium away. A soil like this, red and deeply weathered with no carbonate, marks a wet climate but cannot say how wet.'
      : `Water soaks to about ${Math.round(d)} cm before the dry season pulls it back up and out, and the calcium carbonate it carried is left behind at that depth. Wetter years push the layer deeper; drier ones bring it up.`;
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

export const heavyRainFigure = figure(['tall'], (_ctx, t) => {
  const f = frame(W, 230, 3);
  const g = svg('g');
  f.svg.append(g);
  let height = 1000;
  let cold = false;
  const ground = 200;
  const Hpx = (m: number) => (m / 3500) * 150;
  const paint = () => {
    const c = crossing(height, cold ? 7 : 12);
    const crest = ground - Hpx(height);
    const parts: SVGElement[] = [
      svg('polygon', { points: `20,${ground} 200,${crest} 380,${ground}`, fill: tint(COL.rock, 0.6), stroke: COL.rock }),
      line(0, ground, W, ground, COL.ink, 1),
      small(30, ground + 16, 'windward: sea side', { soft: true }),
      small(370, ground + 16, 'lee', { anchor: 'end', soft: true }),
      arrow(10, ground - 30, 60, ground - 30, COL.wind, 2),
    ];
    // The vapour gauge: a bar of the air's water, emptying as it climbs.
    parts.push(
      svg('rect', { x: 300, y: 30, width: 18, height: 70, fill: 'none', stroke: COL.ink }),
      svg('rect', { x: 300, y: 30 + 70 * (1 - c.left), width: 18, height: 70 * c.left, fill: COL.vapour }),
      small(309, 114, `${Math.round(c.left * 100)}% of the`, { anchor: 'middle' }),
      small(309, 125, 'vapour left', { anchor: 'middle' }),
    );
    // Rain on each side, marked with its heavy-water value.
    parts.push(
      note(80, 60, `windward rain ${c.windward.toFixed(1)}‰`, { anchor: 'middle', fill: COL.heavy, bold: true }),
      note(250, 150, `lee rain ${c.lee.toFixed(1)}‰`, { anchor: 'middle', fill: COL.heavy, bold: true }),
      small(80, 74, 'heavy oxygen against sea water', { anchor: 'middle', soft: true }),
    );
    for (const x of [70, 90, 110]) parts.push(line(x, 80, x - 4, 92, COL.water, 1.5));
    redraw(g, ...parts);
    const gap = c.windward - c.lee;
    f.readout.textContent = `A range ${Math.round(height)} m high wrings out ${Math.round((1 - c.left) * 100)}% of the air's water on the climb. The rain left for the lee is ${gap.toFixed(1)} per mil lighter than the first rain on the windward side${cold ? ', and the whole world\'s rain is lighter in the colder climate, on both sides alike' : ''}.`;
    if (height >= 2000 && t.goal === 'tall') t.done();
  };
  const hs = slider('Range height', 0, 3500, 50, height, (v) => `${Math.round(v)} m`, (v) => { height = v; paint(); }, 'rock');
  f.controls.append(
    segmented([{ value: 'warm', label: 'Climate as now' }, { value: 'cold', label: '5 °C colder' }] as const, 'warm', (v) => { cold = v === 'cold'; paint(); }),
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
