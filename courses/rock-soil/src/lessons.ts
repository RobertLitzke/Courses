// Every lesson of the bridge, written or to come. Written lessons are JSON in
// src/lessons/; the rest are listed here as "coming". The ids are the ones in
// catalog/map.json, so Geology's and Dirt's trees link straight to them.

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type BridgeLesson = Lesson & TreeLesson;

const written = import.meta.glob<BridgeLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<BridgeLesson> = {}): BridgeLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: BridgeLesson[] = [
  coming('rot', 1, 'How rock rots', "Weathering by water, ice, roots and acid, and why granite crumbles to sand"),
  coming('clay', 2, 'Clay made from feldspar', "How feldspar turns into the clay minerals that hold a soil's water and nutrients"),
  coming('loess', 3, 'Soil that blew in', 'Wind-blown loess from the ice-age floods and glaciers, and the deep silt of the Palouse'),
  coming('till', 4, 'What the glaciers left', 'Glacial till and outwash in Puget Sound gardens: hardpan, gravel and why some beds drain too fast'),
];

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
