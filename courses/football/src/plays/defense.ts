// Defensive line-ups the plays share, each player standing still: a play
// copies one and gives the defenders it needs their paths.

import type { PlayerDef } from 'playboard/play';

const d = (id: string, label: string, x: number, y: number): PlayerDef => ({ id, side: 'defense', label, path: [[x, y, 0]] });

/** A 4-3 against a right-handed formation: four linemen, three linebackers, two corners and two safeties. */
export const fourThree = (): PlayerDef[] => [
  d('LE', 'E', -5, 1),
  d('LDT', 'T', -1.5, 1),
  d('RDT', 'T', 2.2, 1),
  d('RE', 'E', 6.6, 1),
  d('W', 'W', -4, 4.5),
  d('M', 'M', 0, 4.5),
  d('S', 'S', 6, 4.5),
  d('CL', 'C', -14, 7),
  d('CR', 'C', 12, 7),
  d('SS', '$', 5, 11),
  d('FS', 'F', -4, 12),
];

/** The line-up with some defenders' paths given: `moves` maps an id to the rest of its path after the snap. */
export function moving(base: PlayerDef[], moves: Record<string, PlayerDef['path']>): PlayerDef[] {
  return base.map((p) => (moves[p.id] ? { ...p, path: [...p.path, ...moves[p.id]] } : p));
}
