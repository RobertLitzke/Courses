// The bridge's lessons, in order, from the JSON in src/lessons/. The plan is the outline in the project files (bridges/big-zoom/outline.md).
// The ids are the ones in catalog/map.json, so both courses' trees link
// straight to them.

import type { Lesson } from 'didactics/lesson';
import type { TreeBranch, TreeLesson } from 'didactics/tree';

export type ZoomLesson = Lesson & TreeLesson;

const written = import.meta.glob<ZoomLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A bridge has no branches. */
export const BRANCHES: TreeBranch[] = [];

/** Every lesson in order. */
export const LESSONS: readonly ZoomLesson[] = Object.values(written).sort((a, b) => a.n - b.n);

/** The lessons that are written. */
export const WRITTEN: readonly ZoomLesson[] = LESSONS.filter((l) => !l.coming);
