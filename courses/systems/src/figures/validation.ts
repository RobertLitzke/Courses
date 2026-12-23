// Lesson P4, The numbers that quietly went wrong: a month of nightly builds
// with five things going wrong (four faults and one legitimate change), the
// checks the reader switches on, and how sensitive the statistical checks are;
// and a still of write, audit, publish.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { board, key, panel, type Spot, type Way } from './board-art';
import { COL, figure, named, pick, slider, toggles, type ColorKey } from './kit';
import { deep, LOOK, TONE } from './look';

export const NIGHTS = 30;
export const REGIONS = 4;

export type CheckName = 'totals' | 'schema' | 'history' | 'reference';
export const CHECKS: readonly CheckName[] = ['totals', 'schema', 'history', 'reference'];
export const CHECK_LABEL: Record<CheckName, string> = { totals: 'Control totals', schema: 'Schema and ranges', history: 'Volume against last week', reference: 'Distribution against a fixed reference' };

export interface Fault {
  name: string;
  night: number;
  /** Not a fault: a legitimate change that a check may mistake for one. */
  legitimate?: boolean;
  /** Which checks see it. A slow drift is seen by the fixed reference only once it has grown past the threshold. */
  seenBy: readonly CheckName[];
}

/** Drift a night, in standard deviations of the night-to-night noise. */
export const DRIFT_PER_NIGHT = 0.15;
export const DRIFT_START = 8;

export const FAULTS: readonly Fault[] = [
  { name: 'A lab file cut off at a row limit', night: 5, seenBy: ['totals', 'history'] },
  { name: 'Speeds sent in km/h, read as mph', night: 12, seenBy: ['schema', 'reference'] },
  { name: 'One region missing', night: 18, seenBy: ['history', 'reference'] },
  { name: 'A source adds a new country', night: 24, legitimate: true, seenBy: ['history', 'reference'] },
];

/** The chance a normal night crosses a threshold of z standard deviations, either way. */
export function tail(z: number): number {
  // Abramowitz and Stegun 26.2.17, accurate to about 1e-7.
  const t = 1 / (1 + 0.2316419 * z);
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return 2 * p;
}

/** False alarms a month from the statistical checks switched on, at threshold z, over four regions. */
export function falseAlarms(on: readonly CheckName[], z: number): number {
  const stat = on.filter((c) => c === 'history' || c === 'reference').length;
  return NIGHTS * REGIONS * stat * tail(z);
}

/** The night the fixed reference first sees the slow drift, or null if not within the month. */
export function driftSeen(z: number): number | null {
  const n = DRIFT_START + Math.ceil(z / DRIFT_PER_NIGHT);
  return n <= NIGHTS ? n : null;
}

export interface MonthResult {
  /** Faults that reached consumers, and those blocked (with the night). */
  reached: string[];
  blocked: string[];
  /** The legitimate change raised an alarm. */
  legitAlarm: boolean;
  falseAlarms: number;
  /** Nights the pointer did not move. */
  heldNights: number;
}

export function month(on: readonly CheckName[], z: number, declared: boolean): MonthResult {
  const reached: string[] = [];
  const blocked: string[] = [];
  let legitAlarm = false;
  let held = 0;
  for (const f of FAULTS) {
    const seen = f.seenBy.some((c) => on.includes(c));
    if (f.legitimate) {
      if (seen && !declared) { legitAlarm = true; held++; }
      continue;
    }
    if (seen) { blocked.push(f.name); held++; } else reached.push(f.name);
  }
  const drift = 'A region slowly losing roads';
  if (on.includes('reference') && driftSeen(z) !== null) { blocked.push(drift); held++; } else reached.push(drift);
  const fa = falseAlarms(on, z);
  return { reached, blocked, legitAlarm, falseAlarms: fa, heldNights: held + Math.round(fa) };
}

