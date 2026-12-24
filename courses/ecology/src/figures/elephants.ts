// Lesson 2, Why aren't we knee-deep in elephants?: Darwin's elephant sum,
// stock and flow, the brake on growth, and mark and recapture.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { block, chart, deep, key, path, rule } from './chart';
import { big, button, COL, count, figure, guessFirst, pick, player, sig, slider } from './kit';
import { LIT, LOOK } from './look';
import { row, shape } from './shapes';

const W = 400;

// ---- Darwin's elephants ----------------------------------------------------------------

/**
 * Elephants descended from one pair, year by year: females by age, each
 * having `young` calves (half of them female) evenly spaced from `first` until
 * age 90 (Darwin's six come every ten years, at 30, 40 and so on to 80), and every elephant living to 100. Counts both sexes.
 */
export function elephants(first: number, young: number, years: number): number[] {
  const life = 100;
  const last = 90;
  const f = new Array<number>(life).fill(0);
  f[30] = 1;
  const ages = Array.from({ length: young }, (_, i) => Math.round(first + (i * (last - first)) / young));
  const out: number[] = [];
  for (let t = 0; t <= years; t++) {
    out.push(2 * f.reduce((a, b) => a + b, 0));
    let born = 0;
    for (const a of ages) born += f[a] * 0.5;
    for (let k = life - 1; k > 0; k--) f[k] = f[k - 1];
    f[0] = born;
  }
  return out;
}

/**
 * What the reader should be able to work out: a steady doubling, however slow,
 * ends in numbers no ground can hold. The hill gives the shape, and a row of
 * elephants counts the herd, each standing for a round number of them.
 */
