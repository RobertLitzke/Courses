// Every lesson, written or to come. Written lessons are JSON in src/lessons/;
// the rest are listed here as "coming", so the home page shows the whole
// plan. The plan is the outline in the project files
// (bridges/sky-light/outline.md, 1 Dec 2026). The ids are the bridge's
// planned lessons in catalog/map.json, so Clouds' and Astronomy's trees
// link straight to them.

import type { Lesson } from 'didactics/lesson';
import type { TreeLesson } from 'didactics/tree';

export type SkyLesson = Lesson & TreeLesson;

const written = import.meta.glob<SkyLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the course and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<SkyLesson> = {}): SkyLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const COMING: SkyLesson[] = [
  coming('blue', 1, 'Why is the sky blue?', 'Scattering by air molecules, why blue scatters most, why the sky is not violet, and why clouds and haze are white'),
  coming('sunset', 2, 'Red sunsets and the green flash', 'The long path through the air at sunset, refraction near the horizon, the green flash, and why an eclipsed Moon turns red'),
  coming('halos', 3, 'Halos, sundogs and arcs', 'How the shape and tilt of ice crystals decide which halos appear, and the Sun heights at which each can and cannot'),
  coming('rainbow', 4, 'Why is a rainbow always opposite the Sun?', 'Light turned back inside raindrops, the 42° circle, the second bow and the dark band, and why there are no rainbows at noon in summer'),
  coming('twinkle', 5, 'Why stars twinkle and planets don’t', 'Turbulent air bending starlight, why a planet’s disc steadies it, colour twinkling near the horizon, and what it costs telescopes'),
];

/** How many lessons the course has: "Lesson 3 of 5". */
export const TRUNK = 5;

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));

/** Every lesson in order. */
export const LESSONS: readonly SkyLesson[] = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);

/** The lessons that are written. */
export const WRITTEN: readonly SkyLesson[] = LESSONS.filter((l) => !l.coming);

/** A lesson by id. */
export const lessonById = (id: string): SkyLesson | undefined => LESSONS.find((l) => l.id === id);
