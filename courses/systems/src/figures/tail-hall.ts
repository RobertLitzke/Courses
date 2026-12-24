// Lesson 9, the hall: one query, live, on up to 2,000 machines at night.
// What the reader should be able to work out: a query is done when its last
// machine answers, so a hiccup that is rare on each machine is in nearly every
// query once it waits for a whole hall; and a second copy, sent only for the
// answers that are late, takes nearly all of that back.
// A playground: send a query and watch the hall go dark but for the machines
// it still waits for, tap a machine to make it slow, change how many are
// asked, send second copies, or send 1,000 queries and see their times pile up.
// Goal 'home': half of 1,000 queries on all 2,000 machines home within 50 ms.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, slider as logSlider } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { duration } from 'sysdiagram/numbers';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { big, COL, figure, toggles } from './kit';
import { LIT, LOOK, TONE } from './look';
import { answered, ask, count, HALL, HEDGE, machineAt, placeOf, RACK, SHELVES, SLOW, tally, twin, WIDE, COLS, ROWS, type Query } from './tail-hall-model';
import { HALL_H, hallArt, HOME, lampAt, lamps, leap, mark, OUT, pickAt, project, ROOT, W } from './tail-hall-art';
import { BINS, binOf, DECADE, drawScale, FLOOR, H, T0, timeAt, TOP, X, X0, X1, type Pile } from './tail-hall-scale-art';
import { percentile } from './tail';

const RUN = 1000;
const ease = (v: number) => Math.max(0, Math.min(1, v)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, v)));
const pct = (v: number) => (v > 0.995 && v < 1 ? `${(Math.floor(v * 1000) / 10).toFixed(1)}%` : v < 0.1 ? `${Math.round(v * 1000) / 10}%` : `${Math.round(v * 100)}%`);

