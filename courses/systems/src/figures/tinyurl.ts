// Lesson 3, A shorter link, a billion times: how soon random short codes
// collide (the birthday problem), the API and the one table, and the finished
// design with its read path and write path.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { liveDiagram, statsLine, type PartSpec } from './diagram';
import { card, code, deep, LIT, LOOK } from './look';
import { COL, figure, guessFirst, named, pick, slider, tint } from './kit';

/** How many codes `len` characters from an alphabet of `alpha` symbols can make. */
export const keySpace = (alpha: number, len: number) => Math.pow(alpha, len);

/** The chance that `n` codes drawn at random from `space` include at least one pair that are the same. */
export const collisionChance = (n: number, space: number) => 1 - Math.exp(-(n * (n - 1)) / (2 * space));

/** How many random codes give an even chance of a collision: about 1.18 √space. */
export const evenChance = (space: number) => Math.sqrt(2 * space * Math.LN2);

/** Expected number of pairs that collide among `n` random codes. */
export const expectedPairs = (n: number, space: number) => (n * (n - 1)) / (2 * space);

/** The service's numbers, worked from 100 million new links a month. */
export function shortenerEstimate(newPerMonth = 100e6, readsPerWrite = 100, bytesPerRow = 500, years = 5) {
  const writes = newPerMonth / (30 * 86_400);
  const reads = writes * readsPerWrite;
  const rows = newPerMonth * 12 * years;
  return { writes, reads, rows, bytes: rows * bytesPerRow };
}

const say = (n: number) => (n >= 1e12 ? `${Number((n / 1e12).toPrecision(2))} trillion` : n >= 1e9 ? `${Number((n / 1e9).toPrecision(2))} billion` : n >= 1e6 ? `${Number((n / 1e6).toPrecision(2))} million` : n >= 1e3 ? `${Number((n / 1e3).toPrecision(2))} thousand` : `${Math.round(n)}`);

const ALPHABETS = [10, 36, 62] as const;

