// What the tray remembers of each specimen a reader has named, and how it
// picks the next ones: the lesson's own species first, then a few earlier
// ones, missed specimens before the rest, so the stones that fooled the
// reader come back a few lessons later.

import { hasSpecimen, SPECIMENS, type Specimen } from './specimens';
import type { Rng } from 'didactics/rng';
import { shuffle } from 'didactics/rng';

export interface TrayRecord {
  /** Times named right. */
  right: number;
  /** Times named wrong. */
  wrong: number;
  /** When last named, in ms since 1970. */
  at: number;
}

const count = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0);

/** Repair a stored tray: keep records of specimens that still exist, with sane numbers. */
export function cleanTray(raw: unknown): Record<string, TrayRecord> {
  const out: Record<string, TrayRecord> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!hasSpecimen(id) || !v || typeof v !== 'object') continue;
    const r = v as Record<string, unknown>;
    out[id] = { right: count(r.right), wrong: count(r.wrong), at: typeof r.at === 'number' && Number.isFinite(r.at) ? r.at : 0 };
  }
  return out;
}

/** A record after one more naming. */
export const named = (old: TrayRecord | undefined, right: boolean, at: number): TrayRecord =>
  ({ right: (old?.right ?? 0) + (right ? 1 : 0), wrong: (old?.wrong ?? 0) + (right ? 0 : 1), at });

/** Still to learn: missed more often than named right. */
export const shaky = (r: TrayRecord | undefined): boolean => !!r && r.wrong > 0 && r.wrong >= r.right;

/**
 * The specimens for a tray: `count` of them, drawn from the specimens of the
 * lesson's species (`own`), with up to `review` from earlier species
 * (`earlier`), the ones the reader has missed first.
 */
export function pickSpecimens(o: { own: readonly string[]; earlier: readonly string[]; count: number; review: number; tray: Record<string, TrayRecord>; rng: Rng }): Specimen[] {
  const of = (ids: readonly string[]) => SPECIMENS.filter((x) => ids.includes(x.species));
  const mine = shuffle(of(o.own), o.rng);
  const back = of(o.earlier);
  const missed = shuffle(back.filter((x) => shaky(o.tray[x.id])), o.rng);
  const rest = shuffle(back.filter((x) => !shaky(o.tray[x.id])), o.rng);
  const review = [...missed, ...rest].slice(0, o.review);
  const own = mine.slice(0, Math.max(0, o.count - review.length));
  // Not every own species first: mix the review ones in.
  return shuffle([...own, ...review], o.rng);
}
