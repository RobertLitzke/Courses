// Lesson 6, One master, a thousand disks: what the GFS master keeps, the
// control path apart from the data path (with the chunk size deciding how
// often the master is asked), and the memory the metadata needs.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block } from 'sysdiagram/block';
import { DIAGRAM, liveDiagram, type PartSpec } from './diagram';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { COL, figure, slider, tint, toggles } from './kit';
import { card, code, deep, LOOK, TONE } from './look';
import { Busy } from './slashdot';

/** Bytes of master memory per chunk: the GFS paper's "less than 64 bytes". */
export const PER_CHUNK = 64;

/** Chunks, and master memory in bytes, for `bytes` of data in blocks of `block` bytes. */
export function metadata(bytes: number, block: number) {
  const chunks = bytes / block;
  return { chunks, memory: chunks * PER_CHUNK };
}

/** Requests a second at the master when clients read `readsPerSec` 1 MB pieces and ask once per chunk of `chunkMB`. */
export const masterLoad = (readsPerSec: number, chunkMB: number) => readsPerSec / chunkMB;

const READS = 10_000;
const MASTER_CAP = 2_000;

/** A size in bytes, in powers of 1000, to three figures: 256 MB, 1 PB. */
export function say(n: number): string {
  const b = Number(n.toPrecision(3));
  const f = (v: number) => Number(v.toPrecision(3)).toString();
  return b >= 1e15 ? `${f(b / 1e15)} PB` : b >= 1e12 ? `${f(b / 1e12)} TB` : b >= 1e9 ? `${f(b / 1e9)} GB` : b >= 1e6 ? `${f(b / 1e6)} MB` : `${f(b / 1e3)} KB`;
}
const sayCount = (n: number) => (n >= 1e9 ? `${Number((n / 1e9).toPrecision(2))} billion` : n >= 1e6 ? `${Number((n / 1e6).toPrecision(2))} million` : Math.round(n).toLocaleString('en-US'));

const BLOCKS = [4e3, 64e3, 1e6, 16e6, 64e6, 256e6];
const PETABYTE = 1e15;
/** Memory of an ordinary server in 2003, bytes, and how many stood in a rack. */
export const SERVER_2003 = 4e9;
const RACK = 40;

