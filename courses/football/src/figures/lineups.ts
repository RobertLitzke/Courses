// Players standing still, for the figures that show a line-up rather than
// run a play: a formation, a front, a coverage before the snap. Each is a
// PlayerDef with a one-key path, so the board draws it as it draws a play.

import type { Key, Play, PlayerDef, Side } from 'playboard/play';

export const at0 = (side: Side) => (id: string, label: string, x: number, y: number, more: Key[] = []): PlayerDef => ({ id, side, label, path: [[x, y, 0], ...more] });
export const off = at0('offense');
export const def = at0('defense');

/** The five interior linemen, a yard off the ball. */
export const LINE = (): PlayerDef[] => [off('LT', 'LT', -3.6, -1), off('LG', 'LG', -1.8, -1), off('C', 'C', 0, -1), off('RG', 'RG', 1.8, -1), off('RT', 'RT', 3.6, -1)];

/** A play that only stands: for drawing a line-up at the snap. */
export const lineup = (id: string, players: PlayerDef[], view?: Play['view']): Play => ({ id, title: id, players, ball: [], duration: Math.max(1, ...players.map((p) => p.path[p.path.length - 1][2])), beats: [], ...(view ? { view } : {}) });
