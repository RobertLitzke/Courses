// The specimen tray (models/specimens) with this course's colours, the
// reader's save, and the species each written lesson opens, so a lesson's
// tray can bring back species from the lessons before it.

import { isDiagram } from 'didactics/blocks';
import { trayFigure } from 'specimens/tray';
import type { TrayOptions } from 'specimens/tray';
import { WRITTEN } from '../lessons';
import { store } from '../store';
import { COL } from './kit';

/** The species a lesson's trays open, by lesson id. */
function traySpecies(): Map<string, { n: number; species: string[] }> {
  const out = new Map<string, { n: number; species: string[] }>();
  for (const l of WRITTEN) {
    const species = l.parts.flatMap((p) => p.blocks).filter(isDiagram).filter((b) => b.id === 'tray' && b.options)
      .flatMap((b) => (b.options as unknown as TrayOptions).species ?? []);
    if (species.length) out.set(l.id, { n: l.n, species });
  }
  return out;
}

/** Species from trunk lessons before `lesson` (a branch lesson counts as coming after the whole trunk). */
export function earlierSpecies(lesson: string): string[] {
  const all = traySpecies();
  const me = all.get(lesson)?.n ?? WRITTEN.find((l) => l.id === lesson)?.n ?? 0;
  return [...new Set([...all.values()].filter((x) => x.n < 100 && x.n < me).flatMap((x) => x.species))];
}

export const trayFig = trayFigure({
  colors: { ink: COL.ink, soft: COL.soft, paper: COL.paper, grid: 'rgba(38, 33, 29, 0.22)', good: COL.good, bad: COL.bad, you: COL.you },
  read: () => store.get().tray,
  write: (id, rec) => void store.update((s) => ({ ...s, tray: { ...s.tray, [id]: rec } })),
  earlier: earlierSpecies,
});
