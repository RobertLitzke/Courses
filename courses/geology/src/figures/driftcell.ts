// The Whidbey branch, W3: a drift cell fed by an eroding bluff, and what a
// bulkhead at the bluff's foot does to the beach farther along.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { stir } from '../../../../models/diagram-art/src/stage';
import { COL, figure, guessFirst, pills, player, slider } from './kit';
import { INK, LOOK } from './look';
import { arrow, FILL, said, shape } from './pieces';

const W = 400;
/** The bluff's stretch of shore, and where the land ends. */
const BL = 150;
const BR = 230;
const SHORE = 104;

/** Beach width, px, at `x` along the shore, with waves from `angle` degrees (negative from the left), after `years` behind a bulkhead (or none). */
export function beachWidth(x: number, angle: number, bulkhead: boolean, years: number): number {
  const q = Math.sin((2 * Math.abs(angle) * Math.PI) / 180);
  const dir = angle < 0 ? 1 : -1; // waves from the left push sand right
  const dist = dir > 0 ? x - BR : BL - x; // distance downdrift of the bluff
  if (x >= BL && x <= BR) return bulkhead ? 2 : 10;
  if (dist < 0) return 5; // updrift: little supply
  const fed = 6 + 18 * q * Math.exp(-dist / 400);
  if (!bulkhead) return fed;
  const front = years * 6 * q; // how far the starved stretch has moved down the shore
  const gone = Math.max(0, Math.min(1, (front - dist) / 40));
  return fed - (fed - 3) * gone;
}

const SAND = '#ecd59b';
/** Seconds the waves keep coming after the reader last did something; px a second they and the sand travel. */
const LINGER = 4;
const SPEED = { wave: 90, sand: 200 } as const;

