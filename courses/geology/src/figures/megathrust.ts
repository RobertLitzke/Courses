// Lesson 20, Barnacles above the tide: a subduction zone whose plates are
// locked. A playground: the reader runs the years, lets the fault slip when
// they like, and then runs the minutes after it. What it is for: seeing that
// the ground which sinks while the fault is locked is the ground that jumps
// up when it slips, and the other way round, that a longer wait stores a
// bigger jump, and that the raised sea floor starts the tsunami. Three places
// are marked: an island near the trench, a coast town, a town inland. Plus a
// still of how a barnacle line measures uplift.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, player, slider } from './kit';
import { bed, INK, LOOK, SOFT } from './look';
import { FILL, measure, shape } from './pieces';
import { groundAt, H as ART_H, KMX, MPX, paintMargin, SEA, slabTop } from './megathrust-art';

const W = 400;
/** Good and bad from the palette, light enough to read on the sky. */
const UP = '#a9e6b4';
const FELL = '#ffb3a1';
const TRENCH_X = 18 * KMX;

/** Years locked before a slip the size of `coseismic`. */
export const CYCLE = 300;

/** Height change of the ground in the earthquake, metres, at `km` from the trench (Alaska 1964 in shape and size, simplified). */
export function coseismic(km: number): number {
  return 9 * Math.exp(-(((km - 110) / 55) ** 2)) - 2.2 * Math.exp(-(((km - 230) / 70) ** 2));
}

/** Height change at `km` after `years` locked, metres: the slow squeeze undoes the last jump. */
export const uplift = (km: number, years: number): number => -coseismic(km) * (years / CYCLE);

/** Height change at `km` when the fault slips after `years` locked: all that was stored, given back at once. */
export const jump = (km: number, years: number): number => -uplift(km, years);

/** Metres a year the two plates close on each other: about what southern Alaska has. */
const CREEP = 0.055;
/** Where the sea is lifted most, km from the left edge, and how fast a wave leaves it, km a minute: 150 m/s over about 2.3 km of water, 63 m/s over about 400 m. */
const CREST = 110;
const SEAWARD = 9;
const LANDWARD = 3.8;

export const PLACES = [
  { name: 'island', km: 120 },
  { name: 'coast town', km: 225 },
  { name: 'inland town', km: 360 },
] as const;

