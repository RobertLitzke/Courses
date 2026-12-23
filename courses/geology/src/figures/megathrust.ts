// Lesson 20, Barnacles above the tide: a subduction zone whose plates are
// locked, played through centuries of squeezing and then the earthquake,
// with three places marked (an island near the trench, a coast town, a town
// inland) that rise or sink; and minutes after it, the tsunami leaving the
// raised sea floor. Plus a still of how a barnacle line measures uplift.

import { svg } from 'didactics/dom';
import { arrow, line, note, redraw, small, still } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, player, slider } from './kit';
import { groundAt, H as ART_H, KMX, MPX, paintMargin, SEA, slabTop } from './megathrust-art';

const W = 400;
/** Good and bad from the palette, light enough to read on the sky. */
const UP = '#a9e6b4';
const FELL = '#ffb3a1';
const TRENCH_X = 18 * KMX;

/** Years of squeezing before the earthquake. */
export const CYCLE = 300;

/** Height change of the ground in the earthquake, metres, at `km` from the trench (Alaska 1964 in shape and size, simplified). */
export function coseismic(km: number): number {
  return 9 * Math.exp(-(((km - 110) / 55) ** 2)) - 2.2 * Math.exp(-(((km - 230) / 70) ** 2));
}

/** Height change at `km` after `years` of the cycle; the squeezing between earthquakes undoes the jump, slowly. */
export function uplift(km: number, years: number): number {
  // At the end of the cycle the earthquake gives it all back.
  return years < CYCLE ? -coseismic(km) * (years / CYCLE) : 0;
}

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
  const art: Stage = stage(W, ART_H, (c) => paintMargin(c, art, {
    bend: quaked ? spring() : years / CYCLE,
    bent: (km) => -coseismic(km),
    years, quaked, sea,
    shock: quaked ? Math.max(0, 1 - minutes / 5) * (0.55 + 0.45 * Math.exp(-since)) : 0,
  }));
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'A cross-section of a subduction zone: an ocean plate sinks under a continent at a trench on the left. An island stands near the trench, a coast town further in, and a town inland. Over centuries the locked edge of the continent is dragged down near the trench and bulges up inland; in the earthquake it springs back, lifting the island and the sea floor and dropping the coast town, and a tsunami spreads from the raised sea.');
  /** What is left of the bend just after the slip: a stiff spring, gone in a second and a half. */
  const spring = () => (since > 1.5 ? 0 : Math.exp(-4 * since) * Math.cos(15 * since));
  /** Metres the sea stands up: lifted whole with the sea floor, then running off both ways as two waves of half the height. */
  const sea = (km: number) => {
    if (!quaked) return 0;
    const out = minutes * 3.6; // km: about 220 m/s in 4 km of water
    const k = Math.min(1, minutes / 8);
    const wave = (at: number, width: number) => 4.5 * Math.exp(-(((km - at) / width) ** 2));
    return (wave(110 - out, 55 - 25 * k) + wave(110 + out * 1.05, 55 - 33 * k)) * (1 - Math.max(0, spring())) * Math.min(1, Math.max(0, (244 - km) / 8));
  };
  const paint = () => {
    const now = quaked ? CYCLE : years;
    const crest = 110 - minutes * 3.6;
    redraw(g,
      words(14, 34, quaked ? (minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : 'Earthquake') : `${Math.round(years)} years`, { as: 'figure' }),
      words(15, 54, quaked ? (minutes ? 'after the earthquake' : 'how far each place jumped') : 'since the last earthquake'),
      // Each place, and how far it has moved.
      ...PLACES.flatMap((p) => {
        const x = p.km * KMX;
        const top = groundAt(p.km) - uplift(p.km, now) * MPX;
        // The island's name stays where its peak began, with an arrow down to where it is now; the towns' ride along.
        const falls = p.name === 'island';
        const y = falls ? groundAt(p.km) - 13 : top - 18;
        const dz = quaked ? coseismic(p.km) : uplift(p.km, now);
        return [
          words(x, y, p.name, { anchor: 'middle' }),
          Math.abs(dz) > 0.05 ? words(x, y - 15, `${dz > 0 ? '▲' : '▼'} ${Math.abs(dz).toFixed(1)} m`, { anchor: 'middle', color: dz > 0 ? UP : FELL }) : null,
          falls && top - y > 30 ? svg('path', { d: `M${x},${y + 5} V${top - 11} M${x - 4},${top - 15.5} L${x},${top - 11} L${x + 4},${top - 15.5}`, fill: 'none', stroke: FELL, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) : null,
        ];
      }),
      words(4, SEA + 25, 'trench', { as: 'note' }),
      leader(20, SEA + 29, TRENCH_X, SEA + 43),
      leader(66, 240, 78, slabTop(82) + 3, '#ffd2a8'),
      words(14, 252, quaked ? 'the fault has slipped' : 'locked: stuck together here', { color: '#ffd2a8' }),
      words(14, 274, 'ocean plate, sinking'),
      words(392, SEA + 40, 'continent', { anchor: 'end' }),
      words(392, SEA + 96, 'hot mantle', { anchor: 'end' }),
      quaked && minutes >= 2 ? words(Math.max(34, Math.min(62, crest * KMX)), SEA - 25, 'tsunami', { anchor: 'middle' }) : null,
      quaked && minutes >= 14 ? words(Math.min(196, (110 + minutes * 3.78) * KMX - 14), SEA + 24, 'tsunami', { anchor: 'middle' }) : null,
    );
    art.paint();
    if (!isOpen()) return;
    const [isl, coast] = PLACES.map((p) => uplift(p.km, now));
    const inland = coseismic(PLACES[2].km);
    f.readout.textContent = !quaked
      ? years === 0
        ? 'Just after an earthquake. The plates are locked again. Play the centuries. (Heights are exaggerated.)'
        : `Year ${Math.round(years)}. The sinking plate drags the stuck edge of the continent down with it: the island has sunk ${(-isl).toFixed(1)} m, while the squeezed crust bulges up behind it, and the coast town has risen ${coast.toFixed(1)} m. Nobody notices; it is a few millimetres a year.`
      : minutes === 0
        ? `The fault lets go and the edge springs back in minutes. The island jumps up ${coseismic(PLACES[0].km).toFixed(1)} m and the sea floor around it rises too, lifting the sea above it. The coast town drops ${(-coseismic(PLACES[1].km)).toFixed(1)} m, back down to the edge of the sea. The inland town barely moves (${inland.toFixed(1)} m). Now play the minutes after.`
        : `${minutes} minutes later. The sea that was lifted runs off in both directions as a tsunami, racing out across the deep ocean at about 800 km an hour${minutes >= 26 ? ' and over the coast town, which has just dropped to meet it' : ' and in toward the coast, which has just dropped to meet it'}.`;
    if (quaked && minutes >= 28 && t.goal === 'wave') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => {
    if (since > 1.5) return;
    since += dt;
    art.paint();
  }, 3);
  const ys = slider('Years', 0, CYCLE, 1, 0, (v) => (v >= CYCLE ? 'the earthquake' : `${v}`), (v) => {
    years = v;
    if (v >= CYCLE && !quaked) {
      quaked = true;
      since = motion.wake() ? 0 : 9;
      ms.input.disabled = false;
    }
    if (v < CYCLE) {
      quaked = false;
      minutes = 0;
      ms.set(0);
      ms.input.disabled = true;
    }
    paint();
  }, 'old');
  const ms = slider('Minutes after the earthquake', 0, 30, 1, 0, (v) => `${v}`, (v) => { minutes = v; paint(); }, 'water');
  ms.input.disabled = true;
  const isOpen = guessFirst(t, f, {
    ask: 'The plates under this coast have been locked for 300 years. When the earthquake comes, will the coast town go up or down? Guess first.',
    options: ['Up', 'Down', 'Neither'],
    answer: 1, reveal: 'done',
    sliders: [ys],
    after: () => paint(),
  });
  f.controls.append(player(ys, ctx, { seconds: 10 }).node, ys.node, player(ms, ctx, { seconds: 8 }).node, ms.node);
  paint();
  return f.node;
});

