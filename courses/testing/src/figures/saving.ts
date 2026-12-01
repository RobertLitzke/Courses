// Lesson 3, Saving a theory: how much to believe in Vulcan as eclipse after
// eclipse finds nothing, for a Vulcan of the size Mercury's orbit needs and
// for one allowed to shrink until it could hide.

import { svg } from 'didactics/dom';
import { note, redraw, small } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, frame, sig, slider, tint } from './kit';

const W = 400;

/** Total eclipses at which astronomers looked for Vulcan and found nothing, and roughly the faintest a planet could be and still be seen (magnitude). */
export const SEARCHES = [
  { year: 1860, faintest: 3 },
  { year: 1869, faintest: 4 },
  { year: 1878, faintest: 5 },
  { year: 1883, faintest: 6 },
  { year: 1901, faintest: 7 },
  { year: 1905, faintest: 8 },
  { year: 1908, faintest: 8.5 },
] as const;

/** The magnitude a Vulcan heavy enough to turn Mercury's orbit would shine at (lesson 1's figure, at a fifth of an AU). */
const NEEDED = -2;

/** How likely a search is to miss a Vulcan that is there: a full-sized one is bright, so only cloud or bad luck hides it. */
export const MISS_FULL = 0.25;
/** A Vulcan that shrinks to stay below each search's limit is missed almost every time. */
export const MISS_SHRINKING = 0.9;

/** Belief in Vulcan after `n` searches that found nothing, from `prior`, when each search misses a real Vulcan with chance `miss`: Bayes's rule, step by step. */
export function belief(prior: number, miss: number, n: number): number {
  let p = prior;
  for (let i = 0; i < n; i++) p = (p * miss) / (p * miss + (1 - p));
  return p;
}

/** The share of Mercury's 43 seconds a Vulcan could still explain once it must be fainter than `faintest`: mass goes as brightness to the power 3/2. */
export const shareExplained = (faintest: number) => Math.min(1, 10 ** (-0.6 * (faintest - NEEDED)));

export const searchesFigure = figure(['both'], (_ctx, t) => {
  const H = 210;
  const f = frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  let shrink = false;
  let prior = 0.6;
  let n = 0;
  const finished = { full: false, shrink: false };
  const bx = (v: number) => 150 + v * 230;
  const paint = () => {
    const p = belief(prior, shrink ? MISS_SHRINKING : MISS_FULL, n);
    const share = shrink && n ? shareExplained(SEARCHES[n - 1].faintest) : 1;
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    parts.push(note(14, 20, shrink ? 'A Vulcan allowed to shrink until it can hide' : 'A Vulcan of the size Mercury’s orbit needs', { bold: true }));
    // The searches so far, as a row of dates.
    SEARCHES.forEach((s, i) => {
      const x = 22 + i * 54;
      const done = i < n;
      parts.push(svg('circle', { cx: x + 8, cy: 44, r: 7, fill: done ? COL.sky : '#fff', stroke: COL.soft }));
      if (done) parts.push(svg('circle', { cx: x + 10, cy: 42, r: 6, fill: '#e9dfc6', opacity: 0.25 }));
      parts.push(small(x + 8, 66, String(s.year), { anchor: 'middle', soft: !done, bold: done }));
    });
    const bar = (y: number, label: string, v: number, colour: string) => {
      parts.push(note(14, y + 12, label, { bold: true }));
      parts.push(svg('rect', { x: bx(0), y, width: bx(1) - bx(0), height: 16, fill: tint(COL.soft, 0.12) }));
      parts.push(svg('rect', { x: bx(0), y, width: Math.max(1, bx(v) - bx(0)), height: 16, fill: colour }));
      parts.push(small(bx(1), y + 30, `${v < 0.001 ? '<0.1' : sig(v * 100, 2)}%`, { anchor: 'end', bold: true, fill: colour }));
    };
    bar(92, 'Belief in Vulcan', p, COL.unseen);
    bar(146, 'Share of the 43″ it explains', share, COL.good);
    parts.push(small(14, 204, 'Each search updates belief by Bayes’s rule: how likely a miss is if Vulcan is there.', { soft: true }));
    redraw(g, ...parts);
    if (n === 0) f.readout.textContent = `Before any search you give Vulcan ${Math.round(prior * 100)}%. A search that finds nothing is likely if there is no Vulcan, and ${shrink ? 'also likely if it is small and faint' : 'unlikely if it is big enough to do its job'}. Run the searches.`;
    else if (n < SEARCHES.length) f.readout.textContent = `${SEARCHES[n - 1].year}: nothing found. Belief ${sig(p * 100, 2)}%${shrink ? `, and a Vulcan faint enough to have been missed could explain only ${share < 0.001 ? 'a tiny fraction' : `${sig(share * 100, 2)}%`} of Mercury’s excess.` : '.'}`;
    else {
      f.readout.textContent = shrink
        ? `By 1908 a shrinking Vulcan keeps ${sig(p * 100, 2)}% of your belief, but it is now far too small to explain Mercury. It survives by giving up the job it was invented for.`
        : `By 1908 a Vulcan big enough to matter is down to ${sig(p * 100, 2)}%. Each miss counted because the hypothesis said a search should succeed.`;
      finished[shrink ? 'shrink' : 'full'] = true;
      if (finished.full && finished.shrink && t.goal === 'both') t.done();
    }
  };
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'chip';
  next.textContent = 'Next eclipse search';
  next.addEventListener('click', () => { if (n < SEARCHES.length) { n++; paint(); } });
  const reset = () => { n = 0; paint(); };
  const sp = slider('How likely Vulcan seemed in 1860', 0.1, 0.95, 0.05, prior, (v) => `${Math.round(v * 100)}%`, (v) => { prior = v; reset(); }, 'unseen');
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(next);
  f.controls.append(segmented([{ value: 'full', label: 'Full-sized Vulcan' }, { value: 'shrink', label: 'Shrinking Vulcan' }], 'full', (v) => { shrink = v === 'shrink'; reset(); }), row, sp.node);
  paint();
  return f.node;
});