// What it is for: working out that beach sand travels, so walling off its
// source starves the beach down the shore, not the one in front.
export const driftCellFigure = figure(['starved'], (ctx, t) => {
  const H = 268;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'A stretch of shore seen from above. Waves come in at an angle and carry sand along the beach. A feeder bluff in the middle supplies the sand. With a bulkhead built at its foot, the beach down the shore from it narrows year by year, while a dashed line keeps the old edge of the beach.');
  let angle = -30;
  let bulk = 0;
  let years = 0;
  let run = 0;
  let isOpen: () => boolean = () => false;
  const [BLUE, RED, BROWN] = [LOOK.deep(COL.water), LOOK.deep(COL.heat), '#7a4f24'];
  const edge = (walled: boolean): P[] => Array.from({ length: W / 4 + 1 }, (_, i): P => [i * 4, SHORE + 1.7 * beachWidth(i * 4, angle, walled, years)]);
  const clip = `drift-${Math.random().toString(36).slice(2, 8)}`;
  const [moving, beach, sands, g] = [svg('g', { 'clip-path': `url(#${clip})` }), svg('g'), svg('g'), svg('g')];
  f.svg.append(
    svg('clipPath', { id: clip }, svg('rect', { x: 0, y: SHORE, width: W, height: H - SHORE })),
    svg('rect', { y: SHORE, width: W, height: H - SHORE, fill: FILL.water }), moving, beach, sands,
    svg('rect', { width: W, height: SHORE, fill: '#d6dbb8' }), g,
  );
  /** Only what travels: the crests coming in, and the sand going along the beach. */
  const flow = () => {
    const a = (angle * Math.PI) / 180;
    const [dx, dy] = [-Math.sin(a), -Math.cos(a)];
    const crests: SVGElement[] = [];
    for (let k = 0; k < 9; k++) {
      const out = 240 - ((k * 34 + run * SPEED.wave) % 306);
      const [cx, cy] = [200 - dx * out, SHORE + 20 - dy * out];
      crests.push(line(cx - 420 * Math.cos(a), cy + 420 * Math.sin(a), cx + 420 * Math.cos(a), cy - 420 * Math.sin(a), '#ffffff', 2.4, { opacity: 0.75 }));
    }
    redraw(moving, ...crests);
    const dir = angle < 0 ? 1 : -1;
    const grains: SVGElement[] = [];
    if (Math.abs(angle) > 4) for (let k = 0; k < 5; k++) {
      const along = (k * 80 + run * SPEED.sand) % W;
      const x = dir > 0 ? along : W - along;
      const w = beachWidth(x, angle, bulk === 1, years);
      if (w < 5.5) continue;
      grains.push(arrow(x - dir * 13, SHORE + 0.85 * w, x + dir * 13, SHORE + 0.85 * w, BROWN, 3));
    }
    redraw(sands, ...grains);
  };
  const paint = () => {
    const now = edge(bulk === 1);
    const right = angle < 0;
    const still_ = Math.abs(angle) <= 4;
    const a = (angle * Math.PI) / 180;
    const downX = right ? 330 : 50;
    const w = beachWidth(downX, angle, bulk === 1, years);
    const mid = right ? 316 : 76;
    redraw(beach,
      shape([[0, SHORE], ...now, [W, SHORE]], SAND),
      svg('polyline', { points: said(now), fill: 'none', stroke: '#b8904c', 'stroke-width': 1.4 }),
      // Where the fine sand is gone the cobbles under it show.
      ...now.filter(([x], i) => i % 2 === 0 && bulk && (x < BL || x > BR) && beachWidth(x, angle, false, years) - beachWidth(x, angle, true, years) > 2).flatMap(([x], i) => [0, 1].map((j) => svg('ellipse', { cx: x + j * 4, cy: SHORE + 3 + j * 4.5 + (i % 3), rx: 3, ry: 2.2, fill: j ? '#8d8a86' : '#a5a29c' }))),
      bulk ? svg('polyline', { points: said(edge(false)), fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }) : null,
    );
    const hachures = Array.from({ length: 9 }, (_, i) => line(BL + 6 + i * 8.5, SHORE - 20, BL + 4 + i * 9, SHORE - 5, BROWN, 1.6));
    redraw(g,
      line(0, SHORE, W, SHORE, INK, 1.6),
      shape([[BL, SHORE], [BL + 5, SHORE - 24], [BR - 5, SHORE - 24], [BR, SHORE]], '#c39a66'), ...hachures,
      // The house on top, seen from above.
      svg('rect', { x: 180, y: SHORE - 44, width: 20, height: 15, fill: '#a4553f' }), line(180, SHORE - 36.5, 200, SHORE - 36.5, '#f6dcc4', 1.4),
      LOOK.ink(BR + 6, SHORE - 13, 'feeder bluff'),
      bulk ? line(BL - 2, SHORE + 1, BR + 2, SHORE + 1, '#3f3b3a', 6) : null,
      bulk ? LOOK.ink(BL - 8, SHORE - 13, 'bulkhead', { anchor: 'end' }) : null,
      LOOK.ink(12, 24, bulk ? `${years} ${years === 1 ? 'year' : 'years'} after the bulkhead` : 'no bulkhead', { as: 'title' }),
      LOOK.soft(388, 24, 'seen from above', { anchor: 'end' }),
      bulk && !still_ ? LOOK.soft(388, 42, 'dashed: without the bulkhead', { anchor: 'end' }) : null,
      still_ ? null : LOOK.ink(mid, SHORE + 66, !bulk ? 'wide: fed by the bluff' : w < 8 ? 'stripped to cobbles' : 'the beach down the shore', { anchor: 'middle', color: bulk && w < 8 ? RED : '#5a3714', edge: FILL.water }),
      arrow(200 + 30 * Math.sin(a), 236 + 30 * Math.cos(a), 200 - 26 * Math.sin(a), 236 - 26 * Math.cos(a), BLUE, 3.4),
      LOOK.ink(right ? 222 : 178, 254, 'waves', { anchor: right ? 'start' : 'end', color: BLUE, edge: FILL.water }),
    );
    flow();
    if (!isOpen()) return;
    f.readout.textContent = still_
      ? 'Waves arriving straight on stir the sand up and down the beach but carry it nowhere. Turn the waves.'
      : !bulk
        ? `Waves come in at an angle, wash sand up the beach slantwise and drag it straight back, so every wave moves it a step along the shore. The bluff feeds the beach ${right ? 'to its right' : 'to its left'}, which stays wide. Now armor the bluff.`
        : w < 8
          ? `${years} years on. The bulkhead stopped the bluff from feeding the beach, but the waves kept carrying the old sand away. The beach down the shore has been stripped to cobbles, even though nobody built anything there.`
          : `${years} years on. Nothing new comes from the bluff, and the waves keep moving sand away. The starved stretch is creeping down the shore.`;
    if (bulk && w < 8 && t.goal === 'starved') t.done();
  };
  const motion = stir(f.svg, ctx, (dt) => { run += dt; flow(); }, LINGER);
  const as = slider('Waves from', -45, 45, 1, angle, (v) => (v === 0 ? 'straight on' : `${Math.abs(v)}° ${v < 0 ? 'left' : 'right'}`), (v) => { angle = v; motion.wake(); paint(); }, 'water');
  const bs = pills('Bulkhead', { options: ['None', 'Built'], value: 0, onInput: (v) => { bulk = v; motion.wake(); paint(); } });
  const ys = slider('Years since', 0, 60, 1, 0, (v) => `${v}`, (v) => { years = v; motion.wake(); paint(); }, 'old');
  isOpen = guessFirst(t, f, {
    ask: 'Someone builds a concrete bulkhead at the foot of this eroding bluff to protect a house on top. What happens to the beach a kilometer down the shore? Guess first.',
    options: ['It narrows over the years, because the bluff no longer feeds it', 'Nothing: the bulkhead only changes that one property', 'It grows, because less mud washes onto it'],
    answer: 0, reveal: 'done',
    sliders: [as, bs, ys],
    after: () => paint(),
  });
  f.controls.append(as.node, bs.node, player(ys, ctx, { seconds: 10 }).node, ys.node);
  paint();
  return f.node;
});
