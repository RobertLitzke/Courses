// Lesson 6, Stocks, bonds and the glide path: a share in shares that moves
// from one level at the start to another ten years in, tested on every
// 30-year start.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glide as ease } from '../../../../models/diagram-art/src/sheet';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { cycle, safeRate, starts } from '../engine/history';
import { figure, frame, k, pct, slider } from './kit';
import { GOLD, LOOK, PALE, SPENT } from './look';
import { lamp, paintTerrain, spot, type Ridge, type View } from './terrain';

const YEARS = 30;
const RAMP = 10;

export const glide = (from: number, to: number) => (t: number) => from + (to - from) * Math.min(1, t / RAMP);

export interface GlideSummary {
  rates: { start: number; rate: number }[];
  worst: { start: number; rate: number };
  fails: number;
  medianEnd: number;
}

const memo = new Map<string, GlideSummary>();

/** Every 30-year start under a path from `from` to `to` shares over ten years: highest safe rates, and how 4 percent fared. */
export function glideSummary(from: number, to: number): GlideSummary {
  const key = `${from.toFixed(2)}:${to.toFixed(2)}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const g = glide(from, to);
  const rates = starts(YEARS).map((s) => ({ start: s, rate: safeRate(s, YEARS, g) }));
  const worst = rates.reduce((m, r) => (r.rate < m.rate ? r : m));
  const runs = cycle({ years: YEARS, stocks: g, rule: { kind: 'constant', rate: 0.04 } });
  const ends = runs.map((r) => r.path.balance[YEARS]).sort((a, b) => a - b);
  const out = { rates, worst, fails: runs.filter((r) => r.path.ranOut >= 0).length, medianEnd: ends[Math.floor(ends.length / 2)] };
  memo.set(key, out);
  return out;
}

/** The average share in shares over the thirty years. */
export const averageShare = (from: number, to: number): number => {
  const g = glide(from, to);
  return Array.from({ length: YEARS }, (_, t) => g(t)).reduce((s, x) => s + x, 0) / YEARS;
};

const VIEW: View = { w: 400, h: 338, left: 40, wide: 268, front: 290, depth: 108, skew: 46, sun: [120, 116, 74] };
/** Drawing units for one point of withdrawal rate. */
const UNIT = 720;
const FAILS = 0.04;

/**
 * What the reader should be able to work out: that the average share in shares,
 * not the path to it, sets what a retirement could spend, and that bonds alone
 * did worst. A marquee and a playground: each ridge is one fixed mix, and the
 * reader's own path stands at the depth of its average mix.
 */
export const glideFigure = figure(['glide'], (_ctx, t) => {
  let from = 0.6;
  let to = 0.6;
  let rose = false;
  let fell = false;
  const mixes = Array.from({ length: 11 }, (_, i) => i / 10);
  const ridges: Ridge[] = mixes.map((m) => {
    const { rates } = glideSummary(m, m);
    return { h: rates.map((r) => r.rate * UNIT), hot: (i) => rates[i].rate < FAILS };
  });
  let s = glideSummary(from, to);
  const own = { h: s.rates.map((r) => r.rate * UNIT), at: averageShare(from, to), hot: (i: number) => own.h[i] < FAILS * UNIT };
  const at = spot(VIEW);
  const n = s.rates.length;
  const u = (start: number) => (start - s.rates[0].start) / (n - 1);
  const art: Stage = stage(VIEW.w, VIEW.h, (c) => {
    paintTerrain(c, art, VIEW, ridges, own);
    const i = s.worst.start - s.rates[0].start;
    lamp(c, at.x(own.at, u(s.worst.start)), at.y(own.at, own.h[i]), s.worst.rate < FAILS ? SPENT : GOLD);
  }, 0.4);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const edge = LOOK.dusk[0];

  const letter = () => {
    const parts: SVGElement[] = [
      cream(14, 36, pct(s.worst.rate, 2), { as: 'figure' }),
      pale(14, 53, `the most the worst start, ${s.worst.start}, could spend`, { edge }),
      cream(14, 71, `At 4%, ${s.fails} of ${n} starts ran out`, { color: s.fails ? SPENT : GOLD, edge }),
    ];
    // The path itself, small.
    const [px, py, pw, ph] = [300, 14, 62, 22];
    parts.push(svg('path', { d: `M${px} ${py}v${ph}h${pw}`, stroke: PALE, 'stroke-width': 1, fill: 'none' }),
      svg('path', { d: `M${px} ${py + ph * (1 - from)}L${px + (pw * RAMP) / YEARS} ${py + ph * (1 - to)}H${px + pw}`, stroke: GOLD, 'stroke-width': 2.2, fill: 'none', 'stroke-linejoin': 'round' }),
      pale(px - 5, py + 7, '100%', { anchor: 'end' }), pale(px - 5, py + ph + 4, '0%', { anchor: 'end' }), pale(px + pw + 4, py + ph + 4, 'yr 30'), cream(px + pw, py + ph + 18, 'your shares', { anchor: 'end', color: GOLD }));
    // The ruler, at the front.
    const x = at.x(0, 0) - 5;
    parts.push(svg('path', { d: `M${x} ${at.y(0)}V${at.y(0, 0.08 * UNIT)}` + [0, 0.02, 0.04, 0.06, 0.08].map((v) => `M${x - 4} ${at.y(0, v * UNIT)}h4`).join(''), stroke: PALE, 'stroke-width': 1, fill: 'none' }),
      ...[0, 0.04, 0.08].map((v) => pale(x - 6, at.y(0, v * UNIT) + 4, pct(v, 0), { anchor: 'end' })));
    // Mixes, going back; the reader's own in gold.
    const mix = (m: number, words: string) => pale(at.x(m, 1) + 7, at.y(m) + 4, words);
    for (const [m, words] of [[0, '0% shares'], [0.5, '50%'], [1, '100%']] as const) if (own.at - m > 0.13 || m - own.at > 0.2) parts.push(mix(m, words));
    parts.push(cream(at.x(own.at, 1) + 7, at.y(own.at) + 4, 'yours', { color: GOLD }), cream(at.x(own.at, 1) + 7, at.y(own.at) + 18, pct(own.at, 0), { color: GOLD }));
    for (const y of [1880, 1900, 1920, 1940, 1960, 1980]) parts.push(svg('path', { d: `M${at.x(0, u(y))} ${VIEW.front + 2}v4`, stroke: PALE, 'stroke-width': 1 }), pale(at.x(0, u(y)), VIEW.front + 18, String(y), { anchor: 'middle' }));
    parts.push(pale(14, VIEW.front + 40, 'Height: highest steady rate that lasted 30 years. Red: under 4%.'));
    redraw(g, ...parts);
  };
  const say = () => {
    if (to - from > 0.19) rose = true;
    if (from - to > 0.19) fell = true;
    const fixed = glideSummary(0.6, 0.6);
    const plain = Math.abs(from - 0.6) < 0.01 && Math.abs(to - 0.6) < 0.01;
    f.readout.textContent = `${Math.abs(from - to) < 0.01 ? `${pct(from, 0)} shares throughout` : `${pct(from, 0)} shares ${to > from ? 'rising' : 'falling'} to ${pct(to, 0)}`}: the worst start could spend ${pct(s.worst.rate, 2)}`
      + (plain ? '' : `, against ${pct(fixed.worst.rate, 2)} for 60 percent throughout`) + `. Typical end at 4%: ${k(s.medianEnd)} from $1M.`
      + (rose && fell ? ' The path matters far less than the average share in shares.' : rose ? ' Now try a falling path.' : fell ? ' Now try a rising one.' : '');
    if (rose && fell) t.done();
  };
  // The reader's line walks to its new place from wherever it is.
  let [was, stood] = [own.h.slice(), own.at];
  const move = ease((q) => {
    s.rates.forEach((r, i) => { own.h[i] = was[i] + (r.rate * UNIT - was[i]) * q; });
    own.at = stood + (averageShare(from, to) - stood) * q;
    art.paint();
  });
  const paint = () => {
    s = glideSummary(from, to);
    [was, stood] = [own.h.slice(), own.at];
    own.at = averageShare(from, to);
    letter();
    own.at = stood;
    say();
    move();
  };
  const sA = slider('Shares at the start', 0, 1, 0.1, from, (v) => pct(v, 0), (v) => { from = v; paint(); }, 'stocks');
  const sB = slider(`Shares from year ${RAMP}`, 0, 1, 0.1, to, (v) => pct(v, 0), (v) => { to = v; paint(); }, 'stocks');
  f.controls.append(sA.node, sB.node);
  letter();
  say();
  return f.node;
});
