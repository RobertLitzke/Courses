// The save: Didactics' progress (lessons done, review cards, lessons left part
// way) plus the specimen tray's record of each specimen the reader has tried
// to name, keyed by the specimen's own id (models/specimens), never by
// position, so the tray can grow without losing anything. Missed specimens
// come back in later lessons' trays.

import { createStore } from 'didactics/store';
import { emptyProgress, migrateProgress, type Progress } from 'didactics/progress';
import { cleanTray, type TrayRecord } from 'specimens/progress';

export interface RocksSave extends Progress {
  tray: Record<string, TrayRecord>;
}

export const emptySave = (): RocksSave => ({ ...emptyProgress('metric', { fixedUnits: true }), tray: {} });

/** Repair a stored save: Didactics' fields, then the tray, keeping every record that still makes sense. */
export const migrate = (raw: unknown): RocksSave => ({
  ...migrateProgress(raw, emptySave()),
  tray: cleanTray(raw && typeof raw === 'object' ? (raw as { tray?: unknown }).tray : undefined),
});

export const store = createStore<RocksSave>({ key: 'rocks.save', empty: emptySave, migrate });
