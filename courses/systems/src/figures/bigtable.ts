// Lesson 10, A sorted map for the whole web: the Webtable's rows, columns and
// versions; an SSTable on disk; a log-structured store filling its memtable,
// flushing SSTables and compacting them, with and without Bloom filters (a
// time lapse); and tablets split by row range, where a row key that starts
// with the time sends every write to one server.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { liveDiagram, statsLine, type PartSpec } from './diagram';
import { card, code, deep, LIT, LOOK, TONE } from './look';
import { COL, figure, named, pick, player, slider, tint, toggles, type ColorKey } from './kit';

/** Bits per key a Bloom filter needs for a false-positive rate p, with the best number of hashes: −ln p / (ln 2)². */
export const bloomBits = (p: number) => -Math.log(p) / Math.LN2 ** 2;

/** The false-positive rate of a Bloom filter with b bits per key and the best number of hashes, (1/2)^(b ln 2). */
export const bloomRate = (bitsPerKey: number) => Math.pow(0.5, bitsPerKey * Math.LN2);

/** Disk reads for one lookup that misses the memtable: every SSTable without filters; with filters, one for the file that holds the row, plus a false positive now and then. */
export function readCost(tables: number, bloom: boolean, present = true, fp = 0.01): number {
  if (!tables) return 0;
  if (!bloom) return present ? (tables + 1) / 2 : tables;
  return present ? 1 + fp * (tables - 1) : fp * tables;
}

export interface LsmState {
  /** Seconds since the start. */
  t: number;
  /** MB in the memtable. */
  memtable: number;
  /** SSTable sizes on disk, MB, newest first. */
  tables: number[];
  /** MB written by clients, and MB written to disk by flushes and compactions together. */
  written: number;
  diskWritten: number;
  flushes: number;
  compactions: number;
  /** Tables being merged in the last second, for drawing. */
  merging: number;
}

/** The memtable's size before it is flushed, MB. */
export const MEMTABLE_MB = 64;

/**
 * A log-structured store, second by second: writes fill the memtable at
 * `rate` MB/s; a full memtable becomes an SSTable; with compaction on,
 * whenever four tables of the same size sit together they are merged into
 * one (size-tiered), so the count of tables stays small and data is rewritten
 * once per tier. Returns the state at time `t` seconds.
 */
export function lsmAt(t: number, rate: number, compaction: boolean): LsmState {
  const s: LsmState = { t: 0, memtable: 0, tables: [], written: 0, diskWritten: 0, flushes: 0, compactions: 0, merging: 0 };
  const dt = 0.25;
  for (let k = 0; k < Math.round(t / dt); k++) {
    s.t += dt;
    s.memtable += rate * dt;
    s.written += rate * dt;
    if (s.merging > 0) s.merging = Math.max(0, s.merging - dt);
    while (s.memtable >= MEMTABLE_MB) {
      s.memtable -= MEMTABLE_MB;
      s.tables.unshift(MEMTABLE_MB);
      s.diskWritten += MEMTABLE_MB;
      s.flushes++;
      if (!compaction) continue;
      for (;;) {
        const size = s.tables[0];
        let run = 0;
        while (run < s.tables.length && s.tables[run] === size) run++;
        if (run < 4) break;
        const merged = s.tables.splice(0, 4).reduce((a, b) => a + b, 0);
        // Keep newest first: the merged table is older than nothing before it, so it goes where its parts were.
        s.tables.unshift(merged);
        s.diskWritten += merged;
        s.compactions++;
        s.merging = 1.5;
      }
    }
  }
  return s;
}

const T_MAX = 120;

