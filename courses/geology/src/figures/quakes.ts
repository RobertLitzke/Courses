// Lesson 11, Where the Earth shakes: the plate boundaries on a world map; and a
// subduction zone in section, where the slab's dip sets how far behind the
// trench its earthquakes reach down and its volcanoes rise.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { mapOptionsProblems, maps } from 'didactics/maps';
import type { FigureFactory, Options } from 'didactics/figure';
import { asset } from '../asset';
import plates from '../data/plates.json';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, span, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, slider } from './kit';
import { arcAt, H, KM_X, MELT_Y, paintSlab, SEA_Y, TRENCH_Y, W } from './slab-art';

// ---- The plate boundaries -----------------------------------------------------------

const KINDS: Record<string, { color: string; width: number; dashed?: boolean }> = {
  ridge: { color: '#c96f1c', width: 2.2 },
  rift: { color: '#c96f1c', width: 2.2, dashed: true },
  transform: { color: '#4f4a4c', width: 1.8 },
  trench: { color: COL.heat, width: 2.8 },
  collision: { color: COL.rose, width: 2.6 },
};

const PLATE_LINES = Object.entries(plates as Record<string, number[][][]>).flatMap(([kind, lines]) =>
  lines.map((points) => ({ points: points as [number, number][], ...KINDS[kind] })));

const mapFigure = maps({ palette: COL, asset }).map;

/** The world map with every plate boundary drawn, coloured by kind; the block gives the rest of the map's options. */
export const platesMap: FigureFactory = Object.assign(
  (ctx: Parameters<FigureFactory>[0], goal?: string, options?: Options) => mapFigure(ctx, goal, { ...options, lines: [...PLATE_LINES, ...((options?.lines as []) ?? [])] }),
  { options: mapOptionsProblems, each: true as const },
);

// ---- A subduction zone in section -----------------------------------------------------

// What it is for: working out that the volcanoes stand over the place where the
// slab is 100 km down, so a steeper slab brings them nearer the trench. A
// playground: the first position stays as a dashed outline to compare with.
export const slabFigure = figure(['close'], (ctx, t) => {
  const FIRST = 30;
  let dip = FIRST;
  let run = 0;
  const art: Stage = stage(W, H, (c) => paintSlab(c, art, dip, run, arcAt(FIRST)), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'A cross-section of a subduction zone. On the left the sea lies over an ocean plate: thin dark ocean crust over stiff mantle rock, about 90 km thick in all. At the trench the plate bends down and sinks as a slab through the hot mantle, carrying earthquakes with it. On the right the continent rises out of the sea; its crust is about 35 km thick, with stiff mantle under it, and hot solid mantle fills the wedge between it and the slab. Where the slab is 100 km down, melt rises to the volcanoes.');
  const paint = () => {
    const arc = arcAt(dip);
    const ax = KM_X(arc);
    const y = 82;
    redraw(g,
      words(14, 34, `${Math.round(arc)} km`, { as: 'figure' }),
      words(15, 53, 'from the trench to the volcanoes'),
      span(KM_X(0), y, ax, y, '#fff0cc'),
      leader(KM_X(0), y + 5, KM_X(0), TRENCH_Y - 1),
      words(KM_X(0) + 5, y + 17, 'trench', { as: 'note' }),
      words(12, SEA_Y - 5, 'sea', { as: 'note' }),
      words(Math.min(392, Math.max(ax, 150)), y - 8, 'volcanoes', { anchor: ax > 340 ? 'end' : 'middle' }),
      Math.abs(ax - KM_X(arcAt(FIRST))) > 62 ? words(KM_X(arcAt(FIRST)) + 13, SEA_Y - 14, `at ${FIRST}°`, { as: 'note' }) : null,
      words(ax > 300 ? ax - 28 : 392, SEA_Y + 17, 'continent', { anchor: 'end' }),
      words(ax > 300 ? ax - 28 : 392, SEA_Y + 42, 'stiff mantle', { anchor: 'end', as: 'note' }),
      words(8, SEA_Y + 44, 'ocean plate'),
      words(392, MELT_Y + 18, '100 km below the trench', { anchor: 'end', color: '#ffe2a8' }),
      words(dip < 40 ? 8 : 392, H - 34, 'hot solid mantle', { anchor: dip < 40 ? 'start' : 'end' }),
      words(dip < 40 ? 8 : 392, H - 12, `the slab sinks at ${dip}°`, { anchor: dip < 40 ? 'start' : 'end', color: '#d5e2ff' }),
    );
    art.paint();
    const near = arc <= 160;
    f.readout.textContent = `At ${dip}°, the slab is 100 km down ${Math.round(arc)} km behind the trench. Water driven out of it there melts the rock above, so the volcanoes stand over that spot. Earthquakes (red dots) follow the slab down; in places they go as deep as 670 km.`;
    if (near && t.goal === 'close') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 4);
  const ds = slider('Slab dip', 14, 70, 1, dip, (v) => `${v}°`, (v) => { dip = v; motion.wake(); paint(); }, 'pressure');
  f.controls.append(ds.node);
  paint();
  return f.node;
});
