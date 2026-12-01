// Every lesson of the bridge, written or to come. A bridge is short and has no
// branches: its four lessons are the trunk. Written lessons are JSON in
// src/lessons/; the rest are listed here as "coming", so the home page shows
// the whole plan. The ids are the ones in catalog/map.json, so the trees of
// Philosophy and Astronomy link straight to them.

import type { Lesson } from 'didactics/lesson';
import type { TreeBranch, TreeLesson } from 'didactics/tree';

export type BridgeLesson = Lesson & TreeLesson;

const written = import.meta.glob<BridgeLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place and what it will answer. */
const coming = (id: string, n: number, title: string, teaches: string): BridgeLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [] });

const COMING: BridgeLesson[] = [
  coming('vulcan', 1, 'A planet found and a planet that wasn’t', 'Why a failed prediction never says which assumption failed, and sixty years of fixes for Mercury'),
  coming('eclipse', 2, 'A prediction that could have failed', 'Popper’s risky prediction, the 1919 plates, and why an explained Mercury counted too'),
  coming('saving', 3, 'Saving a theory', 'Ad hoc rescues, Lakatos’s progressive and degenerating programmes, and Pluto, found by luck'),
  coming('dark', 4, 'Unseen mass, again', 'Dark matter and modified gravity scored as rival programmes, and the tests that could settle it'),
];

export const BRANCHES: TreeBranch[] = [];

const done = new Set(Object.values(written).map((l) => l.id));
export const LESSONS: readonly BridgeLesson[] = [...Object.values(written), ...COMING.filter((l) => !done.has(l.id))].sort((a, b) => a.n - b.n);

/** The lessons that are written. */
export const WRITTEN: readonly BridgeLesson[] = LESSONS.filter((l) => !l.coming);
