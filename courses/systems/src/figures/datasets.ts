// Lesson P3, A dataset everyone builds on: three sources matched into one
// place with a stable ID; a manifest and the pointer that publishes it, with
// lineage back to inputs and code; and twelve days of a map built
// incrementally, rebuilt in full, or both, with a bug to find and IDs that
// must not change under the consumers.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { board, panel, type Spot, type Way } from './board-art';
import { COL, figure, named, pick } from './kit';
import { card, code, deep, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// Twelve days of builds.

export type BuildMode = 'incremental' | 'rebuild' | 'both';
export const DAYS = 12;
export const REGIONS = 4;
/** The incremental job's bug starts on this day and loses this many updates a day in each region. */
export const BUG_DAY = 3;
export const LOST_PER_REGION_DAY = 5_000;
/** Records in one region, all of which get new IDs if a rebuild ignores the registry. */
export const RECORDS_PER_REGION = 100e6;
/** Compute a day, in units of one day's incremental run. */
export const COST = { incremental: 1, rebuild: 100, both: 1 + 100 / REGIONS };
/** Hours from a change in a source to a published version. */
export const FRESH_HOURS = { incremental: 4, rebuild: 30, both: 4 };

export interface BuildDay {
  day: number;
  /** Records that are wrong in the published version. */
  wrong: number;
  /** The same, region by region. */
  byRegion: number[];
  /** A full rebuild of one region ran today, and its diff against the incremental result was over tolerance. */
  rebuilt?: number;
  alarm?: boolean;
  /** IDs that changed for consumers today. */
  idsChanged: number;
}

/**
 * Twelve published versions. Incremental only: lost updates pile up for good.
 * Rebuild only: a whole rebuild a day, never wrong, a day late and a hundred
 * times the compute. Both: a rolling rebuild of one region a day, diffed against
 * the incremental result; the first diff over tolerance raises the alarm, the
 * bug is fixed the next day, and each region's rebuild clears its drift.
 */
export function buildDays(mode: BuildMode, bug: boolean, registry: boolean): BuildDay[] {
  const drift = Array<number>(REGIONS).fill(0);
  let fixedOn = Infinity;
  const out: BuildDay[] = [];
  for (let day = 1; day <= DAYS; day++) {
    const bugOn = bug && day >= BUG_DAY && day < fixedOn;
    let idsChanged = 0;
    let rebuilt: number | undefined;
    let alarm = false;
    if (mode === 'rebuild') {
      drift.fill(0);
      if (!registry) idsChanged = RECORDS_PER_REGION * REGIONS;
    } else {
      if (bugOn) for (let r = 0; r < REGIONS; r++) drift[r] += LOST_PER_REGION_DAY;
      if (mode === 'both') {
        rebuilt = (day - 1) % REGIONS;
        if (drift[rebuilt] > 1_000) {
          alarm = true;
          if (fixedOn === Infinity) fixedOn = day + 1;
        }
        drift[rebuilt] = 0;
        if (!registry) idsChanged = RECORDS_PER_REGION;
      }
    }
    out.push({ day, wrong: drift.reduce((a, b) => a + b, 0), byRegion: drift.slice(), rebuilt, alarm, idsChanged });
  }
  return out;
}

const count = (n: number) => (n >= 1e9 ? `${Number((n / 1e9).toFixed(1))} billion` : n >= 1e6 ? `${Math.round(n / 1e6)} million` : Math.round(n).toLocaleString('en-US'));

export const FIGS = {
  'datasets-conflate': () => {
    const s = LOOK.still(400, 372);
    const sources = [
      ['Open map', '"Café Mira"', '47.6205, −122.3493', 'opening hours'],
      ['Licensed directory', '"Mira Coffee Co."', '47.6207, −122.3490', 'phone, website'],
      ['Fleet sighting', 'sign reads "MIRA"', '47.6206, −122.3492', 'seen 14 Nov'],
    ] as const;
    const parts: SVGElement[] = [];
    sources.forEach(([name, ...lines], i) => {
      const x = 4 + i * 132;
      parts.push(svg('path', { d: `M${x + 64},86V104H200V116`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.6 }), card(x, 10, 128, 76, 'request'), LOOK.ink(x + 6, 28, name, { color: deep('request') }), ...lines.map((t, j) => LOOK.ink(x + 6, 45 + j * 15, t, { as: 'note' })));
    });
    parts.push(
      svg('path', { d: 'M200,122l-5,-9h10Z', fill: TONE.ink }),
      card(100, 124, 200, 40, 'model'), LOOK.ink(200, 141, 'Match', { anchor: 'middle', as: 'title', color: deep('model') }), LOOK.soft(200, 157, 'on name, distance and kind', { anchor: 'middle' }),
      svg('path', { d: 'M200,164V178', stroke: TONE.ink, 'stroke-width': 1.6 }), svg('path', { d: 'M200,186l-5,-9h10Z', fill: TONE.ink }),
      card(12, 188, 376, 132, 'data'), LOOK.ink(24, 208, 'One place', { as: 'title', color: deep('data') }), LOOK.ink(380, 208, 'ID 6f1c…a2, kept from last version', { anchor: 'end', color: deep('clock') }));
    ([['name', 'Café Mira', 'open map'], ['position', '47.6206, −122.3492', 'fleet sighting'], ['hours', 'opening hours', 'open map'], ['contact', 'phone, website', 'directory'], ['sources', '3, last seen 14 Nov', '']] as const).forEach(([k, v, from], i) => {
      const y = 228 + i * 18;
      parts.push(LOOK.soft(24, y, k), LOOK.ink(92, y, v), ...(from ? [LOOK.ink(380, y, `from ${from}`, { as: 'note', anchor: 'end', color: deep('request') })] : []));
    });
    parts.push(LOOK.soft(24, 314, 'Each attribute records where it came from.'), LOOK.soft(12, 342, 'Three sources, three spellings, three positions within 30 m:'), LOOK.soft(12, 358, 'one real café.'));
    s.svg.append(...parts);
    return { node: s.node };
  },

  'datasets-manifest': () => {
    const s = LOOK.still(400, 428);
    const g = svg('g');
    s.svg.append(g);
    const spots: Spot[] = [
      { id: 'cat', kind: 'server', x: 44, y: 34, made: 'leader', name: 'Catalogue', sub: 'current → 2026-11-17', words: 'right', windows: [1] },
      { id: 'v17', kind: 'store', x: 44, y: 124, h: 40, made: 'data', name: 'Version 2026-11-17', sub: 'manifest', words: 'right' },
      { id: 'v16', kind: 'store', x: 44, y: 212, h: 40, made: 'data', name: 'Version 2026-11-16', sub: 'manifest', words: 'right', faded: true },
      { id: 'inputs', kind: 'store', x: 318, y: 38, h: 32, made: 'request', name: 'Inputs', sub: 'source snapshots, pinned' },
      { id: 'code', kind: 'server', x: 318, y: 124, made: 'model', name: 'Build code', sub: 'commit 4e1a, image 92c0', windows: [0] },
      { id: 'files', kind: 'store', x: 318, y: 212, h: 32, made: 'data', name: 'Files', sub: 'named by content hash', stack: true },
    ];
    const ways: Way[] = [
      { from: 'cat', to: 'v17', text: 'pointer', at: [54, 84, 'start'], weight: 0.25, color: 'leader' },
      { from: 'v16', to: 'files', via: [[222, 228], [222, 222]], weight: 0.05, color: 'data', faded: true },
      { from: 'v17', to: 'inputs', via: [[236, 142], [236, 38]], text: 'lineage', at: [264, 28], weight: 0.06, color: 'request', dashed: true },
      { from: 'v17', to: 'code', via: [[236, 142], [236, 124]], weight: 0.06, color: 'model', dashed: true },
      { from: 'v17', to: 'files', via: [[236, 142], [236, 212]], text: 'lists', at: [230, 184, 'end'], weight: 0.12, color: 'data' },
    ];
    board(g, spots, ways,
      card(12, 268, 376, 114, 'data'), LOOK.ink(24, 286, 'Inside manifest 2026-11-17', { color: deep('data') }),
      ...[['roads', 'snapshot 881, 2,400 files'], ['places', 'snapshot 412, 310 files'], ['buildings', 'snapshot 97, 5,100 files'], ['inputs', 'open map 11-16, fleet 11-17'], ['built by', 'commit 4e1a'], ['checks', 'passed']].flatMap(([k, v], i) => [code(24, 303 + i * 14, k, { color: deep('data') }), code(112, 303 + i * 14, v)]),
      LOOK.soft(12, 402, 'Publishing and rolling back are both one change to the pointer.'), LOOK.soft(12, 418, 'A file shared by two versions is stored once.'));
    return { node: s.node };
  },

  'datasets-bench': figure(['caught'], (_ctx, t) => {
    const f = LOOK.frame(400, 262, 6);
    const g = svg('g');
    f.svg.append(g);
    let mode: BuildMode = 'incremental';
    let bug = true;
    let registry = true;
    const most = REGIONS * LOST_PER_REGION_DAY * (DAYS - BUG_DAY + 1);
    const [x0, x1, y0, y1] = [44, 390, 122, 224];
    const step = (x1 - x0) / DAYS;
    const X = (day: number) => x0 + (day - 0.5) * step;
    const Y = (v: number) => y1 - (v / 210_000) * (y1 - y0);
    const paint = () => {
      const days = buildDays(mode, bug, registry);
      const parts: SVGElement[] = [
        LOOK.ink(12, 18, 'The published map, day by day'), LOOK.soft(388, 18, 'four regions', { anchor: 'end' }),
        LOOK.ink(12, 112, 'Wrong records in it'), panel(x0, y0, x1 - x0, y1 - y0),
        ...[0, 100_000, 200_000].flatMap((v) => [line(x0, Y(v), x1, Y(v), TONE.ink, 0.8, { opacity: 0.18 }), LOOK.soft(x0 - 5, Y(v) + 4, v ? `${v / 1000}k` : '0', { anchor: 'end' })]),
      ];
      days.forEach((d) => {
        // The map that day: a region is redder the more of it is wrong, and ringed when it was rebuilt and compared.
        const k = 11;
        d.byRegion.forEach((wrong, r) => {
          const [x, y] = [X(d.day) - k - 0.6 + (r % 2) * (k + 1.2), 40 + Math.floor(r / 2) * (k + 1.2)];
          const again = mode === 'rebuild' || d.rebuilt === r;
          parts.push(svg('rect', { x, y, width: k, height: k, fill: '#9fcdb5' }), ...(wrong ? [svg('rect', { x, y, width: k, height: k, fill: COL.error, 'fill-opacity': 0.35 + 0.65 * (wrong / (most / REGIONS)) })] : []),
            ...(again ? [svg('rect', { x: x + 0.6, y: y + 0.6, width: k - 1.2, height: k - 1.2, fill: 'none', stroke: d.alarm ? COL.error : TONE.ink, 'stroke-width': 2 })] : []));
        });
        if (d.alarm) parts.push(svg('path', { d: `M${X(d.day)},27l5,9h-10Z`, fill: COL.error }));
        if (d.idsChanged) parts.push(LOOK.ink(X(d.day), 79, 'IDs', { anchor: 'middle', color: deep('clock') }));
        if (d.wrong) parts.push(svg('rect', { x: X(d.day) - 10, y: Y(d.wrong), width: 20, height: y1 - Y(d.wrong), fill: COL.error }));
        parts.push(LOOK.soft(X(d.day), y1 + 16, String(d.day), { anchor: 'middle' }));
      });
      parts.push(line(x0, y1, x1, y1, TONE.ink, 1.3), LOOK.soft(12, y1 + 16, 'day'));
      if (bug && mode !== 'rebuild') parts.push(...[[34, 70], [y0, y1]].map(([a, b]) => line(X(BUG_DAY - 0.5), a, X(BUG_DAY - 0.5), b, COL.error, 1.3, { 'stroke-dasharray': '5 4' })), LOOK.ink(X(BUG_DAY - 0.5) + 6, y0 + 14, 'a bug starts', { color: deep('error'), edge: '#eef3f7' }));
      parts.push(...(mode === 'incremental' ? [LOOK.soft(x0, 94, 'No region is ever compared with the sources.')] : [svg('rect', { x: x0 + 1, y: 85, width: 10, height: 10, fill: 'none', stroke: TONE.ink, 'stroke-width': 2 }), LOOK.soft(x0 + 17, 94, mode === 'both' ? 'rebuilt and compared; red: they differ' : 'rebuilt from the sources')]));
      if (days.some((d) => d.idsChanged)) parts.push(LOOK.ink(390, 94, 'IDs reissued', { anchor: 'end', color: deep('clock') }));
      redraw(g, ...parts);
      const last = days[days.length - 1];
      const alarmDay = days.find((d) => d.alarm)?.day;
      const ids = days.reduce((s, d) => s + d.idsChanged, 0);
      f.readout.textContent = [
        `Fresh within ${FRESH_HOURS[mode]} hours; compute ${COST[mode]}× an incremental day. Day 12: ${count(last.wrong)} wrong records.`,
        mode === 'incremental' ? (bug ? 'Nothing compares the incremental result with anything, so the lost updates stay lost.' : 'No bug this time; the job would not notice one if there were.') : mode === 'rebuild' ? 'Every version is rebuilt from the sources: always right, a day late, and a hundred times the compute.' : alarmDay ? `The rebuild of region ${days[alarmDay - 1].rebuilt! + 1} disagreed with the incremental result on day ${alarmDay}; the bug was fixed the next day.` : 'Each day one region is rebuilt and diffed against the incremental result; every diff is within tolerance.',
        ids ? `${count(ids)} IDs reissued: every consumer's stored references to those records break.` : 'IDs carried over from the registry: consumers\' references still work.',
      ].join(' ');
      if (mode === 'both' && bug && registry) t.done();
    };
    const m = named(pick(['Incremental only', 'Full rebuild daily', 'Incremental + rolling rebuild'], 0, (i) => { mode = (['incremental', 'rebuild', 'both'] as const)[i]; paint(); }), 'Build:');
    const b = named(pick(['No bug', 'A bug on day 3'], 1, (i) => { bug = i === 1; paint(); }), 'Incremental job:');
    const r = named(pick(['Fresh IDs', 'IDs from the registry'], 1, (i) => { registry = i === 1; paint(); }), 'Rebuild assigns:');
    f.controls.append(m.node, b.node, r.node);
    paint();
    return f.node;
  }),
};