export const FIGS = {
  'validation-wap': () => {
    const s = LOOK.still(400, 300);
    const g = svg('g');
    s.svg.append(g);
    const spots: Spot[] = [
      { id: 'build', kind: 'server', x: 62, y: 72, made: 'write', name: 'Write', sub: 'a staged snapshot', words: 'above', windows: [1] },
      { id: 'audit', kind: 'server', x: 200, y: 72, name: 'Audit', sub: 'run every check on it', words: 'above', windows: [1, 1, 1] },
      { id: 'pub', kind: 'server', x: 336, y: 72, made: 'answer', name: 'Publish', sub: 'move the pointer', words: 'above', windows: [1] },
      { id: 'hold', kind: 'server', x: 200, y: 180, made: 'error', name: 'Hold', sub: ['pointer stays;', 'alert the owner'], windows: [0] },
      { id: 'cons', kind: 'client', x: 336, y: 180, name: 'Consumers', sub: ['read the', 'current version'] },
    ];
    const ways: Way[] = [
      { from: 'build', to: 'audit', weight: 0.25, color: 'write' },
      { from: 'audit', to: 'pub', text: 'all pass', at: [270, 62], weight: 0.25, color: 'answer' },
      { from: 'audit', to: 'hold', text: 'any fails', at: [190, 128, 'end'], weight: 0.25, color: 'error' },
      { from: 'pub', to: 'cons', text: 'the new one', at: [326, 128, 'end'], weight: 0.25, color: 'answer' },
      { from: 'hold', to: 'cons', text: 'last good', at: [268, 170], weight: 0.12, color: 'soft', dashed: true },
    ];
    board(g, spots, ways, LOOK.soft(12, 262, 'Consumers never see a version that has not passed.'), LOOK.soft(12, 278, 'A failed audit leaves them on the last good one, which is'), LOOK.soft(12, 294, 'stale but right.'));
    return { node: s.node };
  },

  'validation-bench': figure(['guarded'], (_ctx, t) => {
    const f = LOOK.frame(400, 262, 4);
    const g = svg('g');
    f.svg.append(g);
    let on: CheckName[] = [];
    let z = 2;
    let declared = false;
    const [x0, cw] = [14, 372 / NIGHTS];
    const X = (night: number) => x0 + (night - 1) * cw;
    const paint = () => {
      const r = month(on, z, declared);
      const parts: SVGElement[] = [LOOK.ink(12, 18, 'Thirty nightly builds'), LOOK.soft(388, 18, 'night 1 to night 30', { anchor: 'end' })];
      // A night held by a false alarm from ordinary noise is amber.
      const held = new Set(Array.from({ length: Math.min(Math.round(r.falseAlarms), NIGHTS) }, (_, k) => 1 + ((k * 7 + 3) % NIGHTS)));
      for (let n = 1; n <= NIGHTS; n++) parts.push(svg('rect', { x: X(n) + 0.7, y: 26, width: cw - 1.6, height: 15, fill: held.has(n) ? COL.busy : '#9fcdb5' }));
      const rows: { name: string; night: number; ok: boolean; legit?: boolean; span?: number }[] = FAULTS.map((fa) => ({
        name: fa.name,
        night: fa.night,
        legit: fa.legitimate,
        ok: fa.legitimate ? !(fa.seenBy.some((c) => on.includes(c)) && !declared) : fa.seenBy.some((c) => on.includes(c)),
      }));
      const seen = driftSeen(z);
      rows.splice(1, 0, { name: 'A region slowly losing roads', night: DRIFT_START, ok: on.includes('reference') && seen !== null, span: NIGHTS - DRIFT_START + 1 });
      rows.forEach((row, i) => {
        const y = 62 + i * 36;
        const hue: ColorKey = row.ok ? 'good' : row.legit ? 'busy' : 'error';
        const caught = row.span && row.ok && seen ? seen : 0;
        const say = row.legit ? (row.ok ? (declared ? 'declared: published' : 'not seen: published') : 'false alarm: held') : row.ok ? (caught ? `blocked on night ${caught}` : 'blocked') : 'reached consumers';
        const mid = y + 13;
        parts.push(LOOK.ink(12, y, row.name), LOOK.ink(388, y, say, { anchor: 'end', color: deep(hue) }), panel(x0, y + 6, 372, 14), line(x0, mid, x0 + 372, mid, TONE.ink, 0.8, { opacity: 0.3 }));
        // A slow drift grows from its first night; what follows a block never gets out.
        if (row.span) parts.push(svg('path', { d: `M${X(row.night)},${y + 20}L${X(caught || NIGHTS + 1)},${caught ? y + 20 - (14 * (caught - row.night)) / row.span : y + 6}V${y + 20}Z`, fill: COL.error, 'fill-opacity': 0.45 }));
        const at = X(caught || row.night) + cw / 2;
        parts.push(row.ok && !row.legit
          ? svg('path', { d: `M${at},${y + 4}V${y + 22}`, stroke: COL.good, 'stroke-width': 5 })
          : svg('circle', { cx: at, cy: mid, r: 6, fill: COL[hue], stroke: '#ffffff', 'stroke-width': 1.4 }));
        if (!row.ok && !row.legit) parts.push(svg('path', { d: `M${at - 2.6},${mid - 2.6}l5.2,5.2m0,-5.2l-5.2,5.2`, stroke: '#ffffff', 'stroke-width': 1.5 }));
      });
      parts.push(...key(12, 254, 'published', '#9fcdb5'), ...key(100, 254, 'held by a false alarm, from ordinary noise', COL.busy));
      redraw(g, ...parts);
      f.readout.textContent = [
        `${r.reached.length} of 4 faults reached consumers; ${r.blocked.length} blocked.`,
        `About ${r.falseAlarms < 1 && r.falseAlarms > 0 ? r.falseAlarms.toFixed(1) : Math.round(r.falseAlarms)} false alarms a month from ordinary noise${r.legitAlarm ? ', plus one for the new country' : ''}.`,
        ...(r.reached.length ? [] : ['Every fault was stopped before publish.']),
      ].join(' ');
      if (r.reached.length === 0 && !r.legitAlarm && r.falseAlarms <= 1) t.done();
    };
    const checks = toggles(CHECKS.map((c) => CHECK_LABEL[c]), CHECKS.map(() => false), (state) => { on = CHECKS.filter((_, i) => state[i]); paint(); });
    const sens = slider('Statistical checks alarm beyond', { min: 1.5, max: 5, step: 0.1, value: z, show: (v) => `${v.toFixed(1)} standard deviations`, onInput: (v) => { z = v; paint(); }, color: 'busy' });
    const decl = named(pick(['Not declared', 'Declared in advance'], 0, (i) => { declared = i === 1; paint(); }), 'New country:');
    f.controls.append(named(checks, 'Checks:').node, sens.node, decl.node);
    paint();
    return f.node;
  }),
};
