// Lesson 5, A cache in spare memory: what memcached keeps and says on the
// wire, cache-aside with its hit-rate arithmetic, the race that setting the
// cache on a write loses, and keys moving when a server is added (mod N
// against a ring).

import { svg } from 'didactics/dom';
import { sequenceView, type Mark, type Message } from 'sysdiagram/sequence';
import { liveDiagram, SEQUENCE, type PartSpec } from './diagram';
import { card, code, deep, LIT, LOOK, TONE } from './look';
import { COL, figure, guessFirst, named, pick, slider, tint, type ColorKey } from './kit';
import { timelinePlayer } from './tempo-art';

/** Database reads a second and mean read latency (ms) with a cache of hit rate `h` in front. */
export function cacheAside(reads: number, h: number, cacheMs = 0.5, dbMs = 10) {
  return { db: reads * (1 - h), mean: h * cacheMs + (1 - h) * dbMs };
}

export { keysMoved } from './memcached-ring';

export interface Race {
  messages: Message[];
  marks: Mark[];
  /** What the database and the cache hold at the end. */
  db: string;
  cache: string;
  end: number;
}

/**
 * Two writers update one row. A writes v1, then pauses; B writes v2 and
 * updates the cache at once. With `set`, A's late set leaves v1 in the cache
 * while the database holds v2. With `delete`, both delete the cache entry and
 * the next read fills it from the database.
 */
export function cacheRace(mode: 'set' | 'delete'): Race {
  const messages: Message[] = [
    { from: 'a', to: 'db', send: 0, arrive: 10, label: 'UPDATE v1', color: COL.write },
    { from: 'db', to: 'a', send: 12, arrive: 22, label: 'ok', at: 0.76, color: COL.answer },
    { from: 'b', to: 'db', send: 16, arrive: 26, label: 'UPDATE v2', color: COL.write },
    { from: 'db', to: 'b', send: 28, arrive: 38, label: 'ok', color: COL.answer },
  ];
  const marks: Mark[] = [
    { lane: 'db', at: 10, text: 'v1', color: COL.data },
    { lane: 'db', at: 26, text: 'v2', color: COL.data },
    { lane: 'a', at: 44, text: 'paused', color: COL.clock },
  ];
  if (mode === 'set') {
    messages.push(
      { from: 'b', to: 'cache', send: 38, arrive: 48, label: 'set v2', color: COL.cache },
      { from: 'a', to: 'cache', send: 70, arrive: 80, label: 'set v1', color: COL.cache },
    );
    marks.push({ lane: 'cache', at: 48, text: 'v2', color: COL.cache }, { lane: 'cache', at: 80, text: 'v1, stale', color: COL.error });
    return { messages, marks, db: 'v2', cache: 'v1', end: 80 };
  }
  messages.push(
    { from: 'b', to: 'cache', send: 38, arrive: 48, label: 'delete', color: COL.cache },
    { from: 'a', to: 'cache', send: 70, arrive: 80, label: 'delete', color: COL.cache },
    { from: 'b', to: 'cache', send: 96, arrive: 106, label: 'get', color: COL.request },
    { from: 'cache', to: 'b', send: 107, arrive: 117, label: 'miss', color: COL.busy },
    { from: 'b', to: 'db', send: 117, arrive: 127, label: 'SELECT', color: COL.request },
    { from: 'db', to: 'b', send: 129, arrive: 139, label: 'v2', color: COL.answer },
    { from: 'b', to: 'cache', send: 139, arrive: 149, label: 'set v2', color: COL.cache },
  );
  marks.push({ lane: 'cache', at: 48, text: 'empty', color: COL.cache }, { lane: 'cache', at: 149, text: 'v2', color: COL.cache });
  return { messages, marks, db: 'v2', cache: 'v2', end: 149 };
}

const READS = 20_000;
const DB_CAP = 4_000;

