// The save: Didactics' progress (lessons done, review cards, lessons left part
// way). The course keeps nothing of its own yet.

import { createStore } from 'didactics/store';
import { emptyProgress, migrateProgress, type Progress } from 'didactics/progress';

export type PlantsClothSave = Progress;

export const emptySave = (): PlantsClothSave => emptyProgress('metric', { fixedUnits: true });

export const migrate = (raw: unknown): PlantsClothSave => migrateProgress(raw, emptySave());

export const store = createStore<PlantsClothSave>({ key: 'plants-cloth.save', empty: emptySave, migrate });