// ---- The barnacle line: a still -----------------------------------------------------------------

export const barnacleStill = () => {
  const { node, svg: s } = still(W, 200);
  const panel = (x0: number, title: string, lift: number): SVGElement[] => {
    const w = 180;
    const hi = 70;
    const lo = 120;
    const out: SVGElement[] = [
      svg('rect', { x: x0, y: 20, width: w, height: 150, fill: '#e6eef3' }),
      svg('rect', { x: x0, y: hi + 10, width: w, height: 150 - hi + 10, fill: COL.water, opacity: 0.18 }),
      svg('polygon', { points: `${x0 + 70},20 ${x0 + w},20 ${x0 + w},170 ${x0 + 40},170`, fill: '#8e8378' }),
      line(x0, hi + 10, x0 + w, hi + 10, COL.water, 1.2, { 'stroke-dasharray': '4 3' }),
      line(x0, lo, x0 + w, lo, COL.water, 1.2, { 'stroke-dasharray': '4 3' }),
      small(x0 + 4, hi + 6, 'high tide', { fill: COL.water }),
      small(x0 + 4, lo - 4, 'low tide', { fill: COL.water }),
    ];
    const top = hi + 10 - lift;
    out.push(svg('rect', { x: x0 + 60, y: top, width: 14, height: 22, fill: lift ? '#f3efe6' : '#d8cfb8', stroke: COL.soft, 'stroke-width': 0.6 }));
    out.push(small(x0 + 80, top + 10, lift ? 'barnacles, dead and bleached' : 'barnacles live here', { bold: true }));
    if (lift) {
      out.push(arrow(x0 + 150, hi + 10, x0 + 150, top + 2, COL.good, 1.6));
      out.push(small(x0 + 154, (hi + 10 + top) / 2 + 3, 'uplift', { fill: COL.good, bold: true }));
    }
    out.push(note(x0 + w / 2, 190, title, { anchor: 'middle', bold: true }));
    return out;
  };
  s.append(svg('rect', { width: W, height: 200, fill: COL.paper }), ...panel(10, 'Before the earthquake', 0), ...panel(210, 'After: the top of the band, lifted', 34));
  s.setAttribute('aria-label', 'Two panels of a rocky shore. Before: a band of barnacles grows on the rock just below high tide. After the earthquake: the whole rock has been lifted, and the band of dead white barnacles stands above the new high tide; the height of its top above where barnacles now grow measures the uplift.');
  return { node };
};
