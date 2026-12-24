// Lesson D5, More data than the network can carry: the estimate for a fleet
// that records more than any link can move, a workbench of what to keep and
// how to move and store it, resumable uploads in content-addressed chunks,
// and finding scenes in a catalogue instead of scanning the logs.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { count } from 'sysdiagram/numbers';
import { board, panel, type Spot, type Way } from './board-art';
import { estimateFigure } from './estimate-art';
import { COL, figure, named, pick, slider, toggles } from './kit';
import { deep, LIT, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// The estimate.

const TB = 1e12;
const PB = 1e15;

/** Bytes a link of `gbps` gigabits a second moves in a day. */
export const perDay = (gbps: number) => (gbps * 1e9 * 86_400) / 8;

export interface FleetSize {
  /** Bytes recorded a day. */
  daily: number;
  /** Bytes one depot link moves a day. */
  linkDaily: number;
  /** Days for one link to move one day's recording. */
  linkDays: number;
  /** Share of a vehicle's day that cellular at 50 Mb/s for its working hours could carry. */
  cellShare: number;
  /** 20 TB drives filled a day. */
  drives: number;
}

export function fleetSize(vehicles: number, tbPerHour: number, hours: number, linkGbps: number): FleetSize {
  const daily = vehicles * tbPerHour * TB * hours;
  const linkDaily = perDay(linkGbps);
  const cell = (50e6 / 8) * hours * 3600;
  return { daily, linkDaily, linkDays: daily / linkDaily, cellShare: cell / (tbPerHour * TB * hours), drives: Math.ceil(daily / (20 * TB)) };
}

export const sayBytes = (b: number) => (b >= PB ? `${count(b / PB)} PB` : b >= TB ? `${count(b / TB)} TB` : `${count(b / 1e9)} GB`);

// ---------------------------------------------------------------------------
// The workbench.

export type Path = 'cell' | 'depot' | 'drives';
export interface PlanChoices {
  /** Share of the raw recording kept on board after triage. */
  keep: number;
  path: Path;
  /** Move data older than 30 days to erasure-coded cold storage. */
  tiered: boolean;
}

export const FLEET = 1000;
export const DAILY_RAW = FLEET * 8 * TB;
/** Round prices of our own, a month: a terabyte kept hot in three copies, and kept cold, erasure coded. */
export const HOT_TB_MONTH = 60;
export const COLD_TB_MONTH = 4;
export const CELL_PER_GB = 1;

export interface Plan {
  kept: number;
  capacity: number;
  /** Bytes a day that can't be moved and pile up on the vehicles. */
  backlog: number;
  /** Hours from something happening on a vehicle to the data in the datacentre. */
  delayHours: number;
  /** After a year: bytes stored, and the monthly bill for storage and moving data. */
  yearBytes: number;
  storeMonth: number;
  moveMonth: number;
}

export function plan(o: PlanChoices): Plan {
  const kept = DAILY_RAW * o.keep;
  // 1,000 vehicles at 50 Mb/s for 8 h; ten depots with a 10 Gb/s link each; or a van of drives from each depot each day.
  const capacity = o.path === 'cell' ? FLEET * (50e6 / 8) * 8 * 3600 : o.path === 'depot' ? 10 * perDay(10) : 10 * 200 * 20 * TB;
  const moved = Math.min(kept, capacity);
  const yearBytes = moved * 365;
  const hotBytes = o.tiered ? moved * 30 : yearBytes;
  const coldBytes = yearBytes - hotBytes;
  return {
    kept,
    capacity,
    backlog: Math.max(0, kept - capacity),
    delayHours: o.path === 'cell' ? 0.1 : o.path === 'depot' ? 12 : 60,
    yearBytes,
    storeMonth: (hotBytes / TB) * HOT_TB_MONTH + (coldBytes / TB) * COLD_TB_MONTH,
    moveMonth: o.path === 'cell' ? (moved / 1e9) * CELL_PER_GB * 30 : o.path === 'depot' ? 10 * 5_000 : 10 * 30 * 2_000,
  };
}

// ---------------------------------------------------------------------------
// Uploads that survive a dropped link.

export interface UploadCost {
  /** Gigabytes sent in all, and how many of them were sent twice. */
  sent: number;
  wasted: number;
  /** Gigabytes not sent because the store already had chunks with the same hash. */
  skipped: number;
}

/**
 * Upload a log of `size` GB over a link that drops once, `dropAt` of the way
 * through. Sent whole, the upload starts again from the beginning; sent as
 * chunks named by their hash, it asks which chunks the store lacks and sends
 * only those. `shared` is the share of chunks the store already holds
 * (calibration files, map data, a copy sent from another vehicle).
 */
export function uploadCost(chunked: boolean, size: number, dropAt: number, shared: number, chunkMB = 4): UploadCost {
  if (!chunked) return { sent: size * dropAt + size, wasted: size * dropAt, skipped: 0 };
  const need = size * (1 - shared);
  const lostChunk = chunkMB / 1000;
  return { sent: need + lostChunk, wasted: lostChunk, skipped: size * shared };
}

// ---------------------------------------------------------------------------
// The catalogue.

export const TAGS = ['night', 'rain', 'cyclist', 'junction', 'roadworks'] as const;
export type Tag = (typeof TAGS)[number];
/** Share of one-minute segments that carry each tag (round figures for the figure). */
export const TAG_SHARE: Record<Tag, number> = { night: 0.3, rain: 0.1, cyclist: 0.05, junction: 0.2, roadworks: 0.03 };

/** Share of segments matching every tag in `on`, taking the tags as independent. */
export const matchShare = (on: readonly Tag[]) => on.reduce((s, t) => s * TAG_SHARE[t], 1);

/** A sample of segments with tags drawn at those shares, the same every time. */
export function sampleSegments(n = 400, seed = 5): Tag[][] {
  const rng = makeRng(seed);
  return Array.from({ length: n }, () => TAGS.filter((t) => rng() < TAG_SHARE[t]));
}

/** A year of kept data, and how fast a large cluster can read it. */
export const YEAR_KEPT = 146 * PB;
export const SCAN_BYTES_PER_S = 1 * TB;

const money = (n: number) => `$${count(n)}`;
/** How wide a road is drawn for the bytes a day it carries: by powers of ten, from 1 TB to 10 PB. */
const weight = (bytes: number) => Math.max(0.05, Math.min(1, (Math.log10(Math.max(bytes, 1)) - 12) / 4));

export const FIGS = {
  'sensors-estimate': estimateFigure({
    inputs: [
      { key: 'vehicles', label: 'Vehicles', min: 10, max: 10_000, value: 1000, log: true, show: (v) => count(Number(v.toPrecision(2))), color: 'request' },
      { key: 'tb', label: 'Recorded an hour', min: 0.1, max: 4, step: 0.1, value: 1, show: (v) => `${v.toFixed(1)} TB`, color: 'data' },
      { key: 'link', label: 'Depot link', min: 1, max: 100, value: 10, log: true, show: (v) => `${Math.round(v)} Gb/s`, color: 'request' },
    ],
    rows: (v) => {
      const s = fleetSize(v.vehicles, v.tb, 8, v.link);
      return [
        { label: 'Recorded a day, 8 hours a vehicle', say: sayBytes(s.daily), how: `${count(v.vehicles)} × ${v.tb.toFixed(1)} TB × 8 h`, color: 'data' },
        { label: 'One depot link moves a day', say: sayBytes(s.linkDaily), how: `${Math.round(v.link)} Gb/s ÷ 8 × 86,400 s`, color: 'request' },
        { label: 'Days for that link to move one day', say: `${count(s.linkDays)} days`, how: `${sayBytes(s.daily)} ÷ ${sayBytes(s.linkDaily)}`, color: 'busy' },
        { label: 'Share cellular could carry, 50 Mb/s', say: `${(s.cellShare * 100).toPrecision(2)}%`, how: '50 Mb/s for the same 8 hours, against the recording', color: 'error' },
        { label: '20 TB drives filled a day', say: count(s.drives), how: `${sayBytes(s.daily)} ÷ 20 TB`, color: 'cost' },
      ];
    },
    ask: '1,000 vehicles each record 1 TB an hour for 8 hours a day. Over one 10 Gb/s link, how long does it take to move one day\'s recording?',
    options: ['About an hour', 'About a day', 'About ten weeks', 'About five years'],
    answer: 2,
    // One day's recording against one day of the link, block for block. Blank until the guess is in.
    picture: {
      h: 74,
      draw: (v, open) => {
        const s = fleetSize(v.vehicles, v.tb, 8, v.link);
        const days = s.linkDays;
        const [cols, step] = [32, 8.4];
        const n = Math.min(150, Math.ceil(days));
        return [
          LOOK.ink(12, 20, 'One day of recording'), LOOK.soft(388, 20, 'one square: what the link moves in a day', { anchor: 'end' }),
          ...(open
            ? [...Array.from({ length: n }, (_, i) => svg('rect', { x: 12 + (i % cols) * step, y: 27 + Math.floor(i / cols) * step, width: 7 * Math.min(1, days - i), height: 7, fill: i ? COL.data : COL.request })),
              LOOK.ink(294, 40, days > 150 ? `${count(days)} squares,` : `${days < 10 ? days.toFixed(1) : Math.round(days)} squares`, { color: deep('data') }), ...(days > 150 ? [LOOK.soft(294, 54, '150 shown')] : [])]
            : [svg('rect', { x: 12, y: 27, width: 268, height: 24, fill: 'none', stroke: TONE.soft, 'stroke-width': 1, 'stroke-dasharray': '4 3' }), LOOK.soft(146, 43, 'how many?', { anchor: 'middle' })]),
        ];
      },
    },
    after: (v) => {
      const s = fleetSize(v.vehicles, v.tb, 8, v.link);
      return `${sayBytes(s.daily)} a day against ${sayBytes(s.linkDaily)} a day through the link: ${count(s.linkDays)} days of upload for each day of driving.`;
    },
  }),

  'sensors-bench': figure(['keeps'], (_ctx, t) => {
    const f = LOOK.frame(400, 308, 4);
    const g = svg('g');
    f.svg.append(g);
    const o: PlanChoices = { keep: 1, path: 'cell', tiered: false };
    /** The bill's axis: powers of ten from $10,000 to $1 billion a month. */
    const [x0, x1] = [98, 384];
    const X = (v: number) => x0 + (Math.log10(Math.max(1e4, Math.min(1e9, v)) / 1e4) / 5) * (x1 - x0);
    const paint = () => {
      const p = plan(o);
      const moved = Math.min(p.kept, p.capacity);
      const pathName = { cell: 'Cellular', depot: 'Depot links', drives: 'Shipped drives' }[o.path];
      const spots: Spot[] = [
        { id: 'fleet', kind: 'client', x: 62, y: 40, name: '1,000 vehicles', sub: `keep ${Math.round(o.keep * 100)}%` },
        { id: 'path', kind: 'lb', x: 192, y: 40, name: pathName, sub: `can move ${sayBytes(p.capacity)} a day`, tone: p.backlog > 0 ? 'error' : undefined },
        { id: 'ingest', kind: 'server', x: 324, y: 40, name: 'Ingest', sub: 'checks, catalogue', windows: [1, 1, 1] },
        { id: 'hot', kind: 'store', x: 322, y: 124, w: 54, h: 32, made: 'data', name: 'Hot store', sub: o.tiered ? 'last 30 days, 3 copies' : 'everything, 3 copies' },
        { id: 'cold', kind: 'store', x: 168, y: 124, w: 54, h: 32, made: 'data', name: 'Cold store', sub: 'erasure coded', faded: !o.tiered },
      ];
      const ways: Way[] = [
        { from: 'fleet', to: 'path', text: sayBytes(p.kept), at: [126, 22], weight: weight(p.kept), color: 'data' },
        { from: 'path', to: 'ingest', text: sayBytes(moved), at: [256, 22], weight: weight(moved), color: 'request' },
        { from: 'ingest', to: 'hot', via: [[388, 40], [388, 124]], weight: 0.12, color: 'write' },
        { from: 'hot', to: 'cold', text: 'after 30 days', at: [245, 114], weight: 0.12, color: 'data', faded: !o.tiered },
      ];
      // What can't be moved stays on the vehicles: one square is 200 TB a day.
      const left = Math.ceil(p.backlog / 2e14);
      const more: SVGElement[] = [
        ...Array.from({ length: left }, (_, i) => svg('rect', { x: 12 + (i % 10) * 8.6, y: 98 + Math.floor(i / 10) * 8.6, width: 6.8, height: 6.8, fill: COL.busy, stroke: '#ffffff', 'stroke-width': 0.8 })),
        ...(left ? [LOOK.ink(12, 146, `${sayBytes(p.backlog)} a day`, { color: deep('error') }), LOOK.soft(12, 160, 'left on board')] : [LOOK.ink(12, 116, 'Nothing left', { color: deep('good') }), LOOK.soft(12, 130, 'on board')]),
      ];
      // The monthly bill, against the budget.
      const total = p.storeMonth + p.moveMonth;
      more.push(LOOK.ink(12, 194, 'The bill a month, after a year'), panel(x0, 202, x1 - x0, 76));
      for (const v of [1e4, 1e5, 1e6, 1e7, 1e8, 1e9]) more.push(line(X(v), 202, X(v), 278, TONE.ink, 0.8, { opacity: 0.18 }), LOOK.soft(X(v), 293, v === 1e4 ? '$10k' : v === 1e5 ? '$100k' : v === 1e9 ? '$1B' : `$${v / 1e6}M`, { anchor: v === 1e9 ? 'end' : 'middle' }));
      more.push(LOOK.ink(X(3e6), 194, 'under $3M', { anchor: 'middle' }));
      const sums: SVGElement[] = [];
      ([['Storage', p.storeMonth, 'data'], ['Moving it', p.moveMonth, 'request'], ['Both', total, total < 3e6 ? 'good' : 'error']] as const).forEach(([name, v, hue], i) => {
        const y = 206 + i * 24;
        const inside = X(v) > 318;
        more.push(LOOK.ink(x0 - 8, y + 13, name, { anchor: 'end' }), svg('rect', { x: x0, y, width: X(v) - x0, height: 17, fill: COL[hue] }));
        // Where the budget's line would run through a sum, the sum steps past it.
        const past = !inside && X(v) < X(3e6) && X(v) + 6 + 7 * money(v).length > X(3e6);
        sums.push(LOOK.ink(past ? X(3e6) + 6 : X(v) + (inside ? -6 : 6), y + 13, money(v), { anchor: inside ? 'end' : 'start', color: inside ? '#ffffff' : deep(hue), edge: inside ? 'none' : '#eef3f7' }));
      });
      more.push(line(X(3e6), 198, X(3e6), 278, TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }), ...sums);
      board(g, spots, ways, ...more);
      f.readout.textContent = [
        p.backlog > 0 ? `${sayBytes(p.backlog)} a day can't be moved and piles up on the vehicles.` : `Everything kept is moved: ${sayBytes(p.kept)} a day, in the datacentre about ${p.delayHours < 1 ? 'minutes' : `${p.delayHours} hours`} later.`,
        `After a year, ${sayBytes(p.yearBytes)} stored: about ${money(p.storeMonth)} a month, plus ${money(p.moveMonth)} for moving it.`,
      ].join(' ');
      if (p.backlog === 0 && o.tiered && total < 3e6) t.done();
    };
    const keep = slider('Kept after triage on board', { min: 0.01, max: 1, scale: 'log', step: 0.01, value: o.keep, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { o.keep = v; paint(); }, color: 'data' });
    const path = named(pick(['Cellular', 'Depot links', 'Shipped drives'], 0, (i) => { o.path = (['cell', 'depot', 'drives'] as const)[i]; paint(); }), 'Bulk path:');
    const tier = named(pick(['All hot', 'Cold after 30 days'], 0, (i) => { o.tiered = i === 1; paint(); }), 'Storage:');
    f.controls.append(keep.node, path.node, tier.node);
    paint();
    return f.node;
  }),

  'sensors-chunks': figure(['resumed'], (_ctx, t) => {
    const f = LOOK.frame(400, 226, 3);
    const g = svg('g');
    f.svg.append(g);
    let chunked = false;
    let drop = 0.6;
    let shared = 0;
    let moved = false;
    const N = 64;
    const SIZE = 256;
    const cw = 372 / N;
    const paint = () => {
      const c = uploadCost(chunked, SIZE, drop, shared);
      const parts: SVGElement[] = [LOOK.ink(14, 20, `A ${SIZE} GB log in ${N} pieces`), LOOK.soft(386, 20, 'each is many 4 MB chunks', { anchor: 'end' })];
      const dropAt = Math.round(drop * N);
      const rng = makeRng(9);
      const have = Array.from({ length: N }, () => rng() < shared);
      const none = '#d3dee8';
      for (let i = 0; i < N; i++) {
        const x = 14 + i * cw;
        const kept = chunked && have[i];
        const first = kept ? COL.cache : i < dropAt ? (chunked ? COL.answer : COL.busy) : none;
        // The second try: chunks send only what the store still lacks.
        const again = chunked && !kept && i < dropAt;
        const second = kept ? COL.cache : COL.answer;
        parts.push(svg('rect', { x, y: 50, width: cw - 1, height: 28, fill: first }), svg('rect', { x, y: 112, width: cw - 1, height: 28, fill: second, 'fill-opacity': again || kept ? 0.36 : 1 }));
      }
      const dx = 14 + dropAt * cw;
      const late = drop > 0.72;
      parts.push(
        LOOK.ink(14, 44, 'First try'),
        line(dx, 44, dx, 90, COL.error, 2.6), svg('path', { d: `M${dx - 5},85l10,10m0,-10l-10,10`, stroke: COL.error, 'stroke-width': 2.6 }),
        LOOK.ink(dx + (late ? -10 : 10), 94, 'link drops', { color: deep('error'), anchor: late ? 'end' : 'start' }),
        ...[LOOK.ink(14, 158, chunked ? 'Second try asks: "which of these hashes do you lack?"' : 'Second try: from the start')]);
      const words: [string, string, number][] = chunked ? [['sent once', COL.answer, 1], ['there from the first try', COL.answer, 0.36], ['already stored', COL.cache, 0.36]] : [['sent, lost, sent again', COL.busy, 1], ['sent', COL.answer, 1]];
      let x = 14;
      for (const [say, col, a] of words) {
        parts.push(svg('rect', { x, y: 170, width: 11, height: 11, fill: col, 'fill-opacity': a }), LOOK.soft(x + 16, 180, say));
        x += 30 + say.length * 6.3;
      }
      parts.push(LOOK.ink(14, 212, `${Math.round(c.sent)} GB sent for a ${SIZE} GB log`, { as: 'title', color: deep(c.wasted > 1 ? 'error' : 'good') }));
      redraw(g, ...parts);
      f.readout.textContent = chunked
        ? `Sent ${Math.round(c.sent)} GB: only the chunks the store lacked${c.skipped ? `, skipping ${Math.round(c.skipped)} GB it already had` : ''}. A drop costs one chunk.`
        : `Sent ${Math.round(c.sent)} GB, of which ${Math.round(c.wasted)} GB went twice. A second drop would start it over again.`;
      if (chunked && moved) t.done();
    };
    const mode = named(pick(['One file, start again', 'Chunks named by hash'], 0, (i) => { chunked = i === 1; paint(); }), 'Upload as:');
    const at = slider('Link drops at', 0.05, 0.95, 0.05, drop, (v) => `${Math.round(v * 100)}%`, (v) => { drop = v; moved = true; paint(); }, 'error');
    const sh = slider('Already in the store', 0, 0.5, 0.05, shared, (v) => `${Math.round(v * 100)}%`, (v) => { shared = v; paint(); }, 'cache');
    f.controls.append(mode.node, at.node, sh.node);
    paint();
    return f.node;
  }),

  'sensors-find': figure(['found'], (_ctx, t) => {
    // At night: a segment read is lit, and one never opened stays dark.
    const f = LOOK.frame(400, 282, 3, LOOK.dusk);
    const g = svg('g');
    f.svg.append(g);
    const segs = sampleSegments();
    let on: Tag[] = [];
    let indexed = false;
    const paint = () => {
      const share = matchShare(on);
      const parts: SVGElement[] = [LOOK.cream(14, 20, 'A year of kept driving'), LOOK.pale(386, 20, '400 segments of many', { anchor: 'end' })];
      const cols = 32;
      const cs = 372 / cols;
      let shown = 0;
      segs.forEach((tags, i) => {
        const hit = on.length > 0 && on.every((x) => tags.includes(x));
        if (hit) shown++;
        const read = !indexed || hit;
        parts.push(svg('rect', { x: (14 + (i % cols) * cs).toFixed(1), y: (30 + Math.floor(i / cols) * cs).toFixed(1), width: cs - 1.8, height: cs - 1.8, fill: hit ? LIT.answer : read ? LIT.busy : '#43567a', 'fill-opacity': hit ? 1 : read ? 0.5 : 0.42 }));
      });
      const readBytes = indexed ? YEAR_KEPT * (on.length ? share : 1) : YEAR_KEPT;
      const secs = readBytes / SCAN_BYTES_PER_S;
      const hours = share * FLEET * 8 * 365;
      const time = secs > 86_400 ? `${(secs / 86_400).toFixed(1)} days` : secs > 3600 ? `${(secs / 3600).toFixed(1)} hours` : `${Math.max(1, Math.round(secs / 60))} minutes`;
      ([[14, LIT.answer, 1, 'matches'], [92, LIT.busy, 0.5, 'read to find them'], [224, '#43567a', 0.6, 'never touched']] as const).forEach(([x, col, a, say]) => parts.push(svg('rect', { x, y: 187, width: 11, height: 11, fill: col, 'fill-opacity': a }), LOOK.pale(x + 16, 197, say)));
      parts.push(
        LOOK.cream(14, 224, on.length ? `${shown} of the 400 match: about ${count(hours)} hours of driving in a year` : 'Choose what to look for.'),
        // The time to read it, as a length: all of it is the whole bar.
        svg('rect', { x: 14, y: 234, width: 372, height: 12, fill: '#0f182b' }),
        svg('rect', { x: 14, y: 234, width: Math.max(1.5, (372 * readBytes) / YEAR_KEPT), height: 12, fill: indexed ? LIT.answer : LIT.busy }),
        LOOK.cream(14, 266, `${sayBytes(readBytes)} read, about ${time} at 1 TB a second`, { color: indexed ? LIT.answer : LIT.busy }));
      redraw(g, ...parts);
      f.readout.textContent = indexed
        ? 'The catalogue answers from its own small tables in milliseconds; only matching segments are read from the store.'
        : 'Without a catalogue, every log must be opened and decoded to see what it holds.';
      if (indexed && on.length >= 2) t.done();
    };
    const tags = named(toggles(TAGS, TAGS.map(() => false), (state) => { on = TAGS.filter((_, i) => state[i]); paint(); }), 'Find:');
    const how = named(pick(['Scan the logs', 'Ask the catalogue'], 0, (i) => { indexed = i === 1; paint(); }), 'How:');
    f.controls.append(tags.node, how.node);
    paint();
    return f.node;
  }),
};
