// Lesson 2, The fungus that cooks for the mushroom: a cross-section of a hot
// compost heap, its temperature from core to skin day by day, and who can
// live at each temperature (the course's marquee, with no guess; its scene is
// in heap-art.ts); and a still of a mushroom grower's compost.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, stir } from '../../../../models/diagram-art/src/stage';
import { HEAP, heapScene, HUES, W } from './heap-art';
import { figure, frame, lockIn, player, slider, wrapped } from './kit';
import { LOOK, PALE_THREAD } from './look';

const AIR = 15;

/** The highest temperature any fungus grows at (°C); the ceiling for every eukaryote is near here. */
export const FUNGUS_MAX = 60;
/** Above this, ordinary (mesophilic) fungi stop and only heat-loving ones grow. */
export const MESO_MAX = 45;

/**
 * The core temperature (°C) on `day`, for a balanced heap about a meter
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

/** How far out from the core the heap is at least `t` degrees. */
const reach = (t: number, core: number) => (core <= t ? 0 : Math.sqrt(1 - (t - AIR) / (core - AIR)));

/** What the reader should work out: heat shuts the fungi out of the core, they work in the cooler shell, and they move back in as the heap cools; a turning starts it again. */
export const heapFigure = figure(['turn'], (ctx, t) => {
  const H = 336;
  let day = 0;
  let clock = 0;
  let stirred = 0;
  const turns: number[] = [];
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
    });
    const core = coreTemp(day, turns);
    heapScene(c, { core, temp: (r) => tempAt(r, core), reach: (x) => reach(x, core), clock, stirred });
    c.fillStyle = '#23141b';
    c.fillRect(0, HEAP.base, W, 3);
  }, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const { cream, pale } = LOOK;
  const plot = axes(LOOK, { x: 48, y: 251, w: 336, h: 60, dusk: true, across: { from: 0, to: 60, marks: [0, 10, 20, 30, 40, 50, 60] }, up: { from: 10, to: 72, marks: [[15, '15 °C'], [45, '45 °C'], [60, '60 °C']] } });
  const g = svg('g');
  const tuft = (x: number, color: string) => svg('path', { d: `M${x},226l7,-5l4,1M${x},226l-6,-5M${x},226l5,5l5,-1M${x},226l-5,5`, fill: 'none', stroke: color, 'stroke-width': 1.7, 'stroke-linecap': 'round' });
  art.svg.append(...plot.ground,
    svg('rect', { x: 48, y: plot.Y(72), width: 336, height: plot.Y(60) - plot.Y(72), fill: '#e0502e', opacity: 0.45 }),
    svg('rect', { x: 48, y: plot.Y(60), width: 336, height: plot.Y(45) - plot.Y(60), fill: HUES.warm, opacity: 0.22 }),
    pale(384, 244, 'temperature of the core, by day', { anchor: 'end' }),
    svg('circle', { cx: 18, cy: 226, r: 3, fill: HUES.bacteria }), cream(27, 230, 'bacteria'),
    tuft(104, HUES.warm), cream(120, 230, 'heat-loving fungi', { color: HUES.warm }),
    tuft(260, HUES.fungi), cream(276, 230, 'ordinary fungi', { color: HUES.fungi }), g);

  const paint = () => {
    const core = coreTemp(day, turns);
    const past = turns.filter((d) => d <= day);
    const edge = 'rgba(38,16,14,0.75)';
    const line = (x: number, words: string, color: string) => { const k = reach(x, core); const y = HEAP.base - HEAP.high * k - 7;
      // On a dark plate: the threads behind are the words' own color.
      return k > 0.2 ? [svg('rect', { x: HEAP.x - 24, y: y - 13, width: 48, height: 18, rx: 5, fill: '#26100e', opacity: 0.82 }), cream(HEAP.x, y, words, { anchor: 'middle', color })] : []; };
    const run = Array.from({ length: Math.round(day * 4) + 1 }, (_, i) => [i / 4, coreTemp(i / 4, turns)] as const);
    redraw(g,
      cream(12, 24, `Day ${day}`, { as: 'title' }),
      ...(past.length ? [pale(12, 40, `turned ${past.length === 1 ? 'once' : `${past.length} times`}`)] : []),
      pale(388, 24, `skin ${Math.round(tempAt(0.98, core))} °C`, { anchor: 'end' }),
      ...line(60, '60 °C', '#ffe9dc'), ...line(45, '45 °C', HUES.warm),
      cream(HEAP.x, HEAP.base - 8, `core ${Math.round(core)} °C`, { anchor: 'middle', as: 'title', edge }),
      ...past.map((d) => svg('path', { d: `M${plot.X(d)},${plot.Y(10)}V${plot.Y(72)}`, stroke: LOOK.color.cream, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' })),
      ...(run.length > 1 ? [plot.curve(run, LOOK.color.cream, 2.6)] : []), plot.dot(day, core, '#ff8a5c'),
    );
    art.paint();
    const hot = hotCore(core);
    f.readout.textContent = day === 0
      ? 'A new heap, hardly warmer than the air. Bacteria and ordinary fungi start on the sugars together.'
      : hot > 0.2
        ? 'The core is above 60 °C, too hot for any fungus. Bacteria and actinomycetes run the middle; the fungi live in the cooler shell.'
        : core > MESO_MAX
          ? 'The core is between 45 and 60 °C. Heat-loving fungi such as Thermomyces grow through it, breaking down hemicellulose and cellulose beside the bacteria.'
          : day - (past[past.length - 1] ?? 0) < 4
            ? 'Air has reached the middle and the bacteria are heating it again. Watch the fungi as it warms.'
            : 'The heap has cooled below 45 °C. Ordinary fungi grow back in from the shell and start on what is left: cellulose wrapped in lignin. This is the curing stage.';
    turn.disabled = day === 0 || turns.includes(day);
    if (turns.length >= 1 && day >= 40) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => {
    clock += dt;
    stirred = Math.max(0, stirred - dt * 1.6);
    art.flow();
  }, 4);
  const ds = slider('Day', 0, 60, 1, day, (v) => `${v}`, (v) => { day = v; paint(); motion.wake(); }, 'food');
  const turn = lockIn('Turn the heap', () => {
    if (turns.includes(day) || day === 0) return;
    turns.push(day);
    stirred = 1;
    if (!motion.wake()) stirred = 0;
    paint();
  });
  f.controls.append(player(ds, ctx, { seconds: 9 }).node, ds.node, turn);
  paint();
  return f.node;
});

// ---- A mushroom grower's compost (still) -------------------------------------------------------------

export const PHASES = [
  { name: 'Phase I', days: '1 to 3 weeks', temp: 'up to 70 to 80 °C', what: 'Straw, manure and gypsum wetted and turned in long piles; bacteria and actinomycetes run it.', col: '#f0683f' },
  { name: 'Phase II', days: 'about a week', temp: 'about 60 °C, then 45 to 50 °C', what: 'Pasteurized in a room, then held warm: ammonia goes and Mycothermus grows through it.', col: '#f2bd3c' },
  { name: 'Spawn run', days: '2 to 3 weeks', temp: 'about 25 °C', what: 'Agaricus spawn mixed in; its mycelium takes over the compost.', col: PALE_THREAD },
  { name: 'Cropping', days: '4 to 6 weeks', temp: 'about 18 °C', what: 'Under a peat and lime casing, flushes of button mushrooms.', col: '#d99a6c' },
] as const;

/** What the reader should see: the heat stepping down through the four stages, and who works at each. The stages are drawn equally wide; their days are written under them. */
export const growerStill = () => {
  const H = 356;
  const s = LOOK.still(W, H, LOOK.dusk);
  const { cream, pale } = LOOK;
  const [x0, w] = [44, 86];
  const Y = (t: number) => 152 - t * 1.5;
  // The path of the temperature, each stage from its left edge.
  const heat: readonly (readonly [number, number])[][] = [
    [[0, 20], [0.18, 72], [0.35, 78], [0.5, 66], [0.62, 77], [0.82, 72], [1, 60]],
    [[0, 60], [0.28, 60], [0.42, 48], [0.85, 47], [1, 25]],
    [[0, 25], [1, 25]],
    [[0, 25], [0.14, 18], [1, 18]],
  ];
  const lines = heat.map((pts, i) => pts.map(([k, t]) => `${(x0 + (i + k) * w).toFixed(1)},${Y(t).toFixed(1)}`).join('L'));
  const who = [['bacteria'], ['Mycothermus'], ['Agaricus', 'threads'], ['Agaricus', 'mushrooms']];
  s.svg.append(
    ...[0, 20, 40, 60, 80].flatMap((t) => [svg('path', { d: `M${x0},${Y(t)}H${x0 + 4 * w}`, stroke: LOOK.color.cream, 'stroke-width': t ? 0.8 : 1.4, opacity: t ? 0.2 : 0.9 }), pale(x0 - 5, Y(t) + 4, t === 80 ? '80 °C' : `${t}`, { anchor: 'end' })]),
    ...PHASES.flatMap((p, i) => [
      svg('path', { d: `M${lines[i]}L${x0 + (i + 1) * w},${Y(0)}L${x0 + i * w},${Y(0)}Z`, fill: p.col, opacity: 0.35 }),
      svg('path', { d: `M${lines[i]}`, fill: 'none', stroke: p.col, 'stroke-width': 3.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
      cream(x0 + (i + 0.5) * w, 16, p.name, { anchor: 'middle', color: p.col }),
      ...who[i].map((l, k) => pale(x0 + (i + 0.5) * w, (i < 2 ? 130 : 86) + k * 14, l, { anchor: 'middle', color: LOOK.color.cream })),
      ...(i ? [svg('path', { d: `M${x0 + i * w},24V${Y(0)}`, stroke: LOOK.color.cream, 'stroke-width': 0.9, 'stroke-dasharray': '3 4', opacity: 0.6 })] : []),
    ]),
    ...PHASES.flatMap((p, i) => {
      const y = 178 + i * 46;
      return [svg('rect', { x: 12, y: y - 11, width: 4, height: 39, fill: p.col }), cream(24, y, p.name, { color: mix(p.col, LOOK.color.cream, 0.25) }), pale(100, y, `${p.days}, ${p.temp}`), ...wrapped(24, y + 14, p.what, 58).map((n, k) => pale(24, y + 14 + k * 13, n.textContent ?? '', { color: LOOK.color.cream }))];
    }),
  );
  return { node: s.node };
};
