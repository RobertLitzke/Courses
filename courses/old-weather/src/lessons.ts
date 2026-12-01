// The bridge's lessons, written or to come. Written lessons are JSON in
// src/lessons/; the rest are listed here as "coming", so the home page shows
// the whole plan. The plan is the outline in the project files
// (bridges/old-weather/outline.md). The ids are the ones catalog/map.json
// gives this bridge, so both courses' trees link straight to them.

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type WeatherLesson = Lesson & TreeLesson;

const written = import.meta.glob<WeatherLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<WeatherLesson> = {}): WeatherLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: WeatherLesson[] = [
];

/** A bridge is a short trunk with no branches. */
export const BRANCHES: TreeBranch[] = [];

/** How many lessons the trunk has: "Lesson 3 of 4". */
export const TRUNK = 4;

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));
const all = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);
const codes = lessonCodes(all, BRANCHES);

/** Every lesson in order. */
export const LESSONS: readonly WeatherLesson[] = all.map((l) => ({ ...l, code: l.branch ? codes.get(l.id) : undefined }));

/** The lessons that are written. */
export const WRITTEN: readonly WeatherLesson[] = LESSONS.filter((l) => !l.coming);
