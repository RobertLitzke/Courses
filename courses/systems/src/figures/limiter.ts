// Lesson D1, Saying no politely: four ways to count requests against a limit
// (fixed window, sliding log, sliding window counter, token bucket), the
// bucket's record in Redis, and a workbench where a noisy tenant floods a
// shared API with and without a limiter.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { liveDiagram } from './diagram';
import { admit, ALGO_NAMES, ALGOS, burstyClient, busiest, LIMIT, LimiterBench, MODES, WINDOW } from './limiter-model';
import { key } from './board-art';
import { COL, figure, guessFirst, named, pick, slider, type ColorKey } from './kit';
import { card, code, deep, LIT, LOOK, TONE } from './look';

export * from './limiter-model';

const say = (n: number) => (n >= 100 ? String(Math.round(n / 10) * 10) : String(Math.round(n)));

export const FIGS = {
  'limiter-windows': figure(['compare'], (_ctx, t) => {
    const f = LOOK.frame(400, 248, 3);
    const g = svg('g');
    f.svg.append(g);
    const times = burstyClient();
    let algo = 0;
    let burst = 20;
    let open = false;
    const X = (s: number) => 14 + (s / 180) * 372;
    const base = 196;
    const perBin = 4.6;
    const paint = () => {
      const ok = admit(ALGOS[algo], times, LIMIT, WINDOW, burst);
      const passed = times.filter((_, i) => ok[i]);
      const worst = busiest(passed);
      const parts: SVGElement[] = [LOOK.ink(12, 17, 'Requests, every 2 seconds')];
      parts.push(...(open ? [...key(12, 36, 'let through', COL.answer), ...key(108, 36, 'turned away', COL.error)] : key(12, 36, 'sent', COL.request)));
      parts.push(svg('rect', { x: 14, y: 48, width: 372, height: base - 48, fill: '#ffffff', opacity: 0.4 }));
      // The busiest minute there was.
      if (open) {
        parts.push(svg('rect', { x: X(worst.from), y: 48, width: X(worst.from + WINDOW) - X(worst.from), height: base - 48, fill: COL.busy, 'fill-opacity': 0.2 }),
          svg('path', { d: `M${X(worst.from)},62v-8H${X(worst.from + WINDOW)}v8`, fill: 'none', stroke: COL.busy, 'stroke-width': 2 }));
        // Beside the bursts, on whichever side has more of the minute.
        const right = worst.from + 30 >= 60;
        const tx = right ? X(worst.from + WINDOW) - 5 : X(worst.from) + 5;
        parts.push(LOOK.ink(tx, 88, String(worst.count), { as: 'figure', anchor: right ? 'end' : 'start', color: deep(worst.count > LIMIT ? 'error' : 'answer') }), LOOK.ink(tx, 104, 'in 60 s', { anchor: right ? 'end' : 'start' }));
      }
      // Where windows start.
      for (const m of [0, 60, 120, 180]) parts.push(line(X(m), 48, X(m), base, COL.clock, 1.3, { 'stroke-dasharray': '5 4' }));
      // Two-second bins: let through stacked under turned away.
      for (let b = 0; b < 90; b++) {
        const inBin = times.map((s, i) => [s, ok[i]] as const).filter(([s]) => s >= b * 2 && s < b * 2 + 2);
        const yes = open ? inBin.filter(([, o]) => o).length : inBin.length;
        const no = inBin.length - yes;
        const x = X(b * 2) + 0.4;
        const w = X(2) - X(0) - 0.8;
        if (yes) parts.push(svg('rect', { x, y: base - yes * perBin, width: w, height: yes * perBin, fill: open ? COL.answer : COL.request }));
        if (no) for (let k = 0; k < no; k++) parts.push(svg('rect', { x: x + 0.4, y: base - (yes + k + 1) * perBin + 0.8, width: w - 0.8, height: perBin - 1.4, fill: 'none', stroke: COL.error, 'stroke-width': 0.9 }));
      }
      parts.push(line(14, base, 386, base, TONE.ink, 1.3));
      for (const m of [0, 60, 120, 180]) parts.push(LOOK.soft(X(m), base + 17, m ? `${m / 60} min` : '0', { anchor: m === 0 ? 'start' : m === 180 ? 'end' : 'middle' }));
      parts.push(LOOK.ink(12, base + 41, 'Limit: 100 a minute'), LOOK.soft(134, base + 41, open ? `${ALGO_NAMES[algo].toLowerCase()}${ALGOS[algo] === 'bucket' ? `, ${burst} tokens at most` : ''}` : 'counted from the start of each minute'));
      redraw(g, ...parts);
      if (open) {
        const total = passed.length;
        f.readout.textContent = `${ALGO_NAMES[algo]}: ${total} of ${times.length} let through in three minutes; the busiest 60 seconds held ${worst.count}, against a limit of ${LIMIT}.`;
        if (algo !== 0) t.done();
      }
    };
    const chips = named(pick(ALGO_NAMES, 0, (i) => { algo = i; bucketOnly(); paint(); }), 'Count by:');
    const size = slider('Bucket size', 5, 100, 5, 20, (v) => `${v} tokens`, (v) => { burst = v; paint(); }, 'busy');
    /** The bucket's size is only asked for when there is a bucket. */
    const bucketOnly = () => { size.node.style.display = ALGOS[algo] === 'bucket' ? '' : 'none'; };
    bucketOnly();
    f.controls.append(chips.node, size.node);
    guessFirst(t, f, {
      ask: 'Limit: 100 a minute, counted in windows that start on the minute. At most, how many requests can one client get through in some 60 seconds?',
      options: ['100', 'About 150', 'Nearly 200', 'No limit at all'],
      answer: 2,
      sliders: [size],
      hidden: [chips.node],
      after: () => { open = true; paint(); },
    });
    paint();
    return f.node;
  }),

  'limiter-record': () => {
    const s = LOOK.still(400, 440);
    const p: SVGElement[] = [
      LOOK.ink(12, 20, 'In Redis, one hash per key', { as: 'title', color: deep('cache') }),
      card(12, 28, 376, 78, 'cache'),
    ];
    const rows: [string, string][] = [['key', 'rl:{api key}:{route}'], ['tokens', '37.5'], ['ts', '1731150000.250']];
    rows.forEach(([a, b], i) => p.push(code(22, 46 + i * 17, a, { bold: true, color: deep('cache') }), code(86, 46 + i * 17, b)));
    p.push(LOOK.soft(202, 80, 'in seconds'), code(22, 97, 'TTL', { bold: true, color: deep('cache') }), LOOK.soft(86, 97, 'a few minutes, renewed on use'));
    p.push(LOOK.soft(12, 123, 'About 100 bytes with overhead: a million keys, 100 MB.'));
    // The five steps, all in one box: nothing else can run between them.
    p.push(LOOK.ink(12, 154, 'One Lua script, run whole by Redis', { as: 'title' }), card(12, 162, 376, 124));
    const steps: [string, ColorKey][] = [
      ['Read tokens and ts for the key.', 'request'],
      ['Add (now − ts) × rate tokens, up to the bucket size.', 'clock'],
      ['If there is at least one token, take it: answer yes.', 'answer'],
      ['Else answer no, and how long until the next token.', 'error'],
      ['Write tokens and ts back.', 'write'],
    ];
    p.push(line(30, 176, 30, 272, TONE.soft, 1.3));
    steps.forEach(([text, hue], i) => {
      const y = 180 + i * 23;
      p.push(svg('circle', { cx: 30, cy: y - 4, r: 9, fill: COL[hue], stroke: '#ffffff', 'stroke-width': 1.3 }), LOOK.ink(30, y + 0.5, String(i + 1), { anchor: 'middle', color: '#ffffff' }), LOOK.soft(48, y, text, { color: TONE.ink }));
    });
    p.push(LOOK.soft(12, 303, 'Two round trips become one, and no other request can'), LOOK.soft(12, 318, 'slip in between the read and the write.'));
    p.push(LOOK.ink(12, 350, 'What a refused client gets', { as: 'title', color: deep('error') }), card(12, 358, 376, 66, 'error'),
      code(22, 377, 'HTTP/1.1 429 Too Many Requests', { bold: true, color: deep('error') }), code(22, 395, 'Retry-After: 1'), code(22, 413, 'RateLimit-Remaining: 0'));
    s.svg.append(...p);
    return { node: s.node };
  },

  'limiter-bench': figure(['shield'], (ctx, t) => {
    const b = new LimiterBench();
    let busyEma = 0;
    const d = liveDiagram(ctx, b.spec(), {
      w: 400, h: 274, tap: 'parts', lines: 5, warm: 1500, countOver: true, fixed: ['A', 'B', 'lb', 'db'],
      names: (p) => (p.id === 'api' || p.id === 'A' || p.id === 'g1' ? 'above' : 'below'),
      sub: (p) => (p.id === 'api' ? { text: `${Math.round(busyEma * 100)}% busy`, color: busyEma > 0.9 ? LIT.busy : TONE.pale } : undefined),
      mark: (w) => (w.what === 'request' ? (w.key === 0 ? LIT.request : TONE.cream) : b.isRefusal(w) ? LIT.error : undefined),
      onBuild: (sys) => { b.wire(sys); },
      onFrame: (sys) => {
        const s = b.summary(1500);
        const api = sys.part('api');
        busyEma += ((api.up ? api.busy / api.servers : 0) - busyEma) * 0.05;
        const lines = [
          `Tenant B (40 a second): ${Number.isFinite(s.bP99) ? `99th percentile ${Math.round(s.bP99)} ms` : 'no answers yet'}, ${Math.round(s.bBad * 100)}% failed or refused.`,
          `Tenant A (${b.aRate} a second): ${say(s.aOk)} a second served, ${say(s.aLimited)} refused with 429, ${say(s.aFailed)} failed.`,
          b.mode === 2
            ? `Redis is ${sys.part('redis').up ? 'up' : `down, failing ${b.failOpen ? 'open: no limits' : 'closed: everyone refused'}`}.`
            : b.mode === 0 ? 'Nothing stops tenant A.' : 'Each gateway allows half of each tenant\'s limit.',
        ];
        d.f.readout.textContent = lines.join('\n');
      },
    });
    d.f.readout.style.whiteSpace = 'pre-line';
    const rebuild = () => d.rebuild(b.spec());
    const goal = () => {
      if (b.mode !== 0 && b.aRate >= 300) t.done();
    };
    const modes = named(pick(MODES, 0, (i) => { b.mode = i; rebuild(); goal(); }), 'Limiter:');
    const fail = named(pick(['Fail open', 'Fail closed'], 0, (i) => { b.failOpen = i === 0; if (b.mode === 2) rebuild(); }), 'If Redis is down:');
    const rate = slider('Tenant A sends', 20, 600, 10, b.aRate, (v) => `${v} a second`, (v) => { b.aRate = v; d.sys.setRate('A', v); d.skip(1200); goal(); }, 'request');
    d.f.controls.append(modes.node, fail.node, rate.node);
    return d.f.node;
  }),
};