export const darwinFigure = figure(['run'], (ctx, t) => {
  const f = LOOK.frame(W, 268, 3);
  const g = svg('g');
  f.svg.append(g);
  let first = 30;
  let young = 6;
  let year = 0;
  let logScale = false;
  const paint = () => {
    const { ink, soft } = LOOK;
    const runs = elephants(first, young, 750);
    const now = runs[year];
    const top = Math.max(10, ...runs.slice(0, year + 1));
    const ten = 10 ** Math.floor(Math.log10(top * 1.05));
    const ymax = logScale ? 1e12 : ten * ([1, 2, 4, 10].find((k) => k * ten >= top * 1.05) ?? 10);
    const tick = (v: number): [number, string] => [v, v >= 1e12 ? '1 trillion' : v >= 1e9 ? `${sig(v / 1e9)} billion` : v >= 1e6 ? `${sig(v / 1e6)} million` : big(v)];
    const a = chart({
      x: 72, y: 32, w: 312, h: 150,
      across: { from: 0, to: 750, marks: [0, 250, 500, 750], name: 'years after the first pair' },
      up: { from: logScale ? 1 : 0, to: ymax, marks: (logScale ? [1, 1e3, 1e6, 1e9, 1e12] : [0, ymax / 2, ymax]).map(tick), name: 'Elephants alive', log: logScale },
    });
    const pts = runs.slice(0, year + 1).map((v, i) => [i, logScale ? Math.max(1, v) : v] as const);
    const right = a.X(year) > 240;
    // Each one drawn stands for a round number: from four to ten of them make the herd.
    const tens = 10 ** Math.floor(Math.log10(now));
    const each = now < 10 ? 1 : now / tens < 2 ? tens / 5 : now / tens < 5 ? tens / 2 : tens;
    const at = Math.min(a.Y(Math.max(logScale ? 1 : 0, now)), 180);
    redraw(g,
      ...a.ground,
      ...a.ridge(pts, COL.prey),
      a.dot(year, Math.max(logScale ? 1 : 0, now), COL.prey),
      ink(a.X(year) + (right ? -10 : 10), Math.max(46, at - 8), count(now), { anchor: right ? 'end' : 'start' }),
      ...row('elephant', 12, 254, now, each, 23, 25, COL.prey),
      soft(392, 251, `each = ${count(each)}`, { anchor: 'end' }),
    );
    if (!open()) return;
    const back = Math.min(year, 100);
    const ratio = back ? runs[year] / runs[year - back] : 1;
    const doubling = ratio > 1.0001 ? (back * Math.LN2) / Math.log(ratio) : Infinity;
    f.readout.textContent = year === 0
      ? 'One pair. Press Play, or drag the years.'
      : young <= 2
        ? `Year ${year}: ${count(now)} elephants. With two young each, every elephant just replaces itself and the herd stays the same.`
        : `Year ${year}: ${count(now)} elephants. ${doubling < 1000 ? `The herd now doubles about every ${Math.round(doubling)} years, whatever its size.` : ''}`;
    if (year >= 750) t.done();
  };
  const years = slider('Year', 0, 750, 5, 0, (v) => `${v}`, (v) => { year = v; paint(); }, 'prey');
  const play = player(years, ctx, { seconds: 10 });
  const age = slider('First calf at age', 10, 40, 1, first, (v) => `${v}`, (v) => { first = v; paint(); }, 'births');
  const calves = slider('Calves per female', 2, 12, 1, young, (v) => `${v}`, (v) => { young = v; paint(); }, 'births');
  const scale = pick(['Ordinary scale', 'Scale of tens'], 0, (i) => { logScale = i === 1; paint(); });
  f.controls.append(play.node, years.node, age.node, calves.node, scale.node);
  const open = guessFirst(t, f, {
    ask: 'Darwin’s elephants: each female has six calves between thirty and ninety, and lives to a hundred. After 750 years, about how many elephants come from one pair?',
    options: ['A few hundred', 'A few thousand', 'Millions'],
    answer: 2,
    reveal: 'done',
    sliders: [years, age, calves],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Stock and flow: a bathtub ---------------------------------------------------------

/**
 * What the reader should be able to work out: a stock rises while more flows
 * in than out, holds when the two match, and compounds when both are shares of
 * what is already there. Each stream is as wide as its flow.
 */
export const bathtubFigure = figure(['steady'], (ctx, t) => {
  const f = LOOK.frame(W, 252, 3);
  const g = svg('g');
  f.svg.append(g);
  let tied = false;
  let inflow = 30;
  let outflow = 20;
  let year = 0;
  const START = 100;
  /** The level each year: fixed taps add the same each year; tied taps a share of what is there. */
  const levels = () => {
    const out = [START];
    let n = START;
    for (let y = 1; y <= 50; y++) {
      n = tied ? n * (1 + (inflow - outflow) / 100) : n + inflow - outflow;
      n = Math.max(0, n);
      out.push(n);
    }
    return out;
  };
  const paint = () => {
    const lv = levels();
    const now = lv[year];
    const { ink, soft } = LOOK;
    const a = chart({ x: 214, y: 42, w: 172, h: 150, across: { from: 0, to: 50, marks: [0, 25, 50], name: 'years' }, up: { from: 0, to: 1000, marks: [0, 500, 1000], name: 'Animals' } });
    // The tub.
    const [tx, ty, tw, th] = [22, 60, 112, 132];
    const fill = Math.min(1, now / 1000) * th;
    const inW = tied ? (inflow / 100) * now : inflow;
    const outW = tied ? (outflow / 100) * now : outflow;
    const wide = (v: number) => (v ? 1.2 + (v * fit) / 6 : 0);
    // Past the widest pipe both streams shrink alike, so their widths still compare.
    const most = Math.max(inW, outW);
    const fit = Math.min(1, 95 / Math.max(1, most));
    const level = ty + th - fill;
    const inX = tx + 24;
    const drain = Math.max(3, wide(outW));
    redraw(g,
      block(tx, level, tw, fill, COL.water, { opacity: 0.42 }),
      rule(tx, level, tx + tw, level, COL.water, 2.4),
      block(inX - wide(inW) / 2, 38, wide(inW), Math.max(0, ty + th - 38), COL.births, { opacity: 0.85 }),
      path(`M6,30 H${inX + 6} q5,0 5,5 v5 h-22 v-3 H6 Z`, LOOK.color.ink),
      // The drain leaves by the right side and falls.
      path(`M${tx + tw - 2},${ty + th - 6 - drain / 2} H${tx + tw + 14} q8,0 8,8 V226`, 'none', { stroke: COL.deaths, 'stroke-width': wide(outW), 'stroke-opacity': 0.85 }),
      path(`M${tx},${ty - 6} V${ty + th} H${tx + tw} V${ty + th - 4} M${tx + tw},${ty + th - 12 - drain} V${ty - 6}`, 'none', { stroke: LOOK.color.ink, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      soft(6, 20, `births: ${sig(inW, 2)} a year`, { color: deep(COL.births) }),
      soft(6, 218, `deaths: ${sig(outW, 2)} a year`, { color: deep(COL.deaths) }),
      ink(tx + tw - 8, level - 8, big(now), { anchor: 'end' }),
      ...a.ground,
      ...a.ridge(lv.slice(0, year + 1).map((v, i) => [i, v] as const).filter((p) => p[1] <= 1000), COL.water),
      ...(now > 1000 ? [soft(383, 56, 'off the top', { anchor: 'end' })] : [a.dot(year, now, COL.water)]),
    );
    const net = inW - outW;
    f.readout.textContent = year === 0
      ? (tied ? 'Now the taps are tied to the level: births and deaths are a share of the animals there. Press Play.' : 'Births flow in at the top, deaths drain out at the bottom. Press Play.')
      : `Year ${year}: ${big(now)} animals. ${Math.abs(net) < 0.01 * Math.max(1, now) ? 'In equals out, so the level holds.' : net > 0 ? `More flows in than out, so the level rises${tied ? ', and faster as it rises: compounding.' : ' by the same amount each year.'}` : 'More drains out than flows in, so the level falls.'}`;
    if (tied && year >= 50 && Math.abs(lv[50] - START) < 5) t.done();
  };
  const years = slider('Year', 0, 50, 1, 0, (v) => `${v}`, (v) => { year = v; paint(); }, 'water');
  const play = player(years, ctx, { seconds: 6 });
  const unit = () => (tied ? '% a year' : ' a year');
  const ins = slider('Births', 0, 40, 1, inflow, (v) => `${v}${unit()}`, (v) => { inflow = v; paint(); }, 'births');
  const outs = slider('Deaths', 0, 40, 1, outflow, (v) => `${v}${unit()}`, (v) => { outflow = v; paint(); }, 'deaths');
  const mode = pick(['Taps fixed', 'Taps tied to the level'], 0, (i) => {
    tied = i === 1;
    ins.set(inflow);
    outs.set(outflow);
    years.set(0);
  });
  f.controls.append(mode.node, play.node, years.node, ins.node, outs.node);
  paint();
  return f.node;
});

// ---- The brake: Carlson's yeast --------------------------------------------------------

/** Carlson's yeast in a flask of wort (1913), hour by hour, as Pearl reprinted it: amount of yeast. */
export const CARLSON = [9.6, 18.3, 29.0, 47.2, 71.1, 119.1, 174.6, 257.3, 350.7, 441.0, 513.3, 559.7, 594.8, 629.4, 640.8, 651.1, 655.9, 659.6, 661.8];

/** The logistic curve from n0: growth r per hour when uncrowded, ceiling k. */
export const logistic = (r: number, k: number, n0: number, h: number) => k / (1 + ((k - n0) / n0) * Math.exp(-r * h));

/**
 * What the reader should be able to work out: the same few numbers set both
 * pictures. Where net growth crosses zero on the left is the level the curve
 * settles at on the right, and Carlson's counts test them.
 */
export const brakeFigure = figure(['fit'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let r = 0.8;
  let k = 900;
  let brake = true;
  const paint = () => {
    const { ink, soft } = LOOK;
    const flow = chart({ x: 40, y: 46, w: 140, h: 146, across: { from: 0, to: 1000, marks: [0, 500, 1000], name: 'yeast now' }, up: { from: -60, to: 220, marks: [0, 100, 200] } });
    const time = chart({ x: 246, y: 46, w: 140, h: 146, across: { from: 0, to: 18, marks: [0, 6, 12, 18], name: 'hours' }, up: { from: 0, to: 1000, marks: [0, 500, 1000] } });
    const net = (n: number) => (brake ? r * n * (1 - n / k) : r * n);
    const curve = Array.from({ length: 101 }, (_, i) => [i * 10, net(i * 10)] as const).filter((p) => p[1] <= 220 && p[1] >= -60);
    const run = Array.from({ length: 73 }, (_, i) => [i / 4, brake ? logistic(r, k, CARLSON[0], i / 4) : CARLSON[0] * Math.exp((r * i) / 4)] as const).filter((p) => p[1] <= 1000);
    const err = Math.sqrt(CARLSON.reduce((s, v, h) => s + (v - (brake ? logistic(r, k, CARLSON[0], h) : CARLSON[0] * Math.exp(r * h))) ** 2, 0) / CARLSON.length);
    const above = curve.filter((p) => p[1] >= 0);
    redraw(g,
      ink(40, 20, 'Net growth an hour', { color: deep(COL.births) }),
      soft(40, 35, 'births minus deaths'),
      ...flow.ground,
      flow.between(above, above.map(([n]) => [n, 0] as const), COL.births, 0.2),
      rule(flow.X(0), flow.Y(0), flow.X(1000), flow.Y(0), LOOK.color.ink, 1.2),
      flow.curve(curve, COL.births),
      ...(brake ? [flow.dot(k, 0, COL.deaths, 5), soft(flow.X(k) + (k > 700 ? -4 : 5), flow.Y(0) + (k > 700 ? 18 : -10), 'ceiling', { anchor: k > 700 ? 'end' : 'start', color: deep(COL.deaths) })] : []),
      ink(246, 20, 'Yeast in the flask'),
      soft(246, 35, 'in Carlson’s units'),
      ...time.ground,
      ...(brake ? [time.level(k, COL.deaths)] : []),
      time.curve(run, COL.model),
      ...CARLSON.map((v, h) => time.dot(h, v, COL.data, 3)),
      ...key(172, 252, [{ text: 'Carlson’s counts', color: COL.data, as: 'dot' }, { text: 'the model', color: COL.model }]),
    );
    const good = brake && err < 25;
    f.readout.textContent = !brake
      ? 'With no brake, growth is a fixed share of the yeast however crowded it gets, and the curve shoots off the top. The yeast did not.'
      : good
        ? `A close fit: the yeast grew about ${Math.round(r * 100)}% an hour when there was little of it, and stopped near ${Math.round(k)}. Out of sugar, and full of its own alcohol, the flask could hold no more.`
        : `The model misses Carlson’s counts by about ${Math.round(err)} on average. Move the sliders until the line runs through the dots.`;
    if (good) t.done();
  };
  const rate = slider('Growth when uncrowded', 0.2, 1.2, 0.02, r, (v) => `${Math.round(v * 100)}% an hour`, (v) => { r = v; paint(); }, 'births');
  const ceiling = slider('Ceiling', 300, 1000, 10, k, (v) => `${v}`, (v) => { k = v; paint(); }, 'deaths');
  const sw = pick(['Brake on', 'No brake'], 0, (i) => { brake = i === 0; paint(); });
  f.controls.append(sw.node, rate.node, ceiling.node);
  paint();
  return f.node;
});

// ---- Mark and recapture ------------------------------------------------------------------

/**
 * What the reader should be able to work out: the share of tags in a second
 * catch is the share of the pond that was tagged, so a count of the catch
 * gives the pond. The second catch is laid out in rows so that it can be
 * counted.
 */
export const recaptureFigure = figure(['estimate'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 5, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const MARK = 50;
  const CATCH = 40;
  let seed = 7;
  let truth = 0;
  let fish: { x: number; y: number; marked: boolean; caught: boolean }[] = [];
  let stage = 0;
  let marked = 0;
  /** Somewhere in the pond, an oval round 200, 96. */
  const place = (rng: () => number) => {
    const [r, a] = [Math.sqrt(rng()), rng() * Math.PI * 2];
    return { x: 200 + Math.cos(a) * r * 176, y: 96 + Math.sin(a) * r * 68 };
  };
  const reset = () => {
    const rng = makeRng(seed++);
    truth = 150 + Math.floor(rng() * 450);
    fish = Array.from({ length: truth }, () => ({ ...place(rng), marked: false, caught: false }));
    stage = 0;
    marked = 0;
  };
  const sample = (n: number) => {
    const rng = makeRng(seed++ * 31);
    const idx = fish.map((_, i) => i).sort(() => rng() - 0.5).slice(0, n);
    return idx;
  };
  const paint = () => {
    const { cream, pale } = LOOK;
    const est = marked ? Math.round((MARK * CATCH) / marked) : 0;
    const net = fish.filter((p) => p.caught).sort((p, q) => Number(q.marked) - Number(p.marked));
    redraw(g,
      svg('ellipse', { cx: 200, cy: 96, rx: 192, ry: 82, fill: COL.water, opacity: 0.4 }),
      ...fish.filter((p) => !p.caught).map((p, i) => shape('fish', p.x, p.y, p.marked ? 15 : 12, p.marked ? LIT.prey : LIT.water, { flip: i % 3 === 0 })).map((n) => { if (stage === 2) n.setAttribute('opacity', '0.45'); return n; }),
      ...(stage < 2 ? [
        cream(12, 212, stage === 0 ? 'A pond full of fish. How many?' : `${MARK} caught, tagged orange and let go.`),
        ...(stage === 1 ? [pale(12, 230, 'Give them time to mix, then fish again.')] : []),
      ] : [
        cream(12, 198, `Second catch: ${CATCH} fish, ${marked} of them tagged`),
        ...net.map((p, i) => shape('fish', 22 + (i % 20) * 18.8, 214 + Math.floor(i / 20) * 14, 16, p.marked ? LIT.prey : LIT.water)),
        cream(12, 253, marked ? `The estimate: ${est}` : 'No tags, no estimate', { color: LIT.prey }),
        ...(stage === 3 ? [cream(388, 253, `Really: ${truth}`, { anchor: 'end' })] : []),
      ]),
    );
    if (stage === 0) f.readout.textContent = 'You can’t see every fish, and you can’t drain the pond. Catch some, tag them and let them go.';
    else if (stage === 1) f.readout.textContent = `Tagged fish are now ${MARK} out of the unknown whole. Catch a second sample and count the tags in it.`;
    else f.readout.textContent = marked
      ? `${marked} of ${CATCH} caught are tagged, so tagged fish are about ${marked}/${CATCH} of the pond. If ${MARK} is that share, the pond holds about ${MARK} × ${CATCH} ÷ ${marked} = ${est} fish.${stage === 3 ? ` The real number was ${truth}: ${Math.abs(est - truth) / truth < 0.25 ? 'close' : 'off, because a small second catch carries a lot of luck'}.` : ''}`
      : 'No tagged fish in the second catch: the pond is too big to estimate from these samples. Start again.';
  };
  const mark = button('Catch and tag 50', () => {
    if (stage !== 0) return;
    for (const i of sample(MARK)) fish[i].marked = true;
    stage = 1;
    paint();
  });
  const second = button('Second catch of 40', () => {
    if (stage !== 1) return;
    for (const i of sample(CATCH)) fish[i].caught = true;
    marked = fish.filter((p) => p.caught && p.marked).length;
    stage = 2;
    paint();
    if (marked) t.done();
  });
  const reveal = button('Drain the pond', () => {
    if (stage !== 2) return;
    stage = 3;
    paint();
  });
  const again = button('New pond', () => { reset(); paint(); });
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(mark, second, reveal, again);
  f.controls.append(row);
  reset();
  paint();
  return f.node;
});
