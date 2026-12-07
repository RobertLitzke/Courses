// The save: Didactics' progress (lessons done, review cards, lessons left part
// way). The course keeps nothing of its own yet.

import { createStore } from 'didactics/store';
import { emptyProgress, migrateProgress, type Progress } from 'didactics/progress';

export type CookingSave = Progress;

export const emptySave = (): CookingSave => emptyProgress('metric', { fixedUnits: true });

export const migrate = (raw: unknown): CookingSave => migrateProgress(raw, emptySave());

export const store = createStore<CookingSave>({ key: 'cooking.save', empty: emptySave, migrate });