export const FIGS = {
  'tinyurl-keys': figure(['guess'], (_ctx, t) => {
    const f = LOOK.frame(400, 262, 5);
    const g = svg('g');
    f.svg.append(g);
    let alpha = 62;
    let len = 7;
    let links = 6e9;
    let grown = 0;
    const ax = axes(LOOK, {
      x: 44, y: 34, w: 340, h: 176,
      across: { from: 3, to: 13, marks: [3, 5, 7, 9, 11, 13].map((v) => [v, ['1,000', '100,000', '10 million', '1 billion', '100 billion', ''][(v - 3) / 2]] as const), name: 'codes handed out at random' },
      up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']], name: 'Chance that any two match' },
    });
    const paint = () => {
      const N = keySpace(alpha, len);
      const half = evenChance(N);
      const lx = Math.log10(links);
      const parts: SVGElement[] = [...ax.ground, line(ax.X(3), ax.Y(0.5), ax.X(13), ax.Y(0.5), COL.busy, 1.3, { 'stroke-dasharray': '5 4' })];
      if (open()) {
        const curve = Array.from({ length: 1 + Math.round(400 * grown) }, (_, i) => [3 + i * 0.025, collisionChance(10 ** (3 + i * 0.025), N)] as const);
        const hx = Math.log10(half);
        const late = hx > 8;
        const here = collisionChance(links, N);
        const pairs = expectedPairs(links, N);
        const side = lx > 8 ? 'end' : 'start';
        parts.push(ax.curve(curve, COL.error, 2.6));
        if (grown === 1) parts.push(
          line(ax.X(hx), ax.Y(0.5), ax.X(hx), ax.Y(0), COL.error, 1.3, { 'stroke-dasharray': '4 3' }), ax.dot(hx, 0.5, COL.error),
          line(ax.X(lx), ax.Y(0), ax.X(lx), ax.Y(1), COL.request, 1.6), ax.dot(lx, here, COL.request),
          LOOK.ink(ax.X(hx) + (late ? -8 : 9), ax.Y(0.5) + (late ? -7 : 16), `even at ${say(half)}`, { anchor: late ? 'end' : 'start', color: deep('error'), edge: '#eef3f7' }),
          LOOK.ink(ax.X(lx) + (side === 'end' ? -7 : 7), ax.Y(0) - 8, `${say(links)} links`, { anchor: side, color: deep('request'), edge: '#eef3f7' }));
        f.readout.textContent = `${alpha}^${len} = ${say(N)} codes. Drawn at random, the chance that any two match reaches 50% after ${say(half)}. At ${say(links)} links: ${Math.round(here * 1000) / 10}% chance of at least one repeat, about ${pairs < 1 ? Number(pairs.toPrecision(1)) : say(pairs)} repeats expected.`;
      }
      redraw(g, ...parts);
    };
    const reveal = glide((k) => { grown = k; paint(); }, 1);
    const ab = named(pick(ALPHABETS.map((a) => (a === 10 ? '0–9' : a === 36 ? 'a–z 0–9' : 'a–z A–Z 0–9')), 2, (i) => { alpha = ALPHABETS[i]; paint(); }), 'Symbols:');
    const ls = slider('Code length', 4, 10, 1, len, (v) => `${v} characters`, (v) => { len = v; paint(); }, 'data');
    const ns = slider('Links handed out', { min: 1e3, max: 1e13, value: links, scale: 'log', show: say, onInput: (v) => { links = v; paint(); }, color: 'request' });
    f.controls.append(ab.node, ls.node, ns.node);
    const open = guessFirst(t, f, {
      ask: 'Seven characters from 62 symbols make 3.5 trillion codes. If each new link gets a code at random, after how many links is there an even chance that any two of them share a code?',
      options: ['About 2,000', 'About 2 million', 'About 2 billion', 'About 1.7 trillion'],
      answer: 1,
      sliders: [ls, ns],
      hidden: [ab.node],
      after: () => {
        reveal();
        if (t.goal === 'guess') t.done();
      },
    });
    paint();
    return f.node;
  }),

  'tinyurl-api': () => {
    const s = LOOK.still(400, 372);
    const p: SVGElement[] = [
      card(12, 28, 376, 78, 'write'), LOOK.ink(12, 20, 'Create', { as: 'title' }),
      code(22, 48, 'POST /links', { color: deep('write'), bold: true }),
      code(22, 66, '{"url": "https://example.org/a/long/path"}', { color: deep('write') }),
      code(22, 94, '← 201 Created  {"code": "aZ3kQ9x"}', { color: deep('answer') }),
      card(12, 138, 376, 78, 'request'), LOOK.ink(12, 130, 'Redirect', { as: 'title' }),
      code(22, 158, 'GET /aZ3kQ9x', { color: deep('request'), bold: true }),
      code(22, 186, '← 301 Moved Permanently', { color: deep('answer') }),
      code(22, 204, '  Location: https://example.org/a/long/path', { color: deep('answer') }),
      card(12, 262, 376, 86, 'data'),
      LOOK.ink(12, 238, 'Table links', { as: 'title' }), LOOK.soft(12, 255, 'one row per code, read by its primary key'),
    ];
    const rows: [string, string, string][] = [
      ['code', 'CHAR(7), primary key', '7 B'],
      ['url', 'TEXT', 'about 200 B'],
      ['owner', 'BIGINT, may be empty', '8 B'],
      ['created', 'TIMESTAMP', '8 B'],
      ['expires', 'TIMESTAMP, may be empty', '8 B'],
    ];
    p.push(svg('rect', { x: 12, y: 262, width: 376, height: 18, fill: tint(COL.data, 0.2) }));
    rows.forEach(([a, b, c], i) => {
      const y = 275 + i * 16.5;
      p.push(code(22, y, a, { bold: true, color: i ? undefined : deep('data') }), code(92, y, b), LOOK.soft(378, y, c, { anchor: 'end' }));
    });
    p.push(LOOK.soft(12, 365, 'With the index and overhead, call it 500 B a row.'));
    s.svg.append(...p);
    return { node: s.node };
  },

  'tinyurl-flow': figure(['both'], (ctx, t) => {
    let mode = 0;
    const apps = [0, 1, 2];
    const ROWS = [62, 142, 222];
    const common = (): PartSpec[] => [
      { id: 'lb', kind: 'lb', label: 'Balancer', x: 118, y: ROWS[1], health: true, servers: 8 },
      ...apps.map((i): PartSpec => ({ id: `a${i}`, kind: 'server', label: `App ${i + 1}`, x: 218, y: ROWS[i], serviceMs: 3, servers: 4 })),
      { id: 'db', kind: 'db', label: 'Database', x: 350, y: ROWS[2], h: 34, serviceMs: 4, servers: 4 },
      { id: 'keys', kind: 'service', label: 'Key ranges', x: 350, y: ROWS[0], serviceMs: 2 },
    ];
    const cache = { id: 'cache', kind: 'cache', label: 'Cache', x: 350, y: ROWS[1], policy: { type: 'cache', hit: 0.9 }, serviceMs: 0.5, servers: 4 } as const;
    const reads = () => ({
      parts: [
        { id: 'users', kind: 'client', label: 'Readers', x: 32, y: ROWS[1], rps: 200, keys: 5000, skew: 1.1 } as PartSpec,
        ...common().map((p) => (p.id.startsWith('a') ? { ...p, policy: { type: 'spread' as const } } : p)),
        cache,
      ],
      links: [
        { from: 'users', to: 'lb', ms: 25 },
        ...apps.map((i) => ({ from: 'lb', to: `a${i}`, ms: 14 })),
        ...apps.map((i) => ({ from: `a${i}`, to: 'cache', ms: 14 })),
        { from: 'cache', to: 'db', ms: 14 },
      ],
      seed: 4,
    });
    const writes = () => ({
      parts: [
        { id: 'users', kind: 'client', label: 'Writers', x: 32, y: ROWS[1], rps: 120 } as PartSpec,
        ...common().map((p) => (p.id.startsWith('a') ? { ...p, policy: { type: 'hash' as const, ring: (k: number) => (k % 20 === 0 ? 'keys' : 'db') } } : p)),
        { ...cache, policy: { type: 'serve' as const } },
      ],
      links: [
        { from: 'users', to: 'lb', ms: 25 },
        ...apps.map((i) => ({ from: 'lb', to: `a${i}`, ms: 14 })),
        ...apps.map((i) => ({ from: `a${i}`, to: 'db', ms: 14 })),
        ...apps.map((i) => ({ from: `a${i}`, to: 'keys', ms: 14 })),
      ],
      seed: 5,
    });
    const d = liveDiagram(ctx, reads(), {
      w: 400, h: 276, lines: 5, warm: 3200, tap: 'parts', fixed: ['users'],
      names: (p) => (p.id === 'keys' || (p.id === 'cache' && mode === 0) ? 'above' : 'below'),
      sub: (p) => (p.id === (mode ? 'cache' : 'keys') ? 'not used here' : undefined),
      mark: (w) => (mode === 1 && w.what === 'request' ? LIT.write : undefined),
      onFrame: (sys) => {
        const lead = mode === 0
          ? 'Redirects: the cache answers nine in ten, so the database sees a tenth of the reads.'
          : 'New links: each app server takes codes from a block it holds and asks for a new block when it runs out.';
        d.f.readout.textContent = `${lead} ${statsLine(sys.stats(3000))}`;
      },
    });
    const m = named(pick(['Redirects', 'New links'], 0, (i) => {
      mode = i;
      d.rebuild(i ? writes() : reads());
      if (i === 1 && t.goal === 'both') t.done();
    }), 'Show:');
    d.f.controls.append(m.node);
    return d.f.node;
  }),
};
