// Lesson 17, Counting clicks: two charts.
// streams-window: each click at the time it happened and the time it arrived,
// with a count under each minute. What the reader should work out: a click
// above the watermark's line comes after its minute was answered, so either
// the wait is long or the answers are revised. Goal 'complete'.
// streams-sketch: a few hundred shared counters, and the top ten they name.
// The reader should see that an estimate is only ever too high, and that
// wider rows shrink the excess until the top ten is right. Goal 'top10'.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, pick, player, slider, tint, type FigureContext, type Task } from './kit';
import { deep, LOOK, TONE } from './look';
import { cell, clicks, mmss, NOW_MAX, PAGES, sketchReport, VIEWS, WINDOW, windows, zipfCounts } from './streams';

function windowFigure(ctx: FigureContext, t: Task) {
  const f = LOOK.frame(400, 372, 5);
  const cs = clicks();
  let now = 0;
  let wait = 20;
  let revise = false;
  const ax = axes(LOOK, {
    x: 46, y: 32, w: 340, h: 212,
    across: { from: 0, to: 300, marks: [0, 60, 120, 180, 240, 300].map((v) => [v, mmss(v)] as const), name: 'when the click happened' },
    up: { from: 0, to: NOW_MAX, marks: [0, 120, 240, 360, 480, 600].map((v) => [v, mmss(v)] as const), name: 'When it arrived' },
  });
  const wide = ax.X(WINDOW) - ax.X(0);
  const [mark, hand, answers] = [svg('g'), svg('g'), svg('g')];
  // One dot a click, made once: hollow until it arrives.
  const dots = cs.map((c) => svg('circle', { cx: ax.X(c.event), cy: ax.Y(c.arrive), r: 3.6, 'stroke-width': 1.2 }));
  f.svg.append(...ax.ground, ...[0, 2, 4].map((k) => svg('rect', { x: ax.X(k * WINDOW), y: 32, width: wide, height: 212, fill: tint(COL.data, 0.09) })),
    mark, hand, ...dots, LOOK.ink(12, 298, 'The count given for each minute'), answers);
  let said = '';
  const paint = () => {
    const res = windows(cs, now, wait, revise);
    cs.forEach((c, i) => {
      const seen = c.arrive <= now;
      const late = c.arrive > c.event + WINDOW - (c.event % WINDOW) + wait;
      const col = !late ? COL.write : revise ? COL.busy : COL.error;
      dots[i].setAttribute('fill', seen ? col : 'none');
      dots[i].setAttribute('stroke', seen ? '#ffffff' : tint(TONE.ink, 0.4));
    });
    const wm = Math.max(0, now - wait);
    redraw(hand, line(46, ax.Y(now), 386, ax.Y(now), COL.request, 1.6),
      ...(now > 0 ? [svg('path', { d: `M${ax.X(Math.min(300, wm))},${ax.Y(now) - 1} l-5,-9 h10 z`, fill: COL.clock })] : []),
      LOOK.ink(now < 45 ? 384 : 50, ax.Y(now) + (now > 540 ? 16 : -6), `now ${mmss(now)}`, { anchor: now < 45 ? 'end' : 'start', color: deep('request'), edge: '#eef3f7' }));
    const key = JSON.stringify([wait, revise, res]);
    if (key !== said) {
      said = key;
      // Each window answers at the step of this line: its end, and the wait after it.
      const steps = [0, 1, 2, 3, 4].map((k) => { const y = ax.Y((k + 1) * WINDOW + wait); return `${k ? 'L' : 'M'}${ax.X(k * WINDOW)},${y}H${ax.X((k + 1) * WINDOW)}`; }).join('');
      redraw(mark, svg('path', { d: steps, fill: 'none', stroke: COL.clock, 'stroke-width': 2.4 }),
        LOOK.ink(52, ax.Y(2 * WINDOW + wait) - 8, 'answers given', { color: deep('clock'), edge: '#eef3f7' }));
      redraw(answers, ...res.flatMap((r, k) => {
        const x = ax.X(k * WINDOW) + 2;
        const mid = x + wide / 2 - 2;
        const exact = r.firstAt !== null && r.now === r.truth;
        const box = svg('rect', { x, y: 306, width: wide - 4, height: 58, fill: '#f7fafc', 'fill-opacity': 0.8, stroke: r.firstAt === null ? tint(TONE.ink, 0.3) : exact ? COL.answer : COL.error, 'stroke-width': r.firstAt === null ? 1.2 : 2 });
        if (r.firstAt === null) return [box, LOOK.soft(mid, 339, 'waiting', { anchor: 'middle' })];
        return [box,
          LOOK.ink(mid, 325, r.now === r.first ? String(r.first) : `${r.first} → ${r.now}`, { anchor: 'middle', as: 'title', color: deep(exact ? 'answer' : 'error') }),
          LOOK.soft(mid, 341, `of ${r.truth}`, { anchor: 'middle' }),
          ...(r.late ? [LOOK.soft(mid, 357, revise ? `${r.late} added` : `${r.late} dropped`, { anchor: 'middle', color: deep(revise ? 'busy' : 'error') })] : [])];
      }));
    }
    const done = res.filter((r) => r.firstAt !== null);
    const lateAll = done.reduce((s, r) => s + r.late, 0);
    const wrong = done.filter((r) => r.now !== r.truth).length;
    f.readout.textContent = now === 0
      ? `Clicks arrive over ten minutes. Each minute's count is given once the watermark, ${wait} s behind the clock, passes the end of that minute.`
      : `${mmss(now)} by the pipeline's clock; the watermark says every click up to ${mmss(wm)} is in. ${done.length} of 5 minutes answered, each ${wait} s after it ended. ${lateAll} late click${lateAll === 1 ? '' : 's'} ${revise ? 'added in revisions' : 'dropped'}; ${wrong ? `${wrong} answer${wrong === 1 ? '' : 's'} short of the true count.` : 'every answer so far matches the true count.'}`;
    if (t.goal === 'complete' && now >= NOW_MAX && res.every((r) => r.now === r.truth)) t.done();
  };
  const time = slider('Pipeline clock', 0, NOW_MAX, 1, 0, (v) => mmss(v), (v) => {
    now = v;
    paint();
  }, 'clock');
  const play = player(time, ctx, { seconds: 12 });
  const waitS = slider('Watermark waits', 0, 240, 5, wait, (v) => `${v} s`, (v) => {
    wait = v;
    paint();
  }, 'clock');
  const mode = pick(['Late clicks: drop', 'Late clicks: revise the count'], 0, (i) => {
    revise = i === 1;
    paint();
  });
  f.controls.append(mode.node, play.node, time.node, waitS.node);
  paint();
  return f.node;
}


