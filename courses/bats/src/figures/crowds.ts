// Lesson 5, Twenty million voices: an evening emergence spreading over the
// weather radar (a time lapse), the Doppler shift built from wavefronts
// (moving source, moving listener, an echo), a horseshoe bat whose call the reader
// tunes to keep the echo in its acoustic fovea, and two bats jamming each other.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stir } from '../../../../models/diagram-art/src/stage';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { COL, figure, pick, player, slider, toggles, type FigureFactory } from './kit';
import { SOUND } from './buzz';
import { chirp, DEEP, LOOK, NIGHT } from './look';
import { batAbove, batSide, front, mothTop, para, redrawInPlace, tick } from './parts';

const W = 400;

// ---- Doppler -------------------------------------------------------------------

/** The pitch heard from a source moving toward the listener at `v` m/s (negative: away). */
export const fromMovingSource = (f: number, v: number, c = SOUND) => (f * c) / (c - v);
/** The pitch heard by a listener moving toward a still source at `v` m/s. */
export const byMovingListener = (f: number, v: number, c = SOUND) => (f * (c + v)) / c;
/** The pitch of the echo a bat hears from a still wall it flies toward at `v` m/s: shifted twice. */
export const echoPitch = (f: number, v: number, c = SOUND) => byMovingListener(fromMovingSource(f, v, c), v, c);
/** The call a bat flying at `v` must make for its echo to come back at `target`. */
export const compensatedCall = (target: number, v: number, c = SOUND) => (target * (c - v)) / (c + v);

/** The greater horseshoe bat's acoustic fovea: the narrow band of its sharpest hearing, hertz. */
export const FOVEA = { centre: 83000, half: 200 } as const;
export const inFovea = (f: number) => Math.abs(f - FOVEA.centre) <= FOVEA.half;

let clipIds = 0;