export const FIGS = {
  'memcached-wire': () => {
    const s = LOOK.still(400, 408);
    const p: SVGElement[] = [LOOK.ink(12, 20, 'On the wire: lines of text', { as: 'title' }), card(12, 28, 376, 176)];
    const talk: [string, string, ColorKey][] = [
      ['set entry:4417 0 300 5120', 'keep 5,120 B, 300 s', 'cache'],
      ['STORED', '', 'answer'],
      ['get entry:4417', 'a hit', 'request'],
      ['VALUE entry:4417 0 5120 … END', '', 'answer'],
      ['get entry:9999', 'a miss', 'request'],
      ['END', 'nothing there: ask the database', 'busy'],
      ['delete entry:4417', '', 'cache'],
      ['DELETED', '', 'answer'],
    ];
    talk.forEach(([a, b, c], i) => {
      const y = 48 + i * 20 + Math.floor(i / 2) * 3;
      p.push(code(i % 2 ? 44 : 22, y, `${i % 2 ? '← ' : ''}${a}`, { color: deep(c), bold: i % 2 === 0 }));
      if (b) p.push(LOOK.soft(378, y, b, { anchor: 'end' }));
    });
    // In memory: a hash table of items, each on a least-recently-used list.
    const y0 = 230;
    p.push(LOOK.ink(12, y0, 'In each server\'s memory', { as: 'title' }), LOOK.ink(12, y0 + 22, 'A hash table: the key says which bucket'));
    for (let i = 0; i < 12; i++) p.push(svg('rect', { x: 12 + i * 31.3, y: y0 + 30, width: 31.3, height: 20, fill: i === 2 ? tint(COL.cache, 0.55) : '#f7fafc', stroke: COL.cache, 'stroke-width': 1.3 }));
    p.push(svg('path', { d: `M${12 + 2.5 * 31.3},${y0 + 40}V${y0 + 66}`, stroke: deep('cache'), 'stroke-width': 1.6 }));
    const items = [['entry:4417', '5 KB'], ['user:88', '300 B'], ['friends:88', '2 KB']];
    items.forEach(([k, v], i) => {
      const x = 12 + i * 131;
      p.push(card(x, y0 + 66, 114, 42, 'cache'), code(x + 8, y0 + 83, k, { color: deep('cache'), bold: true }), LOOK.soft(x + 8, y0 + 100, `${v}, expiry`));
      if (i) p.push(svg('path', { d: `M${x - 17},${y0 + 87}h14m-5,-4l5,4l-5,4`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.6 }));
    });
    p.push(
      LOOK.soft(12, y0 + 125, 'used last'), LOOK.soft(388, y0 + 125, 'used longest ago: evicted first', { anchor: 'end', color: deep('busy') }),
      LOOK.soft(12, y0 + 151, 'No disk, no copies, no talk between servers:'), LOOK.soft(12, y0 + 166, 'the client picks the server by hashing the key.'));
    s.svg.append(...p);
    return { node: s.node };
  },

  'memcached-flow': figure(['ninetynine'], (ctx, t) => {
    let h = 0.9;
    const SCALE = 300;
    const parts: PartSpec[] = [
      { id: 'users', kind: 'client', label: 'Readers', x: 40, y: 66, rps: READS / SCALE, timeoutMs: 5000 },
      { id: 'web', kind: 'server', label: 'Web', x: 196, y: 66, w: 62, servers: 16, serviceMs: 8, policy: { type: 'aside', hit: h } },
      { id: 'cache', kind: 'cache', label: 'memcached', x: 352, y: 66, w: 62, servers: 16, serviceMs: 8 },
      // The database manages DB_CAP real reads a second: DB_CAP / SCALE in the drawing, over 2 servers.
      { id: 'db', kind: 'db', label: 'Database', x: 196, y: 194, w: 62, h: 38, servers: 2, serviceMs: (2 * 1000) / (DB_CAP / SCALE) },
    ];
    // Delays for the drawing only; the times in the readout are worked out, not measured here.
    const links = [
      { from: 'users', to: 'web', ms: 90 },
      { from: 'web', to: 'cache', ms: 90 },
      { from: 'web', to: 'db', ms: 90 },
    ];
    let guessed = false;
    const load = () => cacheAside(READS, h).db / DB_CAP;
    const d = liveDiagram(ctx, { parts, links, seed: 8 }, {
      w: 400, h: 236, lines: 4, warm: 1500,
      names: (p) => (p.id === 'db' ? 'right' : p.id === 'users' ? 'below' : 'above'),
      // Both are pools, not single machines: the client hashes each key to one of the cache servers.
      sub: (p) => (p.id === 'web' || p.id === 'cache' ? `${p.servers} servers` : p.id === 'db' && guessed ? { text: `${Math.round(load() * 100)}% of its capacity`, color: load() > 0.9 ? LIT.busy : LOOK.color.pale } : undefined),
      onFrame: () => {
        if (!guessed) return;
        const c = cacheAside(READS, h);
        d.f.readout.textContent = `Hit rate ${Math.round(h * 1000) / 10}%: the database gets ${Math.round(c.db).toLocaleString('en-US')} of the 20,000 reads a second, ${Math.round((c.db / DB_CAP) * 100)}% of what it can take. Mean read ${c.mean.toFixed(2)} ms (0.5 ms a hit, 10 ms a miss).`;
      },
    });
    const hs = slider('Hit rate', 0, 99.5, 0.5, h * 100, (v) => `${v}%`, (v) => {
      h = v / 100;
      d.sys.part('web').policy = { type: 'aside', hit: h };
      // Time goes by unseen until the database's line suits the new rate.
      d.skip(1200);
      if (h >= 0.99 && t.goal === 'ninetynine') t.done();
    }, 'cache');
    d.f.controls.append(hs.node);
    guessFirst(t, d.f, {
      ask: 'A cache answers 90% of reads. Raise its hit rate to 99%. What happens to the load on the database behind it?',
      options: ['It falls by about a tenth', 'It halves', 'It falls to a tenth'],
      answer: 2,
      sliders: [hs],
      after: () => { guessed = true; },
    });
    return d.f.node;
  }),

  'memcached-race': figure(['delete'], (ctx, t) => {
    const f = LOOK.frame(400, 372, 4);
    const lanes = [
      { id: 'a', label: 'Writer A' },
      { id: 'b', label: 'Writer B' },
      { id: 'db', label: 'Database' },
      { id: 'cache', label: 'Cache server' },
    ];
    const T = 160;
    const view = sequenceView(f.svg, { x: 0, y: 6, w: 400, h: 362, lanes, tMax: T, colors: SEQUENCE });
    let mode: 'set' | 'delete' = 'set';
    let run = cacheRace(mode);
    let now = T;
    const paint = () => {
      view.draw(run.messages, run.marks, now);
      if (now < run.end) f.readout.textContent = mode === 'set'
        ? 'Each writer updates the database, then puts its new value in the cache. A is paused for a moment between the two (a garbage collection, a slow network).'
        : 'Each writer updates the database, then deletes the cache entry. The next read misses and fills the cache from the database.';
      else f.readout.textContent = mode === 'set'
        ? 'The database holds v2 but the cache holds v1, and keeps serving it until it expires or the row changes again.'
        : 'The cache holds v2, the same as the database. Deletes can arrive in either order and still agree.';
      if (now >= run.end && mode === 'delete' && t.goal === 'delete') t.done();
    };
    const ts = slider('Time', 0, T, 0.1, T, (v) => `${Math.round(v)} ms`, (v) => { now = v; paint(); }, 'clock');
    const play = timelinePlayer(ts, ctx, () => ({ ...run, lanes, tMax: T, w: 400, h: 328 }));
    const m = named(pick(['Set on write', 'Delete on write'], 0, (i) => {
      mode = i ? 'delete' : 'set';
      run = cacheRace(mode);
      ts.set(0);
      play.play();
    }), 'Writers:');
    f.controls.append(play.row, m.node);
    paint();
    return f.node;
  }),

};
