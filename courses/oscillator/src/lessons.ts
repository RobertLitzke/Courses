// Every lesson of the bridge, written or to come. Written lessons are JSON in
// src/lessons/; the ids are the ones catalog/map.json gives the bridge, so the
// trees of Circuitry and Synthesizers link straight to them.

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type BridgeLesson = Lesson & TreeLesson;

const written = import.meta.glob<BridgeLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<BridgeLesson> = {}): BridgeLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: BridgeLesson[] = [];

/** A bridge is a short trunk with no branches. */
export const BRANCHES: TreeBranch[] = [];

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));
const all = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);
const codes = lessonCodes(all, BRANCHES);

/** Every lesson in order. */
export const LESSONS: readonly BridgeLesson[] = all.map((l) => ({ ...l, code: l.branch ? codes.get(l.id) : undefined }));

/** The lessons that are written. */
export const WRITTEN: readonly BridgeLesson[] = LESSONS.filter((l) => !l.coming);