export const megathrustFigure = figure(['wave'], (ctx, t) => {
  let years = 0;
  let minutes = 0;
  let quaked = false;
  /** Seconds of the drawing's spring since the slip; long past when there is nothing to show. */
  let since = 9;
  /** How much bend the years have stored: 1 after three centuries. */
  const stored = () => years / CYCLE;
  const art: Stage = stage(W, ART_H, (c) => paintMargin(c, art, {
    bend: quaked ? spring() * stored() : stored(),
    from: quaked ? stored() : 0,
    bent: (km) => -coseismic(km),
    years, quaked, sea, up: UP, down: FELL,
    shock: quaked ? Math.max(0, 1 - minutes / 4) * (0.55 + 0.45 * Math.exp(-since)) * Math.min(1, 0.35 + 0.65 * stored()) : 0,
  }), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'A coast with its front cut away to show a subduction zone: an ocean plate sinks under a continent at a trench on the left. An island stands near the trench, a coast town further in, and a town inland. While the fault is locked the edge of the continent is dragged down near the trench and bulges up inland; when it slips the edge springs back, lifting the island and the sea floor and dropping the coast town, and a tsunami spreads from the raised sea.');
  /** What is left of the bend just after the slip: a stiff spring, gone in a second and a half. */
  const spring = () => (since > 1.5 ? 0 : Math.exp(-4 * since) * Math.cos(15 * since));
  /** Metres the sea stands up: lifted whole with the sea floor, then running off both ways as two waves of half the height. */
  const sea = (km: number) => {
    if (!quaked) return 0;
    const [out, inn] = [CREST - minutes * SEAWARD, CREST + minutes * LANDWARD];
    const k = Math.min(1, minutes / 8);
    const wave = (at: number, width: number, high: number) => high * Math.exp(-(((km - at) / width) ** 2));
    // Long and low where the water is deep; short and steep as it comes into the shallows.
    const both = wave(out, 55 + 10 * k, 4.5 - k) + wave(inn, 55 - 33 * k, 4.5 + 1.2 * Math.max(0, minutes - 12) / 18);
    return both * stored() * (1 - Math.max(0, spring())) * Math.min(1, Math.max(0, (252 - km) / 14));
  };
  const paint = () => {
    const change = (km: number) => (quaked ? jump(km, years) : uplift(km, years));
    const at = `${Math.round(years)} ${Math.round(years) === 1 ? 'year' : 'years'}`;
    redraw(g,
      words(14, 34, quaked ? (minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : 'Earthquake') : at, { as: 'figure' }),
      words(15, 54, quaked ? (minutes ? 'after the earthquake' : `after ${at} locked`) : years ? 'locked since the last earthquake' : 'just after an earthquake'),
      // Each place, and how far it has moved.
      ...PLACES.flatMap((p) => {
        const x = p.km * KMX;
        const top = groundAt(p.km) - (quaked ? 0 : uplift(p.km, years)) * MPX;
        // Clear of the line that marks where the ground was.
        const y = Math.min(top, groundAt(p.km) - (quaked ? uplift(p.km, years) * MPX : 0)) - 16;
        const dz = change(p.km);
        return [
          words(x, y, p.name, { anchor: 'middle' }),
          Math.abs(dz) >= 0.1 ? words(x, y - 15, `${dz > 0 ? '▲' : '▼'} ${Math.abs(dz).toFixed(1)} m`, { anchor: 'middle', color: dz > 0 ? UP : FELL }) : null,
        ];
      }),
      words(4, SEA + 25, 'trench', { as: 'note' }),
      leader(20, SEA + 29, TRENCH_X, SEA + 43),
      leader(66, 240, 78, slabTop(82) + 3, '#ffd2a8'),
      words(14, 252, quaked ? 'the fault has slipped' : 'locked: stuck together here', { color: '#ffd2a8' }),
      words(14, 274, 'ocean plate, sinking'),
      words(392, SEA + 40, 'continent', { anchor: 'end' }),
      words(392, SEA + 96, 'hot mantle', { anchor: 'end' }),
      quaked && minutes >= 4 && minutes <= 9 ? words(Math.max(32, (CREST - minutes * SEAWARD) * KMX), SEA - 6 - sea(CREST - minutes * SEAWARD) * MPX, 'tsunami', { anchor: 'middle' }) : null,
      quaked && minutes >= 10 ? words((CREST + minutes * LANDWARD) * KMX - 14, SEA + 24, 'tsunami', { anchor: 'middle' }) : null,
    );
    art.paint();
    const [isl, coast, inland] = PLACES.map((p) => Math.abs(change(p.km)).toFixed(1));
    const crept = (years * CREEP).toFixed(1);
    f.readout.textContent = !quaked
      ? years === 0
        ? 'The plates have just locked again. Run the years, then let the fault slip whenever you like. A dashed line will mark where the ground was.'
        : `The plates have crept ${crept} m closer and the stuck edge bends. The island is dragged down ${isl} m; the land behind bulges, lifting the coast town ${coast} m, under a centimeter a year.`
      : minutes === 0
        ? `The edge springs back. The island jumps ${isl} m and the sea rises with it; the coast town drops the ${coast} m it had gained; the inland town moves ${inland} m. A longer wait makes a bigger jump.`
        : minutes < 27
          ? `The lifted sea runs off both ways as a tsunami. Seaward, over deep water, it goes ${Math.round(SEAWARD * 6) * 10} km an hour; toward the coast the water is shallower, so it slows to ${Math.round(LANDWARD * 6) * 10} and steepens.`
          : `The wave reaches the coast town about half an hour after the shaking. The land there has just dropped ${coast} m, so the sea comes in farther than it could have the day before.`;
    if (quaked && minutes >= 28 && t.goal === 'wave') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => {
    if (since > 1.5) return;
    since += dt;
    art.paint();
  }, 3);
  /** Lock the plates (again) or let them go. */
  const set = (slipped: boolean) => {
    quaked = slipped;
    minutes = 0;
    ms.set(0);
    ms.input.disabled = !slipped;
    go.textContent = slipped ? 'Lock it again' : 'Let it slip';
    go.disabled = !slipped && years === 0;
  };
  const ys = slider('Years locked', 0, 400, 5, 0, (v) => `${v}`, (v) => {
    years = v;
    set(false);
    paint();
  }, 'old');
  const ms = slider('Minutes after it slips', 0, 30, 1, 0, (v) => `${v}`, (v) => { minutes = v; paint(); }, 'water');
  const clock = player(ys, ctx, { seconds: 10 });
  const go = el('button.btn', { type: 'button' }, 'Let it slip') as HTMLButtonElement;
  go.addEventListener('click', () => {
    clock.pause();
    if (quaked) return ys.set(0);
    set(true);
    since = motion.wake() ? 0 : 9;
    paint();
  });
  set(false);
  f.controls.append(clock.node, ys.node, go, player(ms, ctx, { seconds: 8 }).node, ms.node);
  paint();
  return f.node;
});

