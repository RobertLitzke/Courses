// Every lesson of the bridge, written or to come. Written lessons are JSON in
// src/lessons/; the rest are listed here as "coming", so the home page shows
// the whole plan. The ids are the ones catalog/map.json gives the bridge, so
// the Dirt and Fungi trees link straight to them.

import type { Lesson } from 'didactics/lesson';
import type { TreeLesson } from 'didactics/tree';

export type FloorLesson = Lesson & TreeLesson;

const written = import.meta.glob<FloorLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<FloorLesson> = {}): FloorLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: FloorLesson[] = [];

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));

/** Every lesson in order. */
export const LESSONS: readonly FloorLesson[] = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);

/** The lessons that are written. */
export const WRITTEN: readonly FloorLesson[] = LESSONS.filter((l) => !l.coming);
