// The save: Didactics' progress (lessons done, review cards, lessons left part
// way). The course keeps nothing of its own yet.

import { createStore } from 'didactics/store';
import { emptyProgress, migrateProgress, type Progress } from 'didactics/progress';

export type FootballSave = Progress;

export const emptySave = (): FootballSave => emptyProgress('imperial', { fixedUnits: true });

export const migrate = (raw: unknown): FootballSave => migrateProgress(raw, emptySave());

export const store = createStore<FootballSave>({ key: 'football.save', empty: emptySave, migrate });