export const FIGS = {
  'bigtable-webtable': () => {
    const s = LOOK.still(400, 324);
    const parts: SVGElement[] = [
      LOOK.soft(12, 18, 'row key'), code(140, 18, 'contents:', { color: deep('data'), bold: true }), code(268, 18, 'anchor:cnnsi.com', { color: deep('data'), bold: true }),
    ];
    const rows: [string, number][] = [['com.cnn.money', 26], ['com.cnn.www', 126], ['com.cnn.www/sports', 26], ['com.example', 26]];
    let y = 26;
    rows.forEach(([key, h]) => {
      const main = key === 'com.cnn.www';
      parts.push(svg('rect', { x: 8, y, width: 384, height: h - 3, fill: main ? tint(COL.data, 0.14) : '#f7fafc', 'fill-opacity': main ? 1 : 0.7, stroke: main ? COL.data : tint(TONE.ink, 0.3), 'stroke-width': main ? 1.6 : 1 }));
      parts.push(code(14, y + 16, key, { bold: main, color: main ? TONE.ink : TONE.soft }));
      if (main) {
        // The versions of one cell, a stack with the newest in front.
        ['t6', 't5', 't3'].forEach((ts, k) => {
          const [cx, cy] = [140 + k * 7, y + 26 + k * 31];
          parts.push(card(cx, cy, 106, 27, k ? 'soft' : 'data'), code(cx + 7, cy + 17, `${ts}  <html>…`, { bold: !k }));
        });
        parts.push(LOOK.soft(140, y + 19, 'newest first'));
        parts.push(card(268, y + 26, 112, 27), code(275, y + 43, 't9  CNN'), LOOK.soft(268, y + 72, 'the text of a link'), LOOK.soft(268, y + 87, 'to this page, on'), LOOK.soft(268, y + 102, 'the site cnnsi.com'));
      } else parts.push(LOOK.soft(160, y + 16, '…'), LOOK.soft(274, y + 16, '…'));
      y += h;
    });
    parts.push(
      LOOK.soft(12, y + 20, 'Rows are sorted by key, so the pages of one site sit'), LOOK.soft(12, y + 35, 'together: the host name is written back to front.'),
      LOOK.ink(12, y + 62, 'One value ='), code(92, y + 62, 'row, column, time', { color: deep('data'), bold: true }), LOOK.soft(12, y + 82, 'Each cell keeps versions by timestamp, newest first.'));
    redraw(s.svg, ...parts);
    return { node: s.node };
  },

  'bigtable-sstable': () => {
    const s = LOOK.still(400, 338);
    const parts: SVGElement[] = [LOOK.ink(12, 20, 'One SSTable, a file in GFS', { as: 'title' }), LOOK.soft(12, 37, 'sorted by key, and never changed once written')];
    const cell = (x: number, w: number, key: ColorKey, name: string, subs: string[]) => {
      parts.push(svg('rect', { x, y: 48, width: w, height: 58, fill: tint(COL[key], 0.16), stroke: COL[key], 'stroke-width': 1.3 }), LOOK.ink(x + 6, 65, name, { color: deep(key) }), ...subs.map((t, i) => LOOK.soft(x + 6, 81 + i * 15, t)));
    };
    cell(12, 72, 'data', 'block 1', ['aardvark', 'to abacus']);
    cell(84, 72, 'data', 'block 2', ['abalone', 'to abbey']);
    cell(156, 26, 'data', '…', []);
    cell(182, 72, 'data', 'block n', ['zebra', 'to zygote']);
    cell(254, 66, 'cache', 'index', []);
    cell(320, 68, 'cache', 'filter', []);
    parts.push(LOOK.soft(12, 122, 'blocks of about 64 KB'));
    // Opening the file brings the last two into memory; a lookup goes to them before it goes to the disk.
    parts.push(
      svg('path', { d: 'M354,106V158m-4,-6l4,6l4,-6M286,106V138H190V158m-4,-6l4,6l4,-6', fill: 'none', stroke: COL.cache, 'stroke-width': 1.6 }),
      LOOK.soft(172, 134, 'loaded on opening', { color: deep('cache'), edge: '#e4ecf2' }),
      svg('rect', { x: 100, y: 160, width: 292, height: 94, fill: tint(COL.cache, 0.1), stroke: COL.cache, 'stroke-width': 2 }),
      LOOK.ink(108, 246, 'In memory', { as: 'title', color: deep('cache') }),
      card(260, 168, 124, 58, 'cache'), LOOK.ink(268, 185, 'Bloom filter'), LOOK.soft(268, 201, 'about 10 bits'), LOOK.soft(268, 216, 'a key'),
      card(108, 168, 124, 58, 'cache'), LOOK.ink(116, 185, 'Block index'), LOOK.soft(116, 201, 'each block\'s last'), LOOK.soft(116, 216, 'key, and where'));
    // The lookup: filter, index, one block.
    const step = (n: number, x: number, y: number) => [svg('circle', { cx: x, cy: y, r: 9, fill: COL.request, stroke: '#ffffff', 'stroke-width': 1.4 }), LOOK.ink(x, y + 4.5, `${n}`, { anchor: 'middle', color: '#ffffff' })];
    parts.push(
      svg('path', { d: 'M322,272V228M260,197H234m6,-4l-6,4l6,4M108,197H48V132m-4,6l4,-6l4,6', fill: 'none', stroke: COL.request, 'stroke-width': 2.4 }),
      ...step(1, 322, 268), ...step(2, 247, 197), ...step(3, 48, 176),
      LOOK.ink(12, 296, '1  Could the key be here?'), LOOK.soft(180, 296, 'If the filter says no, stop.'),
      LOOK.ink(12, 312, '2  Which block?'), LOOK.soft(180, 312, 'A binary search of the index.'),
      LOOK.ink(12, 328 - 1, '3  Fetch it.'), LOOK.soft(180, 327, 'One read from disk.'));
    redraw(s.svg, ...parts);
    return { node: s.node };
  },

  'bigtable-lsm': figure(['bloom'], (ctx, t) => {
    const f = LOOK.frame(400, 326, 4);
    const g = svg('g');
    f.svg.append(g);
    let now = 0;
    let rate = 8;
    let compaction = true;
    let bloom = false;
    const paint = () => {
      const s = lsmAt(now, rate, compaction);
      const parts: SVGElement[] = [];
      // Memory: the memtable, filling from the bottom.
      const fill = 62 * (s.memtable / MEMTABLE_MB);
      parts.push(
        LOOK.ink(12, 20, 'In memory', { as: 'title' }), LOOK.soft(12, 36, 'the memtable'),
        svg('rect', { x: 12, y: 44, width: 112, height: 64, fill: '#f7fafc', stroke: COL.cache, 'stroke-width': 1.6 }),
        svg('rect', { x: 13, y: 45 + 62 - fill, width: 110, height: fill, fill: tint(COL.cache, 0.45) }),
        LOOK.ink(68, 81, `${Math.round(s.memtable)} of ${MEMTABLE_MB} MB`, { anchor: 'middle' }),
        svg('path', { d: 'M126,76H158m-6,-4l6,4l-6,4', fill: 'none', stroke: TONE.ink, 'stroke-width': 1.6 }), LOOK.soft(142, 66, 'flush', { anchor: 'middle' }));
      // The commit log grows with every write.
      parts.push(
        LOOK.ink(12, 138, 'Commit log'), svg('rect', { x: 12, y: 146, width: 112, height: 13, fill: '#f7fafc', stroke: COL.write, 'stroke-width': 1.3 }), svg('rect', { x: 13, y: 147, width: ((s.written % 512) / 512) * 110, height: 11, fill: COL.write }),
        LOOK.soft(12, 176, 'written in order,'), LOOK.soft(12, 191, 'replayed after'), LOOK.soft(12, 206, 'a crash'));
      // Disk: the SSTables, newest on top, width by log of size.
      parts.push(LOOK.ink(164, 20, 'SSTables on disk', { as: 'title' }), LOOK.soft(164, 36, 'newest first, wider for a larger file'));
      const shown = s.tables.slice(0, s.tables.length > 9 ? 8 : 9);
      const span = (mb: number) => Math.min(46 + (34 * Math.log(mb / MEMTABLE_MB + 1)) / Math.LN2, 206);
      shown.forEach((mb, i) => {
        const bw = span(mb);
        const y = 44 + i * 18;
        const merged = s.merging > 0 && i === 0 && mb > MEMTABLE_MB;
        parts.push(svg('rect', { x: 164, y, width: bw, height: 15, fill: merged ? '#f6d8a2' : '#d5cfe8', stroke: merged ? COL.busy : COL.data, 'stroke-width': 1.3 }), LOOK.soft(169, y + 11.8, mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`, { color: TONE.ink }));
        if (merged) parts.push(LOOK.ink(164 + bw + (bloom ? 24 : 7), y + 12, 'just merged', { color: deep('busy') }));
        if (bloom) parts.push(svg('rect', { x: 164 + bw + 5, y: y + 2, width: 11, height: 11, fill: COL.cache }));
      });
      if (!shown.length) parts.push(LOOK.soft(164, 58, 'none yet'));
      if (s.tables.length > shown.length) parts.push(LOOK.ink(164, 44 + shown.length * 18 + 12, `and ${s.tables.length - shown.length} more`));
      if (bloom) parts.push(svg('rect', { x: 296, y: 200, width: 11, height: 11, fill: COL.cache }), LOOK.soft(312, 210, 'Bloom filter'));
      // What a lookup costs: a square for each file read, a part of one when it is a matter of chance.
      const reads = readCost(s.tables.length, bloom, false);
      const readsHit = readCost(s.tables.length, bloom, true);
      parts.push(line(12, 226, 388, 226, tint(TONE.ink, 0.3), 1), LOOK.ink(12, 246, 'Disk reads to look up one row that is not in memory'));
      ([['a row that is stored', readsHit, 1], ['a row that isn\'t stored', reads, 0.45]] as const).forEach(([what, n, a], i) => {
        const y = 256 + i * 34;
        const w = Math.max(n ? 1.5 : 0, n * 9.6);
        parts.push(svg('rect', { x: 12, y, width: w, height: 12, fill: tint(COL.request, a), stroke: COL.request, 'stroke-width': 1 }));
        for (let k = 1; k < n; k++) parts.push(line(12 + k * 9.6, y, 12 + k * 9.6, y + 12, '#ffffff', 1.4));
        parts.push(LOOK.ink(18 + w, y + 11, n < 2 ? String(Number(n.toFixed(2))) : Number(n.toFixed(1)).toString(), { color: deep('request') }), LOOK.soft(12, y + 26, `${what}${i || n < 2 ? '' : ', on average'}`));
      });
      redraw(g, ...parts);
      const amp = s.written ? s.diskWritten / s.written : 1;
      f.readout.textContent = `After ${Math.round(now)} s at ${rate} MB/s: ${s.tables.length} SSTable${s.tables.length === 1 ? '' : 's'} on disk, after ${s.flushes} flushes and ${s.compactions} compactions. Each MB written by clients has been written to disk ${amp.toFixed(1)} times.`;
      if (t.goal === 'bloom' && bloom && s.tables.length >= 6) t.done();
    };
    const time = slider('Time', 0, T_MAX, 0.25, 0, (v) => `${Math.round(v)} s`, (v) => { now = v; paint(); }, 'clock');
    const play = player(time, ctx, { seconds: 15 });
    const r = slider('Writes', 2, 16, 1, rate, (v) => `${v} MB/s`, (v) => { rate = v; paint(); }, 'write');
    const chips = named(toggles(['Compaction', 'Bloom filters'], [compaction, bloom], (on) => { [compaction, bloom] = on; paint(); }), 'With:');
    f.controls.append(chips.node, play.node, time.node, r.node);
    paint();
    return f.node;
  }),

  'bigtable-hotspot': figure(['spread'], (ctx, t) => {
    const SCHEMES = ['Time first', 'Sensor, then time', 'Random prefix'] as const;
    let scheme = 0;
    const ring = (key: number) => {
      // Keys are sensors 0 to 999; tablets hold row ranges, one quarter of the key space each.
      if (scheme === 0) return 't4'; // every new row sorts after every old one: the last tablet
      if (scheme === 1) return `t${Math.floor(key / 250) + 1}`;
      return `t${((key * 2654435761) >>> 0) % 4 + 1}`;
    };
    const parts: PartSpec[] = [
      { id: 'sensors', kind: 'client', label: 'Sensors', x: 34, y: 175, rps: 220, keys: 1000, timeoutMs: 1500 },
      { id: 'map', kind: 'lb', label: 'Tablet map', x: 142, y: 175, policy: { type: 'hash', ring } },
      ...[1, 2, 3, 4].map((i): PartSpec => ({ id: `t${i}`, kind: 'server', label: `Server ${i}`, x: 312, y: 46 + (i - 1) * 86, serviceMs: 12, servers: 1, queue: 25 })),
    ];
    const links = [
      { from: 'sensors', to: 'map', ms: 25 },
      ...[1, 2, 3, 4].map((i) => ({ from: 'map', to: `t${i}`, ms: 25 })),
    ];
    const RANGES = [
      ['', '', '', 'all new rows'],
      ['sensors 0 to 249', 'sensors 250 to 499', 'sensors 500 to 749', 'sensors 750 to 999'],
      ['prefix 0', 'prefix 1', 'prefix 2', 'prefix 3'],
    ];
    const SCANS = [
      'The last minute of every sensor: 1 tablet. One sensor’s day: scan a day of every sensor’s rows.',
      'One sensor’s day: 1 tablet, one range. The last minute of every sensor: every tablet.',
      'Both queries go to every tablet: the prefix scatters each sensor’s rows.',
    ];
    const d = liveDiagram(ctx, { parts, links, seed: 3 }, {
      w: 400, h: 358, lines: 6, warm: 3200, countOver: true,
      mark: (w) => (w.what === 'request' ? LIT.write : undefined),
      sub: (p) => (p.id.startsWith('t') ? RANGES[scheme][Number(p.id[1]) - 1] : undefined),
      onFrame: (sys) => {
        const util = [1, 2, 3, 4].map((i) => sys.part(`t${i}`).served);
        const total = util.reduce((a, b) => a + b, 0) || 1;
        d.f.readout.textContent = `${statsLine(sys.stats(3000))} Writes per server: ${util.map((u) => `${Math.round((u / total) * 100)}%`).join(', ')}. ${SCANS[scheme]}`;
      },
    });
    const choose = named(pick(SCHEMES, 0, (i) => {
      scheme = i;
      d.rebuild({ parts, links, seed: 3 + i });
      if (t.goal === 'spread' && i > 0) t.done();
    }), 'Row key:');
    d.f.controls.append(choose.node);
    return d.f.node;
  }),
};
