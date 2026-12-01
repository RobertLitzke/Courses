// Lesson 2, The fungus that cooks for the mushroom: a cross-section of a hot
// compost heap, its temperature from core to skin day by day, and who can
// live at each temperature; and a still of a mushroom grower's compost.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, guessFirst, lockIn, slider, wrapped } from './kit';

const W = 400;
const AIR = 15;

/** The highest temperature any fungus grows at (°C); the ceiling for every eukaryote is near here. */
export const FUNGUS_MAX = 60;
/** Above this, ordinary (mesophilic) fungi stop and only heat-loving ones grow. */
export const MESO_MAX = 45;

/**
 * The core temperature (°C) on `day`, for a balanced heap about a metre
 * across turned on the days in `turns`. Each start or turning brings air and
 * a fresh burst of heating, smaller each time as the easy food runs out.
 */
export function coreTemp(day: number, turns: readonly number[] = []): number {
  const starts = [0, ...turns.filter((t) => t <= day)];
  const last = starts[starts.length - 1];
  const x = day - last;
  const fuel = Math.exp(-last / 45);
  const burst = (1 - Math.exp(-x / 1.2)) * Math.exp(-x / 10);
  return AIR + 52 * fuel * burst / 0.75 + 4 * Math.exp(-day / 60);
}

/** Temperature at `r` from the core (0) to the skin of the heap (1). */
export const tempAt = (r: number, core: number) => AIR + (core - AIR) * (1 - r * r);

/** Who can work at a temperature. */
export function workers(t: number): { bacteria: boolean; thermoFungi: boolean; fungi: boolean } {
  return { bacteria: true, thermoFungi: t >= 40 && t <= FUNGUS_MAX, fungi: t < MESO_MAX };
}

/** How far out from the core (0 to 1) the heap is too hot for any fungus. */
export function hotCore(core: number): number {
  if (core <= FUNGUS_MAX) return 0;
  return Math.sqrt(1 - (FUNGUS_MAX - AIR) / (core - AIR));
}

const C_HOT = '#c4462f';
const C_THERMO = '#d9a441';
const C_MESO = COL.hypha;

