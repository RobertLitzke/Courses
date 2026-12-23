// Lesson 6, One master, a thousand disks: what the GFS master keeps, the
// control path apart from the data path (with the chunk size deciding how
// often the master is asked), and the memory the metadata needs.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { block } from 'sysdiagram/block';
import { DIAGRAM, liveDiagram, type PartSpec } from './diagram';
import { COL, figure, guessFirst, slider, tint, toggles } from './kit';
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
      w: 400, h: 314, lines: 5, speed: 80, warm: 2500,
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

  'gfs-estimate': figure(['guess'], (_ctx, t) => {
    const f = LOOK.frame(400, 262, 4);
    const g = svg('g');
    f.svg.append(g);
    let data = 1e15;
    const [x0, x1, lo, hi] = [62, 386, 6, 16];
    const X = (b: number) => x0 + ((Math.log10(b) - lo) / (hi - lo)) * (x1 - x0);
    const paint = () => {
      const parts: SVGElement[] = [LOOK.ink(12, 18, `Master memory for ${say(data)}, by block size`), svg('rect', { x: x0, y: 44, width: x1 - x0, height: 174, fill: '#ffffff', opacity: 0.4 })];
      for (const [v, s] of [[1e6, '1 MB'], [1e9, '1 GB'], [1e12, '1 TB'], [1e15, '1 PB']] as const) parts.push(line(X(v), 44, X(v), 218, TONE.ink, 0.8, { opacity: 0.2 }), LOOK.soft(X(v), 235, s, { anchor: 'middle' }));
      for (const [v, s] of [[4e9, 'a 2003 server'], [1e12, 'a big 2026 server']] as const) parts.push(line(X(v), 40, X(v), 218, TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }), LOOK.soft(X(v) + (v < 1e11 ? 12 : -12), 37, s, { anchor: v < 1e11 ? 'end' : 'start' }));
      BLOCKS.forEach((b, i) => {
        const y = 48 + i * 28;
        const m = metadata(data, b).memory;
        const own = b === 64e6;
        parts.push(LOOK.ink(x0 - 8, y + 16, say(b), { anchor: 'end', as: own ? 'name' : 'note', color: own ? deep('leader') : TONE.soft }));
        // The larger blocks would give the guess away: each is a quarter of the one before.
        if (!open() && b >= 16e6) {
          parts.push(LOOK.ink(x0 + 6, y + 17, '?', { as: 'title', color: deep('leader') }));
          return;
        }
        const w = Math.max(2, X(Math.max(m, 1e6)) - x0);
        const inside = w > 270;
        parts.push(
          svg('rect', { x: x0, y: y + 3, width: w, height: 18, fill: own ? COL.leader : tint(COL.leader, 0.5) }),
          LOOK.ink(x0 + w + (inside ? -6 : 6), y + 16.5, say(m), { anchor: inside ? 'end' : 'start', color: inside ? '#ffffff' : deep('leader'), edge: inside ? 'none' : '#eef3f7' }));
      });
      parts.push(LOOK.soft(x1, 254, 'memory, each line 1,000 times the last', { anchor: 'end' }));
      redraw(g, ...parts);
      if (open()) {
        const m = metadata(data, 64e6);
        f.readout.textContent = `${say(data)} ÷ 64 MB = ${sayCount(m.chunks)} chunks × 64 bytes = ${say(m.memory)} of master memory. In 4 KB blocks the same data needs ${say(metadata(data, 4e3).memory)}.`;
      }
    };
    const ds = slider('Data stored', { min: 1e14, max: 1e17, value: data, scale: 'log', show: (v) => say(Number(v.toPrecision(2))), onInput: (v) => { data = v; paint(); }, color: 'data' });
    f.controls.append(ds.node);
    const open = guessFirst(t, f, {
      ask: 'The master keeps under 64 bytes for each 64 MB chunk. About how much memory does it need for a petabyte of files?',
      options: ['About 1 GB', 'About 100 GB', 'About 10 TB'],
      answer: 0,
      sliders: [ds],
      after: () => {
        paint();
        if (t.goal === 'guess') t.done();
      },
    });
    paint();
    return f.node;
  }),
};

