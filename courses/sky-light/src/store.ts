// The save: Didactics' progress (lessons done, review cards, lessons left part
// way). The course keeps nothing of its own yet.

import { createStore } from 'didactics/store';
import { emptyProgress, migrateProgress, type Progress } from 'didactics/progress';

export type SkySave = Progress;

export const emptySave = (): SkySave => emptyProgress('metric', { fixedUnits: true });

export const migrate = (raw: unknown): SkySave => migrateProgress(raw, emptySave());

export const store = createStore<SkySave>({ key: 'sky-light.save', empty: emptySave, migrate });