export const FIGS = {
  'gfs-tables': () => {
    const s = LOOK.still(400, 404);
    const p: SVGElement[] = [
      svg('rect', { x: 12, y: 10, width: 376, height: 262, fill: tint(COL.leader, 0.07), stroke: COL.leader, 'stroke-width': 2 }),
      LOOK.ink(24, 32, 'The master, all in memory', { as: 'title', color: deep('leader') }),
      LOOK.ink(24, 56, '1  Names: a sorted table of full paths'),
      card(24, 63, 352, 22, 'leader'), code(32, 78, '/crawl/2003-04/part-00417  →  file'),
      LOOK.ink(24, 107, '2  Each file\'s chunks, in order'),
      card(24, 114, 352, 22, 'leader'), code(32, 129, '…/part-00417  →  [2f1a, 2f1b, 2f1c, …]'),
      LOOK.ink(24, 158, '3  Where each chunk is'),
      card(24, 165, 352, 22, 'leader'), code(32, 180, '2f1a  →  version 7, on cs17, cs42, cs88'),
      LOOK.soft(24, 203, 'Not saved: the master asks the chunkservers.'),
      LOOK.soft(24, 238, 'Tables 1 and 2 also go to an operation log on disk,'),
      LOOK.soft(24, 254, 'copied to other machines before a change is confirmed.'),
      // From the row to the three machines it names.
      svg('path', { d: 'M200,272V290M72,302V290H328V302M200,290V302', fill: 'none', stroke: COL.data, 'stroke-width': 1.3 }),
    ];
    ['cs17', 'cs42', 'cs88'].forEach((n, i) => {
      const x = 72 + i * 128;
      const drum = block('store', 92, 42, 0, DIAGRAM, DIAGRAM.fill!.store).node;
      drum.setAttribute('transform', `translate(${x} 328)`);
      p.push(drum, code(x, 333, 'chunk 2f1a', { anchor: 'middle' }), code(x, 346, 'v7', { anchor: 'middle', color: deep('data') }), code(x, 372, n, { anchor: 'middle', bold: true, color: deep('data') }));
    });
    p.push(LOOK.soft(12, 393, 'Chunkservers: ordinary Linux files of up to 64 MB each'));
    s.svg.append(...p);
    return { node: s.node };
  },

  'gfs-flow': figure(['overload'], (ctx, t) => {
    let chunk = 64;
    let through = false;
    /** The drawing runs at 1/250 of the real rate. */
    const SCALE = READS / 40;
    const cs = Array.from({ length: 4 }, (_, i) => `cs${i}`);
    const spec = () => {
      const client = { kind: 'client', x: 38, y: 200, timeoutMs: 6000 } as const;
      const parts: PartSpec[] = [
        { id: 'client', label: 'Clients', ...client, rps: READS / SCALE, ...(through ? {} : { policy: { type: 'spread', mode: 'random' } }) },
        // The same clients asking the master where a chunk is: once a chunk, beside the reads themselves.
        ...(through ? [] : [{ id: 'asks', label: '', ...client, rps: masterLoad(READS, chunk) / SCALE } as PartSpec]),
        { id: 'master', kind: 'master', label: 'Master', x: 196, y: 60, servers: 1, serviceMs: 1000 / (MASTER_CAP / SCALE), queue: 40, policy: through ? { type: 'spread' } : { type: 'serve' } },
        ...cs.map((id, i): PartSpec => ({ id, kind: 'store', label: `Server ${i + 1}`, x: 306, y: 122 + i * 52, servers: 2, serviceMs: 60 })),
      ];
      const links = through
        ? [{ from: 'client', to: 'master', ms: 90, turn: 92 }, ...cs.map((id) => ({ from: 'master', to: id, ms: 90 }))]
        : [{ from: 'asks', to: 'master', ms: 90, turn: 92 }, ...cs.map((id) => ({ from: 'client', to: id, ms: 120, turn: 92 }))];
      return { parts, links, seed: 9 };
    };
    let busy = new Busy(3000);
    const d = liveDiagram(ctx, spec(), {
      w: 400, h: 314, lines: 5, warm: 2500,
      names: (p) => (p.kind === 'store' ? 'right' : p.kind === 'master' ? 'above' : 'below'),
      onFrame: (sys) => {
        const u = busy.sample(sys).get('master') ?? 0;
        const load = through ? READS : masterLoad(READS, chunk);
        d.f.readout.textContent = through
          ? `Every read passes through the master: ${READS.toLocaleString('en-US')} a second and 10 GB a second of data through one machine. It is ${Math.round(u * 100)}% busy and turning requests away.`
          : `Clients read 10 GB a second in 1 MB pieces and ask the master once per ${chunk} MB chunk: ${Math.round(load).toLocaleString('en-US')} requests a second, ${Math.round((load / MASTER_CAP) * 100)}% of the 2,000 it can answer. The data goes straight to the chunkservers.`;
        if (u > 0.9 && t.goal === 'overload') t.done();
      },
    });
    d.f.svg.append(LOOK.cream(394, 96, 'Chunkservers', { anchor: 'end' }));
    const cs1 = slider('Chunk size', { steps: [1, 4, 16, 64, 256], value: chunk, show: (v) => `${v} MB`, onInput: (v) => { chunk = v; d.rebuild(spec()); busy = new Busy(3000); }, color: 'data' });
    const tg = toggles(['Data through the master'], [false], ([on]) => { through = on; d.rebuild(spec()); busy = new Busy(3000); });
    d.f.controls.append(cs1.node, tg.node);
    return d.f.node;
  }),

  // What the reader should feel: the list of chunks shrinks as the chunks grow,
  // from a hall of machines to a corner of one. They grow the chunks until one
  // server holds the list, and the figure does the sum. Goal 'guess' (its old name).
  'gfs-estimate': figure(['guess'], (_ctx, t) => {
    const f = LOOK.frame(400, 316, 4);
    const g = svg('g');
    f.svg.append(g);
    let chunk = BLOCKS[0];
    let shown = metadata(PETABYTE, chunk).memory / SERVER_2003;
    let from = shown;
    /** The hall: a hundred racks of forty servers, each server a small square. */
    const [COLS, CW, CH, TOP] = [20, 3.7, 3, 66];
    const place = (i: number) => {
      const rack = Math.floor(i / RACK);
      const k = i % RACK;
      return [13 + (rack % COLS) * 18.9 + (k % 4) * CW, TOP + Math.floor(rack / COLS) * 34 + Math.floor(k / 4) * CH] as const;
    };
    const cells = (n: number) => Array.from({ length: n }, (_, i) => { const [x, y] = place(i); return `M${x.toFixed(1)},${y}h3v2.3h-3z`; }).join('');
    const racks = Array.from({ length: 100 }, (_, r) => { const [x, y] = place(r * RACK); return svg('rect', { x: x - 1.6, y: y - 1.6, width: 17, height: 32.4, fill: '#f7fafc', stroke: tint(TONE.ink, 0.35), 'stroke-width': 0.8 }); });
    const empty = svg('path', { d: cells(4000), fill: tint(TONE.ink, 0.16) });
    f.svg.insertBefore(svg('g', {}, ...racks, empty), g);
    const paint = () => {
      const { chunks, memory } = metadata(PETABYTE, chunk);
      const need = memory / SERVER_2003;
      const whole = Math.ceil(shown - 1e-9);
      const parts: SVGElement[] = [
        LOOK.ink(12, 32, need > 40.5 ? `${Math.round(need / RACK)} racks of servers` : need > 1 ? `${Math.round(need)} servers` : need === 1 ? 'One server, full' : need > 0.1 ? 'A quarter of one server' : 'A sliver of one server', { as: 'figure', color: deep('leader') }),
        LOOK.soft(12, 50, 'to hold the list of a petabyte’s chunks in memory'),
        svg('path', { d: cells(Math.min(4000, whole)), fill: COL.leader }),
      ];
      // Too small to find on its own, one server is ringed.
      if (whole <= 1) parts.push(svg('circle', { cx: 14.5, cy: TOP + 1.2, r: 8, fill: 'none', stroke: COL.leader, 'stroke-width': 1.8 }));
      // One server's memory, close up.
      const [x, y, w, h] = [128, 258, 260, 26];
      const full = Math.min(1, shown);
      parts.push(LOOK.ink(12, y + 11, 'One server'), LOOK.soft(12, y + 26, 'its memory'),
        svg('rect', { x, y, width: w, height: h, fill: '#f7fafc' }), svg('rect', { x, y, width: w * full, height: h, fill: COL.leader }),
        svg('rect', { x, y, width: w, height: h, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.3 }),
        LOOK.ink(full > 0.6 ? x + w / 2 : x + w * full + 8, y + 17.5, need > 1 ? 'full, and the list goes on' : need === 1 ? 'full: no room for file names' : `the list, ${say(memory)}`, { anchor: full > 0.6 ? 'middle' : 'start', color: full > 0.6 ? '#ffffff' : deep('leader') }),
        LOOK.soft(12, 307, 'each small square is a server of 2003 with 4 GB'));
      redraw(g, ...parts);
      f.readout.textContent = `In ${say(chunk)} pieces a petabyte is ${sayCount(chunks)} chunks. At a line of 64 bytes for each, the list takes ${say(memory)}. `
        + (need > 1 ? 'One server cannot keep it all in memory.' : need === 1 ? 'It just fits, with no room left for anything else.' : `That is less than the memory of a phone today${chunk > 64e6 ? ', but most files would now be a single chunk, on only three machines' : ''}.`);
    };
    const ease = glide((k) => { shown = from * (metadata(PETABYTE, chunk).memory / SERVER_2003 / from) ** k; paint(); }, 0.5);
    const size = slider('Chunk size', { steps: BLOCKS, value: chunk, show: say, onInput: (v) => {
      chunk = v;
      from = shown;
      ease();
      if (t.goal === 'guess' && metadata(PETABYTE, chunk).memory < SERVER_2003) t.done();
    }, color: 'data' });
    f.controls.append(size.node);
    paint();
    return f.node;
  }),
};