function sketchFigure(t: Task) {
  const f = LOOK.frame(400, 326, 5);
  const g = svg('g');
  f.svg.append(g);
  const counts = zipfCounts(PAGES, VIEWS, 1.1, 5);
  const order = Array.from(counts.keys()).sort((a, b) => counts[b] - counts[a]);
  const rank = new Map(order.map((k, i) => [k, i + 1]));
  let w = 64;
  let d = 2;
  const num = (v: number) => v.toLocaleString('en-US');
  const paint = () => {
    const r = sketchReport(counts, w, d);
    const shown = Math.min(w, 64);
    const cw = 336 / shown;
    const parts: SVGElement[] = [
      LOOK.ink(12, 21, `${d} × ${w} = ${num(w * d)} counters`, { as: 'title', color: deep('data') }),
      LOOK.soft(388, 21, `${num(w * d * 4)} B; exact ${num(PAGES * 12)} B`, { anchor: 'end' }),
    ];
    const max = Math.max(...r.sketch.rows.map((row) => Math.max(...row)));
    for (let row = 0; row < d; row++) {
      const y = 32 + row * 21;
      parts.push(LOOK.soft(12, y + 13, `row ${row + 1}`));
      for (let c = 0; c < shown; c++) parts.push(svg('rect', { x: (52 + c * cw).toFixed(2), y, width: (cw - 0.8).toFixed(2), height: 17, fill: tint(COL.data, 0.08 + 0.85 * Math.sqrt(r.sketch.rows[row][c] / max)) }));
      const col = cell(row, order[0], w);
      if (col < shown) parts.push(svg('rect', { x: 52 + col * cw - 1.4, y: y - 1.4, width: cw + 2, height: 19.8, fill: 'none', stroke: COL.cache, 'stroke-width': 2.4 }));
    }
    const under = 32 + d * 21 + 11;
    parts.push(LOOK.soft(52, under, 'ringed: the busiest page', { color: deep('cache') }));
    if (w > shown) parts.push(LOOK.soft(388, under, `the first 64 of ${num(w)} columns`, { anchor: 'end' }));
    // The top ten the sketch names: what each page really had, and what the sketch adds.
    const top = order.map((k) => ({ k, e: r.sketch.estimate(k) })).sort((a, b) => b.e - a.e).slice(0, 10);
    const [floor, tall] = [290, 84];
    const Y = (v: number) => (v / top[0].e) * tall;
    parts.push(LOOK.ink(12, 180, `The sketch's top ten: ${r.topRight} right`, { color: deep(r.topRight === 10 ? 'answer' : 'error') }),
      svg('rect', { x: 200, y: 171, width: 10, height: 10, fill: COL.answer }), LOOK.soft(214, 180, 'true views'), svg('rect', { x: 288, y: 171, width: 10, height: 10, fill: tint(COL.error, 0.5) }), LOOK.soft(302, 180, 'counted extra'));
    top.forEach(({ k, e }, i) => {
      const x = 14 + i * 37.4;
      const at = rank.get(k)!;
      parts.push(svg('rect', { x, y: floor - Y(counts[k]), width: 28, height: Math.max(0.6, Y(counts[k])), fill: COL.answer }), svg('rect', { x, y: floor - Y(e), width: 28, height: Y(e) - Y(counts[k]), fill: tint(COL.error, 0.5) }),
        LOOK.ink(x + 14, floor + 16, at > 999 ? `${Math.round(at / 1000)}k` : String(at), { anchor: 'middle', color: at > 10 ? deep('error') : TONE.ink }));
    });
    parts.push(line(12, floor, 388, floor, TONE.ink, 1.3), LOOK.soft(12, floor + 31, 'each page\'s true rank'));
    redraw(g, ...parts);
    f.readout.textContent = r.topRight === 10
      ? `With ${(w * d).toLocaleString('en-US')} counters the sketch names the top ten pages correctly. The busiest page had ${num(r.top1.truth)} views and is estimated at ${num(r.top1.est)}. Each counter is shared by about ${Math.round(PAGES / w).toLocaleString('en-US')} pages, and the smallest of an item's counters is the one least crowded by heavy neighbors.`
      : `With ${(w * d).toLocaleString('en-US')} counters, each counter is shared by about ${Math.round(PAGES / w).toLocaleString('en-US')} pages, and the noise pushes rare pages into the top ten: the busiest page had ${num(r.top1.truth)} views and is estimated at ${num(r.top1.est)}. Widen the rows or add a row.`;
    if (t.goal === 'top10' && r.topRight === 10 && w * d <= 2500) t.done();
  };
  const width = slider('Counters a row', { min: 16, max: 2048, scale: 'log', value: w, color: 'data', show: (v) => String(Math.round(v)), onInput: (v) => {
    w = Math.round(v);
    paint();
  } });
  const depth = slider('Rows (hashes)', 1, 5, 1, d, (v) => String(v), (v) => {
    d = v;
    paint();
  }, 'data');
  f.controls.append(width.node, depth.node);
  paint();
  return f.node;
}


export const FIGS = {
  'streams-window': figure(['complete'], (ctx, t) => windowFigure(ctx, t)),
  'streams-sketch': figure(['top10'], (_ctx, t) => sketchFigure(t)),
};
