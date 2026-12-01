// Every lesson, written or to come. Written lessons are JSON in src/lessons/;
// the rest are listed here as "coming", so the home page shows the whole plan.
// The plan is the bridge's outline in the project files
// (bridges/plants-cloth/outline.md, 1 Dec 2026); the ids are the ones in
// catalog/map.json, so both courses' trees link straight to the lessons.

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type BridgeLesson = Lesson & TreeLesson;

const written = import.meta.glob<BridgeLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<BridgeLesson> = {}): BridgeLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: BridgeLesson[] = [
  coming('flax', 1, 'Fibres from a stem', 'The long fibre cells outside a flax stem\'s phloem, how retting frees them by rotting their glue, and why linen is strong and hardly stretches'),
  coming('cotton', 2, 'A seed\'s hairs', 'How a cotton fibre grows as one cell from the seed coat, pumped up by turgor, then walled with cellulose, and what sets its length and twist'),
  coming('cellulose', 3, 'One molecule, from linen to rayon', 'How plant cells spin cellulose chains into microfibrils, and why rayon remade from wood is weaker, especially wet'),
  coming('dye-plants', 4, 'Colours a plant makes', 'Madder roots and indigo leaves: why a plant makes these molecules, how it keeps them harmless, and how dyers set them free'),
];

/** A bridge has no branches. */
export const BRANCHES: TreeBranch[] = [];

/** How many lessons the trunk has: "Lesson 3 of 4". */
export const TRUNK = 4;

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));
const all = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);
const codes = lessonCodes(all, BRANCHES);

/** Every lesson in order. */
export const LESSONS: readonly BridgeLesson[] = all.map((l) => ({ ...l, code: l.branch ? codes.get(l.id) : undefined }));

/** The lessons that are written. */
export const WRITTEN: readonly BridgeLesson[] = LESSONS.filter((l) => !l.coming);

/** A lesson by id. */
export const lessonById = (id: string): BridgeLesson | undefined => LESSONS.find((l) => l.id === id);