// ---- The barnacle line: a still -----------------------------------------------------------------

// What it is for: seeing that the band was lifted with the rock, so the height
// from the top of the dead band down to where barnacles grow now is the uplift.
export const barnacleStill = () => {
  const H = 226;
  const { node, svg: s } = LOOK.still(W, H);
  const FOOT = 184;
  const HIGH = 104;
  const LOW = 146;
  const LIFT = 42;
  const blue = LOOK.deep(COL.water);
  const panel = (x0: number, titles: [string, string], lift: number): SVGElement[] => {
    const w = 188;
    /** The shore's face: how far along the rock starts at a height, carried up with the lift. */
    const face = (y: number) => x0 + 84 - (y + lift - 104) * 0.5 + 3 * Math.sin((y + lift) / 7);
    const steps = Array.from({ length: Math.round((FOOT - 62 + lift) / 3) + 1 }, (_, i) => 62 - lift + i * 3);
    const rock = steps.map((y): [number, number] => [face(y), y]);
    /** Barnacles up the face from `top` down: rows of small cones. */
    const cones = (top: number, base: number, fill: string, edge: string, r: number) => Array.from({ length: Math.floor((base - top) / 5) + 1 }, (_, i) => top + i * 5)
      .flatMap((y, i) => [0, 1, 2].map((k) => svg('path', { d: `M${(face(y) + k * r * 2.1 - 3 + (i % 2) * r).toFixed(1)},${y + r}l${r * 0.55},${-r * 1.7}h${r * 0.7}l${r * 0.55},${r * 1.7}Z`, fill, stroke: edge, 'stroke-width': 0.8 })));
    return [
      bed([[face(62 - lift), 62 - lift], [x0 + w, 62 - lift]], [[x0 + 108, FOOT], [x0 + w, FOOT]], FILL.rock, x0 + 3),
      shape([...rock, [x0 + 110, FOOT], [x0 + 110, 62 - lift]], FILL.rock),
      shape([[x0, HIGH], ...rock.filter(([, y]) => y >= HIGH), [x0, FOOT]], FILL.water),
      line(x0, HIGH, x0 + w, HIGH, blue, 1.2, { 'stroke-dasharray': '4 3' }),
      line(x0, LOW, x0 + w, LOW, blue, 1.2, { 'stroke-dasharray': '4 3' }),
      LOOK.soft(x0 + 4, HIGH - 6, 'high tide', { color: blue }),
      LOOK.soft(x0 + 4, LOW - 6, 'low tide', { color: INK }),
      ...(lift ? cones(HIGH + 4 - lift, HIGH + 34 - lift, '#ffffff', SOFT, 3.4) : cones(HIGH + 4, HIGH + 34, '#e9dfc4', INK, 3.4)),
      ...(lift ? cones(HIGH + 4, HIGH + 10, '#e9dfc4', INK, 2.2) : []),
      LOOK.ink(x0, FOOT + 17, titles[0]), LOOK.soft(x0, FOOT + 32, titles[1]),
    ];
  };
  const X2 = 206;
  s.append(
    ...panel(8, ['Before the earthquake', 'they grow up to high tide'], 0),
    LOOK.ink(122, HIGH + 22, 'barnacles'),
    ...panel(X2, ['After it', 'the rock and its band have risen'], LIFT),
    LOOK.ink(X2 + 112, HIGH - 14 - LIFT + 24, 'dead, white'),
    LOOK.ink(X2 + 108, HIGH + 20, 'young ones'),
    measure(X2 + 92, HIGH + 2 - LIFT, HIGH + 2, LOOK.deep(COL.good), 2.4),
    LOOK.ink(X2 + 102, HIGH - 8, '▲ uplift', { color: LOOK.deep(COL.good), edge: FILL.rock }),
  );
  s.setAttribute('aria-label', 'Two panels of a rocky shore. Before: a band of barnacles grows on the rock just below high tide. After the earthquake: the whole rock has been lifted, and the band of dead white barnacles stands above the high tide; young barnacles have settled below it. The height from the top of the dead band to the top of the young one is the uplift.');
  return { node };
};