export const heapFigure = figure(['turn'], (_ctx, t) => {
  const f = frame(W, 236, 3);
  const g = svg('g');
  f.svg.append(g);
  let day = 4;
  const turns: number[] = [];
  const cx = 150;
  const base = 170;
  const R = 130;
  const H = 120;
  const paint = () => {
    // Until the reader has guessed, the layers are not coloured by who lives there.
    const shown = open();
    const core = coreTemp(day, turns);
    const parts: SVGElement[] = [];
    // Rings from the skin inward, each coloured by who can live there.
    for (let k = 10; k >= 1; k--) {
      const r = k / 10;
      const tt = tempAt(r - 0.05, core);
      const w = workers(tt);
      const fill = !shown ? COL.soil : !w.thermoFungi && !w.fungi ? C_HOT : w.thermoFungi && !w.fungi ? C_THERMO : C_MESO;
      parts.push(svg('path', { d: `M${cx - R * r},${base} A${R * r},${H * r} 0 0 1 ${cx + R * r},${base} Z`, fill, opacity: 0.35 + 0.06 * (10 - k), stroke: 'none' }));
    }
    parts.push(svg('path', { d: `M${cx - R},${base} A${R},${H} 0 0 1 ${cx + R},${base} Z`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.2 }));
    parts.push(line(0, base, W, base, COL.ink, 1.2));
    parts.push(label(cx, base - 18, `${Math.round(core)} °C`, { anchor: 'middle', bold: true }));
    parts.push(small(cx, base - 4, 'core', { anchor: 'middle', soft: true }));
    parts.push(small(cx + R * 0.86, base - H * 0.62, `${Math.round(tempAt(0.9, core))} °C`, { anchor: 'middle', bold: true }));
    // A thermometer trace of the core.
    const gx = 296;
    const gw = 96;
    const gy = 30;
    const gh = 90;
    const X = (d: number) => gx + (d / 60) * gw;
    const Y = (tc: number) => gy + gh - ((tc - 10) / 60) * gh;
    const pts: string[] = [];
    for (let d = 0; d <= day; d += 0.5) pts.push(`${X(d)},${Y(coreTemp(d, turns))}`);
    parts.push(
      svg('rect', { x: gx, y: gy, width: gw, height: gh, fill: 'none', stroke: COL.grid }),
      line(gx, Y(FUNGUS_MAX), gx + gw, Y(FUNGUS_MAX), C_HOT, 1, { 'stroke-dasharray': '3 2' }),
      small(gx, gy - 6, 'core over 60 days'),
      small(gx + gw, Y(FUNGUS_MAX) - 3, '60 °C', { anchor: 'end', fill: C_HOT }),
      svg('polyline', { points: pts.join(' '), fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }),
      ...turns.map((d) => line(X(d), gy + gh, X(d), gy + gh - 6, COL.ink, 1.5)),
    );
    // Key.
    const key = (y: number, col: string, text: string) => [svg('rect', { x: 296, y: y - 9, width: 11, height: 11, fill: col, opacity: 0.8 }), small(312, y, text)];
    parts.push(...key(146, C_HOT, 'bacteria only'), ...key(162, C_THERMO, '+ heat-loving fungi'), ...key(178, C_MESO, '+ ordinary fungi'));
    parts.push(small(10, 196, `Day ${day}${turns.length ? `, turned ${turns.length} time${turns.length > 1 ? 's' : ''}` : ''}`, { bold: true }));
    parts.push(...wrapped(10, 212, 'A model of a balanced heap a metre across; air at 15 °C.', 60, { soft: true }));
    redraw(g, ...parts);
    if (!shown) return;
    const hot = hotCore(core);
    f.readout.textContent = hot > 0.2
      ? `The core is above 60 °C, too hot for any fungus. Bacteria and actinomycetes run the inner ${Math.round(hot * 100)}% of the way out; the fungi live in the cooler shell.`
      : core > MESO_MAX
        ? 'The core is between 45 and 60 °C. Heat-loving fungi such as Thermomyces grow through it, breaking down hemicellulose and cellulose beside the bacteria.'
        : 'The heap has cooled below 45 °C. Ordinary fungi grow back in from the shell and start on what is left: cellulose wrapped in lignin. This is the curing stage.';
    if (turns.length >= 1 && day >= 40) t.done();
  };
  const ds = slider('Day', 0, 60, 1, day, (v) => `${v}`, (v) => { day = v; paint(); }, 'food');
  const turn = lockIn('Turn the heap', () => { if (!turns.includes(day) && day > 0) turns.push(day); paint(); });
  turn.disabled = false;
  f.controls.append(ds.node, turn);
  const open = guessFirst(t, f, {
    ask: 'Day 4: the core of a hot heap is at 65 °C. Where are the fungi working?',
    options: ['In the core, where it is hottest', 'In the cooler outer layer', 'Nowhere in the heap yet'],
    answer: 1,
    sliders: [ds],
    hidden: [turn],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A mushroom grower's compost (still) -------------------------------------------------------------

export const PHASES = [
  { name: 'Phase I', days: '1 to 3 weeks', temp: 'up to 70 to 80 °C', what: 'Straw, manure and gypsum wetted and turned in long piles; bacteria and actinomycetes run it.', col: C_HOT },
  { name: 'Phase II', days: 'about a week', temp: 'about 60 °C, then 45 to 50 °C', what: 'Pasteurised in a room, then held warm: ammonia goes and Mycothermus grows through it.', col: C_THERMO },
  { name: 'Spawn run', days: '2 to 3 weeks', temp: 'about 25 °C', what: 'Agaricus spawn mixed in; its mycelium takes over the compost.', col: C_MESO },
  { name: 'Cropping', days: '4 to 6 weeks', temp: 'about 18 °C', what: 'Under a peat and lime casing, flushes of button mushrooms.', col: '#a8643a' },
] as const;

export const growerStill = () => {
  const s = still(W, 228);
  const parts: SVGElement[] = [];
  const w = 92;
  PHASES.forEach((p, i) => {
    const x = 8 + i * (w + 5);
    parts.push(svg('rect', { x, y: 10, width: w, height: 26, rx: 3, fill: p.col, opacity: 0.7 }));
    parts.push(small(x + w / 2, 27, p.name, { anchor: 'middle', bold: true }));
    parts.push(small(x, 52, p.days, { soft: true }), ...wrapped(x, 66, p.temp, 17, { soft: true }));
    parts.push(...wrapped(x, 104, p.what, 17));
  });
  s.svg.append(...parts);
  return { node: s.node };
};
