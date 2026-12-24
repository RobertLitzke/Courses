// The field guide's plates (Didactics field-guide.ts): a playbook card for
// each lesson, drawn in code from the plays the board already runs, so a
// plate costs no image file. One kind so far:
//
// `play`: a play from plays/ frozen before the snap, every offensive
// assignment chalked in (models/playboard drawBoard), with what the lesson
// turns on marked: `ring` circles players in chalk (the blockers that win
// the count, the man left unblocked), `defense` draws the defenders' drops
// dashed in red, and `zones` washes the grass each zone defender owns, as
// polygons of [x, y] in yards from the ball, and `space` washes open grass
// in yellow ([x, y, half width, half height] in yards). `variant` picks one version of
// a play with several.
//
// The look is the course's own (figures/kit.ts): chalk on turf from nearly
// overhead, blue offense, red defense, a white ring on the man to watch.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { drawBoard, viewOf } from 'playboard/draw';
import { firstMoment, withVariant } from 'playboard/play';
import { COL } from './figures/kit';
import { PLAYS } from './plays';

type Pt = readonly [number, number];
const pts = (v: unknown): Pt[][] => (Array.isArray(v) ? v.filter(Array.isArray).map((z) => (z as unknown[]).filter(Array.isArray).map((p) => [Number((p as unknown[])[0]), Number((p as unknown[])[1])] as const)) : []);

const play: PlateDrawing = (o) => {
  const base = PLAYS[String(o.play)];
  if (!base) throw new Error(`No play ${String(o.play)}`);
  const p = withVariant(base, typeof o.variant === 'string' ? o.variant : undefined);
  const into = svg('svg', { role: 'img', 'aria-label': p.title }) as SVGSVGElement;
  const ring = Array.isArray(o.ring) ? o.ring.map(String) : [];
  const space = Array.isArray(o.space) ? o.space.filter((e): e is number[] => Array.isArray(e) && e.length === 4).map((e) => e.map(Number) as unknown as readonly [number, number, number, number]) : [];
  drawBoard(into, p, firstMoment(p), COL, { clock: false, ringed: ring, zones: pts(o.zones), space });
  if (o.defense === true) {
    const v = viewOf(p);
    const drops = svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    for (const d of p.players) {
      if (d.side !== 'defense' || d.path.length < 2) continue;
      const line = d.path.map((k, i) => `${i ? 'L' : 'M'}${v.px(k[0]).toFixed(1)},${v.py(k[1]).toFixed(1)}`).join(' ');
      const [ex, ey] = d.path[d.path.length - 1];
      drops.append(
        svg('path', { d: line, stroke: d.key ? COL.chalk : COL.defense, 'stroke-width': d.key ? 2.6 : 2.2, 'stroke-dasharray': '5 3' }),
        svg('circle', { cx: v.px(ex), cy: v.py(ey), r: 2.6, fill: d.key ? COL.chalk : COL.defense }));
    }
    // Under the players, over the grass and the offense's chalk.
    const players = into.querySelector('.pb-players');
    into.insertBefore(drops, players);
  }
  return into;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { play };
