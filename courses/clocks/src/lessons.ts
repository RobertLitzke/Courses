// Every lesson, written or to come. Clocks is a bridge between Botany and
// Geology (catalog/map.json, bridge "clocks"), four lessons with no branches;
// their ids are the ones the two courses' trees link to.

import type { Lesson } from 'didactics/lesson';
import type { TreeBranch, TreeLesson } from 'didactics/tree';

export type ClockLesson = Lesson & TreeLesson;

const written = import.meta.glob<ClockLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the course and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<ClockLesson> = {}): ClockLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: ClockLesson[] = [
  coming('fault-trees', 1, 'The trees on the San Andreas', 'How a tree that survives an earthquake records it, and how trees on the fault at Wrightwood dated an earthquake to the winter of 1812'),
  coming('ghost-cedars', 2, 'The cedars that died in one winter', 'Reading the year and season of a tree’s death from its last ring, and how drowned cedars date the 1700 Cascadia earthquake'),
  coming('overridden', 3, 'Trees the ice ran over', 'Dating glacier advances from the trees the ice killed, and retreats from the oldest trees on the moraines it left'),
  coming('wrong-clock', 4, 'When a living clock is wrong', 'Missing rings, lost outer wood, the wait before seedlings and lichens above the trees, and how a date is checked against other clocks'),
].filter((c) => !Object.values(written).some((w) => w.id === c.id));

/** No branches: a bridge is short. */
export const BRANCHES: TreeBranch[] = [];

/** Every lesson in order. */
export const LESSONS: readonly ClockLesson[] = [...Object.values(written), ...COMING].sort((a, b) => a.n - b.n);

/** The lessons that are written. */
export const WRITTEN: readonly ClockLesson[] = LESSONS.filter((l) => !l.coming);