export const FIGS = {
  'tail-hall': figure(['home'], (ctx, t) => {
    const rng = makeRng(29);
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let n = 10;
    let hedge = false;
    const sick = new Set<number>();
    let sums = tally();
    let bars = new Float32Array(BINS);
    /** The last thousand sent another way, dashed behind the new ones to compare. */
    let before: (Pile & { p50: number; key: string }) | null = null;
    let q: Query | null = null;
    /** Seconds into the query on screen; null when nothing plays. */
    let s: number | null = null;
    /** Queries of the thousand still to send; how far back a held cursor has pulled the time. */
    let owed = 0;
    let held = false;
    let counted = true;
    let brick = 8;
    let poked: number | null = null;
    let cursor: number | null = null;
    const glow = lamps();
    const hall = hallArt();

    // ---- The query's own clock: out along the streets, then the machines' time, then home ----
    let out = 0;
    /** When each machine's answer is in, on that clock, seconds. */
    const inAt = new Float32Array(HALL);
    const playOf = (ms: number) => out + DECADE * Math.log10(Math.max(T0, ms) / T0);
    const msAt = (sec: number) => T0 * 10 ** ((sec - out) / DECADE);
    const rackOf = (i: number) => Math.floor(i / RACK);
    const homeAt = () => playOf(q!.ms) + HOME[rackOf(q!.last)].long / PACE;

    let homing: [number, number][] = [];
    /** Get a new query's clock ready: how long the way out takes, when each answer is in,
     * and the marks going home, each a rack and when it leaves. A rack's answers go together once its
     * last machine is done, and racks of a street that finish within a moment share one mark. */
    const plan = () => {
      out = Math.max(...OUT.slice(0, Math.ceil(q!.n / RACK)).map((r) => r.long)) / PACE;
      for (let i = 0; i < q!.n; i++) inAt[i] = playOf(q!.t[i]);
      homing = [];
      const streets = new Map<string, [number, number][]>();
      for (let r = 0; r * RACK < q!.n; r++) {
        let done = 0;
        for (let i = r * RACK; i < Math.min(q!.n, (r + 1) * RACK); i++) done = Math.max(done, q!.t[i]);
        const { row, col } = placeOf(r * RACK);
        const key = `${row}${col < COLS / 2}`;
        streets.set(key, [...(streets.get(key) ?? []), [r, playOf(done)]]);
      }
      for (const list of streets.values()) {
        list.sort((a, b) => a[1] - b[1]);
        list.forEach((x, i) => { if (!list[i + 1] || list[i + 1][1] - x[1] > 0.14) homing.push(x); });
      }
    };

    /** How each lamp burns `sec` into the query. Worked out from the time alone, so the reader can pull it back and forth. */
    const light = (sec: number) => {
      const now = msAt(sec);
      glow.blue.fill(0); glow.green.fill(0); glow.amber.fill(0);
      for (let i = 0; i < q!.n; i++) {
        const came = sec - OUT[rackOf(i)].long / PACE;
        if (came < 0) continue;
        const since = sec - inAt[i];
        if (sec < out || since < 0) {
          const late = ease((now - 18) / 22);
          glow.amber[i] = sec < out ? 0 : late;
          glow.blue[i] = (0.8 + 0.6 * Math.exp(-came * 7)) * Math.min(1, came * 12) * (1 - glow.amber[i]) ** 3;
        } else {
          glow.green[i] = 1.1 * Math.exp(-since * 4.5);
          if (i === q!.last && q!.ms >= SLOW) glow.amber[i] = 0.7 * ease(since * 2);
        }
      }
    };
    /** After many queries: each machine as bright as it was often the last to answer. */
    const blame = () => {
      const most = sums.last.reduce((a, b) => Math.max(a, b), 0);
      glow.blue.fill(0); glow.green.fill(0);
      sums.last.forEach((v, i) => (glow.amber[i] = v ? 0.22 + 0.7 * (v / Math.max(2, most)) : 0));
    };

    const art: Stage = stage(W, H, (c) => {
      glow.used = n;
      if (!q && !owed && !sums.times.length) for (let i = 0; i < HALL; i++) glow.blue[i] = i < n ? 0.5 : 0;
      const sending = s !== null && s < out;
      hall.draw(c, glow, owed || sending || s !== null ? 1 : 0.25);
      if (q && s !== null) {
        const racks = Math.ceil(q.n / RACK);
        // One mark goes along each side of each row and is the query to every rack it passes.
        for (let r = 0; r < racks; r++) if (r + 2 >= racks || placeOf((r + 2) * RACK).row !== placeOf(r * RACK).row) {
          const d = s * PACE;
          if (d < OUT[r].long) mark(c, OUT[r], d, 'request');
        }
        for (let i = 0; i < q.n; i++) if (q.copy[i]) {
          const go = s - playOf(HEDGE);
          if (go < 0) continue;
          const back = s - inAt[i];
          const won = q.copy[i] <= q.t[i];
          if (back < 0) leap(c, i, twin(i), Math.min(1, go * 4), LIT.request, 0.85, 1.5);
          else if (back < 0.5 && won) leap(c, i, twin(i), 1, LIT.answer, 0.95 * (1 - back / 0.5), 1.8);
        }
        // The answers on their way home.
        for (const [r, left] of homing) {
          const d = (s - left) * PACE;
          if (d > 0 && d < HOME[r].long) mark(c, HOME[r], d, 'answer', true);
        }
      }
      for (const i of [...sick, ...(cursor === null ? [] : [cursor])]) {
        const [x, y] = lampAt(i);
        c.strokeStyle = sick.has(i) ? LIT.busy : TONE.cream; c.lineWidth = 1.6;
        c.beginPath(); c.arc(x, y, 6, 0, 7); c.stroke();
      }
      drawScale(c, { bars, brick }, sums.times, before, q && s !== null && s > out ? Math.min(q.ms, msAt(s)) : null);
    }, 0.3);

    const f = frame({ drawing: art.node, lines: 4 });
    art.svg.setAttribute('aria-label', 'A data hall of 2,000 machines at night, in four rows of racks seen from above, with a time scale under it.');
    const g = svg('g');
    art.svg.append(g);

    // ---- Words ----
    const edge = 'rgba(8, 12, 24, 0.8)';
    const write = () => {
      const { cream, pale } = LOOK;
      const live = q && s !== null;
      const now = live && s! > out ? Math.min(q!.ms, msAt(s!)) : 0;
      const left = live ? q!.n - answered(q!, now) : 0;
      const list = [...sums.times].sort((a, b) => a - b);
      const many = list.length > 1;
      const slow = list.filter((v) => v >= SLOW).length / Math.max(1, list.length);
      const [head, note, hue] = owed ? [big(list.length), 'queries sent', TONE.cream]
        : live ? [now ? duration(now) : 'Sending', left ? `waiting for ${big(left)} of ${big(q!.n)}` : 'all in', now > 25 && left ? LIT.busy : TONE.cream]
          : q ? [duration(q.ms), 'for the whole query', q.ms >= SLOW ? LIT.busy : LIT.answer]
            : many ? [pct(slow), `of ${big(list.length)} queries took ${SLOW} ms or more`, slow > 0.5 ? LIT.busy : TONE.cream]
              : [big(n), n === 1 ? 'machine to a query' : 'machines to a query', TONE.cream];
      const root = project(ROOT[0], ROOT[1], ROOT[2]);
      const parts: (SVGElement | null)[] = [
        cream(14, 32, head, { as: 'figure', edge, color: hue }), pale(15, 49, note, { edge, color: TONE.cream }),
        cream(root[0] + 29, root[1] + 3, 'Root', { edge }),
        cream(X0, 332, 'One machine', { color: LIT.request }), pale(X0, 346, 'median 7 ms, 99th 150 ms'),
      ];
      if (list.length) parts.push(cream(X1, 332, many ? 'Whole query' : 'This query', { anchor: 'end', color: slow > 0.5 ? LIT.busy : LIT.answer }), pale(X1, 346, many && !owed && list.length >= 20 ? `median ${duration(percentile(list, 0.5))}, 99th ${duration(percentile(list, 0.99))}` : many ? `${big(list.length)} so far` : duration(list[0]), { anchor: 'end' }));
      for (const v of [5, 10, 20, 50, 100, 200, 500, 1000]) parts.push(pale(X(v), 420, v >= 1000 ? '1 s' : `${v}${v === 5 ? ' ms' : ''}`, { anchor: 'middle' }));
      if (before && list.length && Math.abs(X(before.p50) - X(percentile(list, 0.5))) > 60) parts.push(pale(X(before.p50), FLOOR - 12, 'before', { anchor: 'middle', edge }));
      // The one lamp left gets its name.
      const last = live && now > 30 && left === 1 ? q!.t.findIndex((v, i) => i < q!.n && v > now) : !live && q && q.ms >= SLOW ? q.last : null;
      if (last !== null && last >= 0) {
        const [x, y] = lampAt(last);
        const right = x < W / 2;
        parts.push(cream(x + (right ? 13 : -13), y + 4, live ? 'still waiting' : 'the last one', { anchor: right ? 'start' : 'end', edge, color: LIT.busy }));
      }
      redraw(g, ...parts.filter((p): p is SVGElement => !!p));
    };
    const say = () => {
      const many = sums.times.length;
      const each = `${n === 1 ? 'One machine' : `Each of ${big(n)} machines`}`;
      if (poked !== null) {
        const on = sick.has(poked);
        f.readout.textContent = on ? `That machine now takes 150 ms or more every time. ${poked < n ? (hedge ? 'Its second copy goes to the machine facing it across the aisle.' : 'Every query waits for it, however fast the others are.') : `Queries to ${big(n)} machines do not reach it.`}` : 'That machine is as fast as the others again.';
      } else if (owed || s !== null) {
        f.readout.textContent = owed ? 'Queries come one on another. A lamp flares amber where a machine keeps its query waiting.' : `A lamp goes out when its machine has answered, and turns amber if it is late. Hold the time scale to pull the query back and forth.`;
      } else if (many && !q) {
        const slow = sums.times.filter((v) => v >= SLOW).length / many;
        const who = sums.last.reduce((a, b) => a + (b ? 1 : 0), 0);
        const ill = [...sick].filter((i) => i < n);
        const them = ill.length === 1 ? 'the machine' : 'the machines';
        const took = `${pct(slow)} of queries took ${SLOW} ms or more`;
        f.readout.textContent = ill.length && !hedge ? `${took}. Every query waits for ${them} you made slow, however fast the others are.`
          : ill.length ? `${took}, for ${pct(sums.copies / sums.asked)} more requests. ${ill.some((i) => sick.has(twin(i))) ? 'You made both holders of one share slow, so a second copy is no help there.' : `A second copy covers for ${them} you made slow, unless the one holding it is slow as well.`}`
          : hedge
          ? `${pct(slow)} of queries took ${SLOW} ms or more, for ${pct(sums.copies / sums.asked)} more requests.${slow > 0.005 ? ' In those, a machine was slow and the one holding its second copy was slow too, a chance of 1 in 10,000 for each machine.' : ' The second copy overtook nearly every slow answer.'}`
          : `${each} is slow 1 time in 100, yet ${pct(slow)} of queries took ${SLOW} ms or more.${who > 1 ? ` The lamps still lit came last in a query: ${big(who)} different machines.` : ''}`.replace('yet', slow > 0.05 ? 'yet' : 'and');
      } else if (q) {
        const won = q.copies && q.t.some((v, i) => i < q!.n && q!.copy[i] === v && v > 0);
        f.readout.textContent = q.ms < SLOW ? `Every machine answered within ${duration(q.ms)}, so the query did too.${won ? ` ${big(q.copies)} second ${q.copies === 1 ? 'copy' : 'copies'} went out at ${HEDGE} ms, and overtook the slow machines.` : ''}`
          : `${big(answered(q, SLOW))} of ${big(n)} machines had answered by ${SLOW} ms. The query took ${duration(q.ms)}, because it waited for the last one.`;
      } else f.readout.textContent = `Each query goes to ${big(n)} of the hall’s 2,000 machines and waits for ${n === 1 ? 'it' : 'all of them'}. Each machine is slow 1 time in 100. Send a query, or tap a machine to make it slow every time.`;
    };

    // ---- Running ----
    let turning = false;
    const seen = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
    const settle = () => {
      const top = bars.reduce((a, b) => Math.max(a, b), 0);
      brick = Math.min(8, (FLOOR - TOP) / Math.max(1, top));
    };
    const land = (one: Query) => { count(sums, one); bars[binOf(one.ms)]++; settle(); };
    const finish = () => {
      if (q) light(1e3); else blame();
      if (t.goal === 'home' && n === HALL && sums.times.length >= RUN && middle() < SLOW) t.done();
      write(); say(); art.paint();
    };
    const spare = ask(makeRng(1), 1, false, sick);
    /** Send `k` of the thousand at once, each leaving its slow machines a little brighter. */
    const burst = (k: number) => {
      for (; k > 0 && owed > 0; k--, owed--) {
        ask(rng, n, hedge, sick, spare);
        count(sums, spare);
        bars[binOf(spare.ms)]++;
        if (spare.ms >= SLOW) glow.amber[spare.last] = 0.85;
        if (spare.late < 80) for (let i = 0; i < n; i++) if (spare.t[i] >= SLOW) glow.amber[i] = Math.max(glow.amber[i], 0.3);
      }
      settle();
    };
    const run = () => {
      if (turning) return;
      turning = true;
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        if (ctx.closed.aborted || (s === null && !owed)) { turning = false; return; }
        if (seen()) {
          if (owed) {
            for (let i = 0; i < HALL; i++) { glow.amber[i] *= Math.exp(-dt * 5); glow.blue[i] = i < n ? 0.32 : 0; }
            burst(Math.max(1, Math.round(dt * 420)));
            if (!owed) { turning = false; finish(); return; }
          } else {
            if (!held) s! += dt;
            light(s!);
            if (s! >= homeAt()) {
              s = null; turning = false;
              if (!counted) { counted = true; land(q!); }
              finish();
              return;
            }
          }
          write();
          art.paint();
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const middle = () => percentile([...sums.times].sort((a, b) => a - b), 0.5);
    const clear = () => {
      if (sums.times.length >= RUN) before = { bars, brick, p50: middle(), key: sentAs };
      sums = tally(); bars = new Float32Array(BINS); q = null; s = null; owed = 0; counted = true; brick = 8; glow.blue.fill(0); glow.green.fill(0); glow.amber.fill(0);
    };
    /** The setting a thousand was sent with. */
    let sentAs = '';
    const reset = () => { clear(); poked = null; write(); say(); art.paint(); };
    const send = el('button.btn', { type: 'button' }, 'Send a query') as HTMLButtonElement;
    const thousand = el('button.btn.btn-ghost', { type: 'button' }, 'Send 1,000') as HTMLButtonElement;
    send.addEventListener('click', () => {
      // One by one they pile up; a thousand is swept away first.
      if (!q || owed) clear();
      if (!counted) land(q!);
      poked = null;
      q = ask(rng, n, hedge, sick);
      counted = false;
      plan();
      if (calm) { counted = true; land(q); finish(); return; }
      s = 0;
      say();
      run();
    });
    thousand.addEventListener('click', () => {
      clear();
      poked = null;
      owed = RUN;
      sentAs = [n, hedge, ...sick].join();
      if (before?.key === sentAs) before = null;
      if (calm) {
        // A hundred at a time, so the page never stops answering; the picture changes once, at the end.
        const mine = sums;
        const some = () => { if (sums !== mine || ctx.closed.aborted) return; burst(100); if (owed) setTimeout(some, 0); else finish(); };
        some();
        return;
      }
      say();
      run();
    });

    // ---- By hand: tap a machine, or hold the time scale ----
    const poke = (i: number) => {
      if (!sick.delete(i)) sick.add(i);
      clear();
      poked = i;
      write(); say(); art.paint();
    };
    const at = (e: PointerEvent): [number, number] => { const b = art.node.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]; };
    let down: [number, number] | null = null;
    const pull = (x: number) => { s = playOf(Math.min(q!.ms, timeAt(x))); light(s); write(); art.paint(); };
    art.node.style.touchAction = 'pan-y';
    art.node.style.cursor = 'pointer';
    art.node.addEventListener('pointerdown', (e) => {
      const p = at(e);
      if (p[1] > HALL_H) { if (q) { held = true; art.node.setPointerCapture?.(e.pointerId); pull(p[0]); say(); run(); } } else down = p;
    });
    art.node.addEventListener('pointermove', (e) => { if (held && q) pull(at(e)[0]); });
    art.node.addEventListener('pointercancel', () => { held = false; down = null; });
    art.node.addEventListener('pointerup', (e) => {
      if (held) { held = false; if (calm) { s = null; finish(); } return; }
      const p = at(e);
      const i = down && Math.hypot(p[0] - down[0], p[1] - down[1]) < 8 ? pickAt(p[0], p[1]) : null;
      down = null;
      if (i !== null) poke(i);
    });
    art.node.tabIndex = 0;
    art.node.addEventListener('keydown', (e) => {
      const move = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key];
      if (move) {
        const p = placeOf(cursor ?? 0);
        const x = Math.max(0, Math.min(COLS * WIDE - 1, p.col * WIDE + p.slot + (cursor === null ? 0 : move[0])));
        const y = Math.max(0, Math.min(ROWS * SHELVES - 1, p.row * SHELVES + p.shelf + (cursor === null ? 0 : move[1])));
        cursor = machineAt(Math.floor(y / SHELVES), Math.floor(x / WIDE), y % SHELVES, x % WIDE);
        art.paint();
      } else if ((e.key === 'Enter' || e.key === ' ') && cursor !== null) poke(cursor);
      else return;
      e.preventDefault();
    });

    const asked = logSlider('Machines a query waits for', { value: n, min: 1, max: HALL, scale: 'log', show: (v) => big(tidy(v)), onInput: (v) => { n = tidy(v); reset(); }, color: COL.request });
    const copies = toggles([`Second copy after ${HEDGE} ms`], [false], ([on]) => { hedge = on; reset(); });
    f.controls.append(el('div.fig-row', {}, send, thousand), asked.node, copies.node);
    ctx.closed.addEventListener('abort', () => { s = null; owed = 0; hall.close(); }, { once: true });
    write();
    say();
    return f.node;
  }),
};

/** A slider's machines as a round number. */
const tidy = (v: number) => Math.min(HALL, v < 20 ? Math.round(v) : Number(v.toPrecision(2)));
