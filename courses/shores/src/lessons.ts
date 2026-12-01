// The bridge's lessons. Written lessons are JSON in src/lessons/; any still to
// come are listed here, so the home page shows the whole plan. Their ids are
// the ones catalog/map.json gives the bridge, so Geology's and Ecology's
// trees link straight to them.

import type { Lesson } from 'didactics/lesson';
import type { TreeBranch, TreeLesson } from 'didactics/tree';

export type ShoreLesson = Lesson & TreeLesson;

const written = import.meta.glob<ShoreLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string): ShoreLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [] });

const COMING: ShoreLesson[] = [];

/** A bridge is a short trunk with no branches. */
export const BRANCHES: readonly TreeBranch[] = [];

/** Every lesson in order. */
export const LESSONS: readonly ShoreLesson[] = [...Object.values(written), ...COMING].sort((a, b) => a.n - b.n);

/** The lessons that are written. */
export const WRITTEN: readonly ShoreLesson[] = LESSONS.filter((l) => !l.coming);
