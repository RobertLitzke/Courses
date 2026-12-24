// Lesson 3, A shorter link, a billion times: how soon random short codes
// collide (the birthday problem), the API and the one table, and the finished
// design with its read path and write path.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { PACE, TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { liveDiagram, statsLine, type PartSpec } from './diagram';
import { card, code, deep, LIT, LOOK, TONE } from './look';
import { animate, COL, figure, guessFirst, named, pick, reducedMotion, slider, tint, type Task } from './kit';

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

/** A count in words: 2.2 million. */
const words = (n: number) => (n >= 1e15 ? `${Number((n / 1e15).toPrecision(2))} quadrillion` : n >= 1e12 ? `${Number((n / 1e12).toPrecision(2))} trillion` : n >= 1e9 ? `${Number((n / 1e9).toPrecision(2))} billion` : n >= 1e6 ? `${Number((n / 1e6).toPrecision(2))} million` : Number(n.toPrecision(2)).toLocaleString('en-US'));

/** The supply on the board: small enough to see every code. */
const SMALL = 1000;

/** Codes drawn at random from `supply` until one comes up that is already out; that one is the last. */
export function dropCodes(supply: number, seed: number): number[] {
  const rng = makeRng(seed);
  const out: number[] = [];
  const taken = new Set<number>();
  for (;;) {
    const c = Math.floor(rng() * supply);
    out.push(c);
    if (taken.has(c)) return out;
    taken.add(c);
  }
}

export const FIGS = {
  // What the reader should feel: random codes start to clash while the supply
  // is still almost untouched, because each new code can match any of those
  // already out. A supply small enough to see whole, 1,000 codes, is filled at
  // random until two match; earlier runs stay as marks under it. Goal 'guess'.
  'tinyurl-keys': figure(['guess'], (ctx, task) => {
    // Four options once, and the last meant half the supply: that is the third now.
    const t: Task = { ...task, kept: task.kept === 3 ? 2 : task.kept };
    const f = LOOK.frame(400, 340, 5);
    const [ground, g] = [svg('g'), svg('g')];
    const fall = traffic();
    f.svg.append(ground, g, fall.node);
    let len = 7;
    let seed = 7;
    let run = dropCodes(SMALL, seed);
    /** Codes let go so far, and how long this run has gone, s. */
    let clock = -1;
    const past: number[] = [];
    let over = false;
    const [ACROSS, CELL, TOP] = [40, 9.4, 44];
    const seat = (code: number) => [12 + (code % ACROSS) * CELL + CELL / 2, TOP + Math.floor(code / ACROSS) * CELL + CELL / 2] as const;
    const EACH = 0.09;
    const MOUTH = 26;
    const cells = (codes: readonly number[]) => codes.map((c) => { const [x, y] = seat(c); return `M${x - 4.1},${y - 4.1}h8.2v8.2h-8.2z`; }).join('');
    redraw(ground, svg('path', { d: cells(Array.from({ length: SMALL }, (_, i) => i)), fill: '#f7fafc', stroke: tint(TONE.ink, 0.22), 'stroke-width': 0.7 }));
    const landed = () => run.filter((c, i) => clock - i * EACH >= (seat(c)[1] - MOUTH) / PACE).length;
    const paint = () => {
      const down = over ? run.length : landed();
      const [sx, sw, sy] = [12, 376, 310];
      const parts: SVGElement[] = [LOOK.ink(12, 22, 'A small supply: 1,000 codes'), LOOK.ink(388, 22, `${down} handed out`, { anchor: 'end', color: deep('request') }), svg('path', { d: cells(run.slice(0, down)), fill: COL.request })];
      if (over) {
        const [x, y] = seat(run[run.length - 1]);
        parts.push(svg('rect', { x: x - 5.5, y: y - 5.5, width: 11, height: 11, fill: COL.error, stroke: '#ffffff', 'stroke-width': 1.4 }), svg('circle', { cx: x, cy: y, r: 13, fill: 'none', stroke: COL.error, 'stroke-width': 2.2 }),
          svg('rect', { x: x > 320 ? x - 104 : x + 14, y: y - 8, width: 90, height: 16, fill: '#f7fafc' }),
          LOOK.ink(x > 320 ? x - 18 : x + 18, y + 4, 'already taken', { anchor: x > 320 ? 'end' : 'start', color: deep('error'), edge: '#f7fafc' }));
      }
      // Where each run's first clash came, along the whole supply.
      parts.push(LOOK.soft(sx, sy - 12, past.length ? 'first clash in each run' : 'from the first code handed out'), LOOK.soft(388, sy - 12, 'to the last', { anchor: 'end' }), svg('rect', { x: sx, y: sy - 5, width: sw, height: 10, fill: '#f7fafc', stroke: TONE.soft, 'stroke-width': 1 }));
      if (down) parts.push(svg('rect', { x: sx, y: sy - 5, width: (down / SMALL) * sw, height: 10, fill: tint(COL.request, 0.55) }));
      for (const n of past) parts.push(line(sx + (n / SMALL) * sw, sy - 8, sx + (n / SMALL) * sw, sy + 8, COL.error, 2));
      parts.push(LOOK.soft(200, sy + 22, 'half the supply', { anchor: 'middle' }), line(200, sy + 5, 200, sy + 10, TONE.soft, 1.3));
      redraw(g, ...parts);
    };
    const say = () => {
      if (!open()) return;
      const N = keySpace(62, len);
      const half = evenChance(N);
      f.readout.textContent = `${over ? `The first clash came with ${run.length} of 1,000 codes out. ` : ''}Real codes are no different: ${len} characters give ${words(N)}, and a clash is as likely as not once ${words(half)} are out, one code in every ${words(N / half)}.`;
    };
    const end = () => {
      over = true;
      clock = -1;
      past.push(run.length);
      fall.draw([]);
      again.disabled = false;
      paint();
      say();
      if (t.goal === 'guess') t.done();
    };
    const drop = () => {
      over = false;
      run = dropCodes(SMALL, seed++);
      again.disabled = true;
      if (reducedMotion()) return end();
      clock = 0;
      paint();
      say();
    };
    const again = el('button.btn.btn-small', { type: 'button', onclick: drop }, 'Drop codes again') as HTMLButtonElement;
    const size = slider('Length of a real code', 4, 10, 1, len, (v) => `${v} characters`, (v) => { len = v; say(); }, 'data');
    f.controls.append(again, size.node);
    let was = 0;
    animate(f.svg, ctx, (dt) => {
      if (clock < 0) return;
      clock += dt;
      const down = landed();
      if (down >= run.length) return end();
      if (down !== was) { was = down; paint(); }
      fall.draw(run.flatMap((c, i): Mover[] => {
        const gone = (clock - i * EACH) * PACE;
        const [x, y] = seat(c);
        return gone < 0 || MOUTH + gone >= y ? [] : [{ key: i, x, y: MOUTH + gone, angle: 90, color: COL.request, trail: Math.min(TRAIL, gone) }];
      }));
    });
    const open = guessFirst(t, f, {
      ask: 'Codes are handed out at random, with no check whether one is already in use. How much of this supply will be gone when a new link first gets a code that another already has?',
      // The second stays second: a right guess kept from the older question is still right.
      options: ['Nearly all of it', 'Very little of it', 'About half'],
      answer: 1,
      sliders: [size],
      hidden: [again],
      after: drop,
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