/** An ear that listens, facing left or right, and what it hears. */
function ear(x: number, y: number, name: string, khz: number): SVGElement {
  return svg('g', {},
    svg('path', { d: `M${x - 6},${y - 10} Q${x + 9},${y - 13} ${x + 7},${y + 1} Q${x + 4},${y + 8} ${x - 2},${y + 12} M${x - 2},${y - 4} Q${x + 3},${y - 5} ${x + 2},${y + 1}`, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
    LOOK.pale(x, y + 31, name, { anchor: 'middle', edge: LOOK.dusk[0] }),
    LOOK.cream(x, y - 22, `${khz.toFixed(1)} kHz`, { anchor: 'middle', edge: LOOK.dusk[0] }),
  );
}

// What the reader should be able to work out: movement changes pitch because
// it changes how often crests arrive. They bunch ahead of a moving source, a
// moving listener runs into them, and a bat's own echo gets both.
export const wavesFigure = figure(['all'], (ctx, t) => {
  const f = LOOK.frame(W, 258, 4, LOOK.dusk);
  const g = svg('g');
  const id = `crowds-clip-${++clipIds}`;
  const WALL = 346;
  const [TOP, FOOT] = [34, 224];
  f.svg.append(
    svg('defs', {},
      svg('clipPath', { id: `${id}-out` }, svg('rect', { x: 0, y: TOP, width: WALL, height: FOOT - TOP })),
      svg('clipPath', { id: `${id}-all` }, svg('rect', { x: 0, y: TOP, width: W, height: FOOT - TOP })),
    ),
    g,
  );
  let mode = 0;
  let share = 0.3; // speed as a share of the speed of sound
  let phase = 0.4;
  const seen = [false, false, false];
  const C = 34; // units per period: the wavelength when nothing moves
  const paint = () => {
    const v = share * C; // units per period
    const Y = 130;
    const N = 13;
    const x0 = [206, 70, 118][mode];
    const drift = mode === 1 ? 0 : v;
    const rings: SVGElement[] = [];
    const echoes: SVGElement[] = [];
    for (let k = 0; k < N; k++) {
      const age = k + phase;
      const [cx, r] = [x0 - drift * age, C * age];
      if (r < 2) continue;
      const a = Math.max(0.12, 1 - age / N);
      rings.push(svg('circle', { cx: cx.toFixed(2), cy: Y, r: r.toFixed(2), fill: 'none', stroke: NIGHT.call, 'stroke-width': 1.9, opacity: a.toFixed(3) }));
      // Past the wall, the crest comes back as if from the bat's mirror image.
      if (mode === 2 && cx + r > WALL) echoes.push(svg('circle', { cx: (2 * WALL - cx).toFixed(2), cy: Y, r: r.toFixed(2), fill: 'none', stroke: NIGHT.echo, 'stroke-width': 2.4, opacity: Math.max(0.6, a).toFixed(3) }));
    }
    const ratio = [1 / (1 - share), 1 + share, (1 + share) / (1 - share)][mode];
    const mover = (words: string) => [batSide(x0 + 10, Y, 0.8, { dusk: true }), LOOK.cream(x0 - 4, Y + 28, words, { anchor: 'middle', edge: LOOK.dusk[0] })];
    if (share > 0.05) seen[mode] = true;
    const all = seen.every(Boolean);
    redrawInPlace(g,
      svg('g', { 'clip-path': `url(#${id}-${mode === 2 ? 'out' : 'all'})` }, ...rings),
      svg('g', { 'clip-path': `url(#${id}-out)` }, ...echoes),
      ...(mode === 0 ? [...mover('moving →'), ear(362, Y, 'ahead', 40 * ratio), ear(38, Y, 'behind', 40 / (1 + share))]
        : mode === 1 ? [...mover('still'), ear(296, Y, '← moving', 40 * ratio)]
          : [
            svg('rect', { x: WALL, y: TOP, width: 14, height: FOOT - TOP, fill: '#a596b8' }),
            LOOK.pale(WALL + 18, Y + 4, 'wall'),
            ...mover('moving →'),
            LOOK.cream(x0 - 4, Y - 40, `echo ${(40 * ratio).toFixed(1)} kHz`, { anchor: 'middle', color: NIGHT.echo, edge: LOOK.dusk[0] }),
          ]),
      LOOK.cream(12, 22, 'calls at 40 kHz', { color: NIGHT.call }),
      LOOK.pale(388, 22, mode === 2 ? 'call violet, echo teal' : 'each ring is one crest', { anchor: 'end' }),
      LOOK.pale(12, 246, 'tried:'),
      ...['source', 'listener', 'wall'].map((n, k) => (seen[k] ? LOOK.cream : LOOK.pale)(56 + [0, 74, 150][k], 246, `${tick(seen[k])} ${n}`, all ? { color: LOOK.lit(COL.good) } : {})),
    );
    const heard = (r: number) => `a 40 kHz call heard at ${(40 * r).toFixed(1)} kHz`;
    f.readout.textContent = [
      `The bat chases its own crests ahead and leaves them behind, so they bunch up in front. Ahead: ${heard(ratio)}. Behind: ${heard(1 / (1 + share))}.`,
      `The crests are evenly spaced, but a listener running into them meets them more often than they were sent: ${heard(ratio)}.`,
      `The wall hears bunched crests and sends them back; the bat then runs into the echo. Shifted twice: ${heard(ratio)}, ${Math.round((ratio - 1) * 100)}% higher.`,
    ][mode] + (share <= 0.05 ? ' Raise the speed to see the crests bunch.' : !all ? '' : ' A real bat at 5 m/s goes 1.5% of the speed of sound.');
    if (all) t.done();
  };
  const run = stir(f.node, ctx, (dt) => { phase = (phase + dt * 3) % 1; paint(); }, 4);
  const chips = pick(['Moving source', 'Moving listener', 'Echo from a wall'], 0, (i) => { mode = i; paint(); run.wake(); });
  const s = slider('Speed', 0, 50, 1, share * 100, (v) => `${v}% of sound`, (v) => { share = v / 100; paint(); run.wake(); }, 'bat');
  f.controls.append(chips.node, s.node);
  paint();
  return f.node;
});

// ---- Doppler compensation -------------------------------------------------------

// What the reader should be able to feel: flying squeezes the echo's crests
// together, so a bat that wants its echo on the one note it hears best must
// call lower, and lower still the faster it goes. The reader is the bat: they
// tune the call until the echo lands, at one speed and then at another.
export const compensationFigure = figure(['fovea'], (_ctx, t) => {
  const f = LOOK.frame(W, 302, 4);
  const g = svg('g');
  f.svg.append(g);
  let speed = 5;
  let call: number = FOVEA.centre;
  const caught: number[] = [];
  const LO = 78000;
  const HI = 88000;
  const X = (hz: number) => 18 + ((hz - LO) / (HI - LO)) * 364;
  const BASE = 252;
  // How sharply the ear is tuned: a broad low hump, and the fovea's tall narrow peak.
  const keen = (hz: number) => 0.18 * Math.exp(-(((hz - 82000) / 5000) ** 2)) + 0.82 * Math.exp(-(((hz - FOVEA.centre) / (FOVEA.half * 1.2)) ** 2));
  const curve: [number, number][] = [];
  for (let hz = LO; hz <= HI; hz += 25) curve.push([X(hz), BASE - keen(hz) * 112]);
  /** Crests of a sound along a lane, their spacing changed ten times as much as the pitch is, so the eye can see it. */
  const lane = (hz: number, y: number, color: string, o = 1) => {
    const gap = 14 / (1 + (10 * (hz - FOVEA.centre)) / FOVEA.centre);
    let d = '';
    for (let x = 362; x > 176; x -= gap) d += `M${x.toFixed(1)},${y - 8}v16`;
    return svg('path', { d, stroke: color, 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: o });
  };
  const good = LOOK.deep(COL.good);
  const bad = LOOK.deep(COL.bad);
  const paint = () => {
    const echo = echoPitch(call, speed);
    const hit = inFovea(echo);
    const [a, b] = [X(call), X(echo)];
    const [low, high] = [X(FOVEA.centre - FOVEA.half), X(FOVEA.centre + FOVEA.half)];
    redraw(g,
      // The same sounds as crests: what goes out, what comes back, and what the ear is built for.
      LOOK.ink(12, 26, 'call, going out', { color: DEEP.call }), lane(call, 22, COL.call),
      LOOK.ink(12, 53, 'echo, coming back', { color: hit ? DEEP.echo : bad }), lane(echo, 49, hit ? COL.echo : COL.bad),
      LOOK.soft(12, 80, 'the note it hears best'), lane(FOVEA.centre, 76, LOOK.color.soft, 0.75),
      batAbove(160, 36, 0.62, 0, false), svg('rect', { x: 368, y: 10, width: 14, height: 52, fill: COL.rock }),
      LOOK.ink(12, 116, 'how keenly the bat hears each pitch'),
      svg('rect', { x: low - 1, y: 136, width: high - low + 2, height: BASE - 136, fill: COL.echo, opacity: 0.28 }),
      svg('path', { d: `${pathOf(curve)}L${X(HI)},${BASE}L${X(LO)},${BASE}Z`, fill: COL.bat, opacity: 0.1 }),
      svg('path', { d: pathOf(curve), fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.8 }),
      svg('path', { d: `M18,${BASE} H382`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      ...[78, 80, 82, 84, 86, 88].flatMap((k) => [svg('path', { d: `M${X(k * 1000)},${BASE} v5`, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(X(k * 1000), BASE + 19, `${k}`, { anchor: 'middle' })]),
      LOOK.soft(382, BASE + 36, 'pitch, kHz', { anchor: 'end' }),
      LOOK.ink((low + high) / 2, 132, 'fovea', { anchor: 'middle', color: DEEP.echo }),
      chirp([[a, BASE - 2], [a, 196]], COL.call, 3.4),
      LOOK.ink(a < 50 ? a + 9 : a - 9, 204, 'call', { anchor: a < 50 ? 'start' : 'end', color: DEEP.call, edge: LOOK.paper[0] }),
      chirp([[b, BASE - 2], [b, 164]], hit ? COL.echo : COL.bad, 3.4),
      LOOK.ink(b > 345 ? b - 10 : b + 10, 170, 'echo', { anchor: b > 345 ? 'end' : 'start', color: hit ? DEEP.echo : bad, edge: LOOK.paper[0] }),
      b - a > 14 ? svg('path', { d: `M${a + 5},${BASE - 26} H${b - 6} m-6,-4.5 l6,4.5 l-6,4.5`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.6 }) : null,
      LOOK.ink(388, 116, hit ? '✓ echo in the fovea' : '✕ echo misses', { anchor: 'end', color: hit ? good : bad }),
    );
    const drop = (FOVEA.centre - call) / 1000;
    const below = `${Math.abs(drop).toFixed(1)} kHz ${drop >= 0 ? 'below' : 'above'} its usual note`;
    f.readout.textContent = speed === 0
      ? hit ? 'Hanging still, the bat gets back the note it sent. Now let it fly.' : 'Hanging still, the bat gets back the note it sent, so any change to the call is a miss.'
      : hit
        ? `At ${speed} m/s, calling ${below} puts the echo squarely in the fovea.${caught.length < 2 ? ' Change the speed and find the call again.' : ' The faster it flies, the lower it has to call.'}`
        : echo > FOVEA.centre
          ? `At ${speed} m/s the echo comes back squeezed, higher than the note the bat hears best. Change the call until the echo’s crests match the gray ones.`
          : 'Too far: now the echo comes back lower than the note the bat hears best.';
  };
  // Only a call the reader stops at counts, not one passed on the way.
  const settle = () => {
    if (speed < 2 || !inFovea(echoPitch(call, speed)) || caught.some((v) => Math.abs(v - speed) < 1)) return;
    caught.push(speed);
    paint();
    if (caught.length >= 2) t.done();
  };
  const s = slider('Bat speed', 0, 8, 0.5, speed, (v) => `${v} m/s`, (v) => { speed = v; paint(); }, 'bat');
  const c = slider('The bat’s call', 78, 84, 0.1, call / 1000, (v) => `${v.toFixed(1)} kHz`, (v) => { call = Math.round(v * 10) * 100; paint(); }, 'call');
  for (const x of [s, c]) x.node.addEventListener('change', settle);
  f.controls.append(s.node, c.node);
  paint();
  return f.node;
});

// ---- Jamming -----------------------------------------------------------------------

/** The width of each bat's search call and of the band it listens in, hertz. */
export const BAND = 2000;
/** How much of bat A's listening band (centred on `a`) a neighbour calling at `b` covers, 0 to 1. */
export const overlap = (a: number, b: number, band = BAND) => Math.max(0, Math.min(1, 1 - Math.abs(a - b) / band));

// What the reader should be able to work out: a loud neighbor calling inside
// the band a bat listens in hides its faint echo, and moving the call moves
// the band, so two bats a few kilohertz apart can hunt side by side.
export const jamFigure = figure(['clear'], (_ctx, t) => {
  const f = LOOK.frame(W, 290, 4);
  const g = svg('g');
  f.svg.append(g);
  let A = 26400;
  const b = 26000;
  let jamCall = false;
  let cleared = false;
  const LO = 18000;
  const HI = 36000;
  const X = (hz: number) => 14 + ((hz - LO) / (HI - LO)) * 372;
  const [TOP, BASE] = [138, 254];
  const noise = LOOK.deep(COL.noise);
  const paint = () => {
    const o = jamCall ? 1 : overlap(A, b);
    const jammed = o > 0;
    // Labels beside each band, on the side away from the other bat's, so they never overlap.
    const aRight = A >= b;
    const beside = (centre: number, right: boolean, y: number, words: string, color: string) =>
      LOOK.ink(right ? X(centre + BAND / 2) + 7 : X(centre - BAND / 2) - 7, y, words, { anchor: right ? 'start' : 'end', color });
    const bar = (centre: number, color: string, top: number, a: number) => svg('rect', { x: X(centre - BAND / 2), y: top, width: X(centre + BAND / 2) - X(centre - BAND / 2), height: BASE - top, fill: color, opacity: a });
    // B's jamming call: a wavering sweep across A's band.
    const sweep: [number, number][] = [];
    for (let k = 0; k <= 160; k++) sweep.push([X(A - 4000 + 8000 * (k / 160)), 176 + 11 * Math.sin((k * 60 * 0.9) / 160)]);
    const verdict = jamCall ? 'B sends its jamming call into A’s buzz' : jammed ? 'B’s call lands in the band A listens in' : 'Each bat hears its own echoes clearly';
    redraw(g,
      // The scene: A chasing a moth, B close by.
      front(60, 42, 28, COL.call, 1.5, 0, 0.6, 1), front(168, 42, 24, COL.echo, 1.5, Math.PI, 0.6, 1), front(100, 100, 28, COL.noise, 1.5, 0, 0.6, 1),
      batSide(56, 42, 0.74), mothTop(178, 42, 0.8), batSide(96, 100, 0.74),
      LOOK.ink(36, 64, 'bat A', { anchor: 'middle' }), LOOK.ink(12, 124, 'bat B, 2 m away'),
      ...para(224, 28, `${jamCall || jammed ? '✕' : '✓'} ${verdict}`, 25, { strong: true, step: 17, color: LOOK.deep(jamCall || jammed ? COL.bad : COL.good) }),
      LOOK.soft(388, 126, 'what A hears, by pitch', { anchor: 'end' }),
      // The spectrum: what A hears, by pitch.
      svg('rect', { x: X(A - BAND / 2), y: TOP, width: X(A + BAND / 2) - X(A - BAND / 2), height: BASE - TOP, fill: COL.call, 'fill-opacity': 0.09, stroke: COL.call, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }),
      beside(A, jamCall ? false : aRight, jamCall ? 158 : TOP + 12, 'A listens here', DEEP.call),
      ...(jamCall
        ? [chirp(sweep, COL.noise, 2.8), LOOK.ink(X(A + BAND / 2) + 7, 158, 'B’s jamming call', { color: noise, anchor: 'start' })]
        : [bar(b, COL.noise, 170, 0.62), beside(b, !aRight, 186, 'B’s call', noise)]),
      bar(A, COL.echo, 234, 0.95),
      beside(A, aRight, 248, 'A’s echo', DEEP.echo),
      svg('path', { d: `M14,${BASE} H386`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      ...[18, 22, 26, 30, 34].flatMap((k) => [svg('path', { d: `M${X(k * 1000)},${BASE} v5`, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(X(k * 1000), BASE + 19, `${k}`, { anchor: 'middle' })]),
      LOOK.soft(388, BASE + 19, 'kHz', { anchor: 'end' }),
    );
    if (!jamCall && o === 0) cleared = true;
    f.readout.textContent = jamCall
      ? 'Mexican free-tailed bats have a call for this: a wavering sweep that covers the pitches of a rival\'s buzz just as it closes on a moth. The rival misses far more often.'
      : jammed
        ? `A calls at ${(A / 1000).toFixed(1)} kHz and B at ${(b / 1000).toFixed(1)}, inside the band A listens in. B's call is far louder than A's echo from the moth, which is lost under it. Slide A's call away from B's.`
        : `A has moved its call to ${(A / 1000).toFixed(1)} kHz, clear of B's. A's faint echo is now the loudest thing in the band it listens in, and the two bats can hunt side by side.`;
    if (cleared) t.done();
  };
  const s = slider('Bat A’s call', 20000, 32000, 100, A, (v) => `${(v / 1000).toFixed(1)} kHz`, (v) => { A = v; paint(); }, 'call');
  const jc = toggles(['Show B’s jamming call'], [false], (on) => { jamCall = on[0]; paint(); });
  f.controls.append(s.node, jc.node);
  paint();
  return f.node;
});

// ---- The emergence on radar (time lapse) -----------------------------------------

/** Minutes from the first bats out to the last, in the model. */
export const EMERGE_MINUTES = 150;
/** How fast the cloud of bats spreads from the cave, km a minute (about 30 km an hour). */
export const SPREAD = 0.5;

/** The share of the colony that leaves in the minute around `m` (a smooth rise and fall over 150 minutes). */
export const emergeRate = (m: number) => (m < 0 || m > EMERGE_MINUTES ? 0 : (Math.PI / (2 * EMERGE_MINUTES)) * Math.sin((Math.PI * m) / EMERGE_MINUTES));
/** The share of the colony out of the cave by minute `m`. */
export const emerged = (m: number) => (m <= 0 ? 0 : m >= EMERGE_MINUTES ? 1 : (1 - Math.cos((Math.PI * m) / EMERGE_MINUTES)) / 2);
/** How dense the bats are, in the model, `km` from the cave at minute `m`: those that left `km / SPREAD` minutes ago, spread round a ring. */
export const density = (km: number, m: number) => emergeRate(m - km / SPREAD) / Math.max(km, 2);

// What the reader should be able to work out: a blot that grows from one
// point, opens into a ring and thins is a colony leaving one cave and
// spreading out, which rain would not do.
export const radarFigure = figure(['end'], (ctx, t) => {
  const H = 296;
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const CAVE: [number, number] = [172, 160];
  const PX = 1.6; // units a kilometer
  const RADAR: [number, number] = [CAVE[0] + 31 * PX, CAVE[1] - 1 * PX];
  const CITY: [number, number] = [CAVE[0] - 13 * PX, CAVE[1] + 30 * PX];
  const PEAK = density(2, EMERGE_MINUTES / 2 + 4);
  const EDGE = LOOK.paper[0];
  let minute = 0;
  const paint = () => {
    const rings: SVGElement[] = [];
    for (let km = 0; km <= 120; km += 3) {
      const a = Math.min(0.85, density(km + 1.5, minute) / PEAK);
      if (a >= 0.012) rings.push(svg('circle', { cx: CAVE[0], cy: CAVE[1], r: (km + 1.5) * PX, fill: 'none', stroke: COL.bat, 'stroke-width': 3 * PX + 0.3, opacity: (0.8 * a ** 0.6).toFixed(3) }));
    }
    const reach = Math.min(minute * SPREAD, 120);
    redraw(g,
      ...[40, 80].flatMap((km) => [
        svg('circle', { cx: RADAR[0], cy: RADAR[1], r: km * PX, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1, 'stroke-dasharray': '3 5', opacity: 0.75 }),
        LOOK.soft(RADAR[0] + km * PX * 0.72, RADAR[1] - km * PX * 0.72, `${km} km`, { edge: EDGE, anchor: 'middle' }),
      ]),
      ...rings,
      reach > 8 ? svg('circle', { cx: CAVE[0], cy: CAVE[1], r: reach * PX, fill: 'none', stroke: COL.bat, 'stroke-width': 1.3, opacity: 0.6 }) : null,
      reach > 25 && reach < 88 ? LOOK.ink(CAVE[0], CAVE[1] + reach * PX + 15, `first bats, ${Math.round(reach)} km out`, { anchor: 'middle', edge: EDGE }) : null,
      svg('circle', { cx: CITY[0], cy: CITY[1], r: 4, fill: LOOK.color.ink }), LOOK.soft(CITY[0] - 8, CITY[1] + 4, 'San Antonio', { edge: EDGE, anchor: 'end' }),
      svg('circle', { cx: CAVE[0], cy: CAVE[1], r: 5, fill: '#fff', stroke: LOOK.color.ink, 'stroke-width': 2 }), LOOK.ink(CAVE[0] - 9, CAVE[1] - 9, 'Bracken Cave', { anchor: 'end', edge: EDGE }),
      svg('path', { d: `M${RADAR[0]},${RADAR[1] - 8} l-6.5,12 h13 Z`, fill: LOOK.color.ink, stroke: EDGE, 'stroke-width': 1.2 }),
      LOOK.soft(RADAR[0] + 10, RADAR[1] + 4, 'radar, New Braunfels', { edge: EDGE }),
      svg('path', { d: `M${388 - 40 * PX},${H - 12} v-5 v2.5 h${40 * PX} v-2.5 v5`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.6 }), LOOK.soft(388 - 20 * PX, H - 22, '40 km', { anchor: 'middle', edge: EDGE }),
      LOOK.ink(12, 26, `${Math.floor(minute / 60)} h ${String(Math.round(minute % 60)).padStart(2, '0')} min`, { as: 'title', edge: EDGE }),
      LOOK.soft(12, 44, `${Math.round(emerged(minute) * 100)}% of the colony out`, { edge: EDGE }),
    );
    const front = Math.min(minute * SPREAD, 120);
    f.readout.textContent = minute === 0
      ? 'Late afternoon: the first bats spiral out of the cave mouth. Press Play.'
      : minute < EMERGE_MINUTES
        ? `Bats still pouring out; the first ones are about ${Math.round(front)} km away, high enough for the radar beam to catch them.`
        : `The cave is empty. The ring spreads ${Math.round(front)} km and thins as the bats scatter to feed over farms and towns.`;
    if (minute >= 239) t.done();
  };
  const s = slider('Time', 0, 240, 1, 0, (v) => `${v} min`, (v) => { minute = v; paint(); }, 'bat');
  const p = player(s, ctx, { seconds: 14 });
  f.controls.append(p.node, s.node);
  paint();
  return f.node;
});

export const FIGS: Record<string, FigureFactory> = {
  'crowds-radar': radarFigure,
  'crowds-waves': wavesFigure,
  'crowds-compensation': compensationFigure,
  'crowds-jam': jamFigure,
};
