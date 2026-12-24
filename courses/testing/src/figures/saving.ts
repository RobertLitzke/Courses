// Lesson 3, Saving a theory: how much to believe in Vulcan as eclipse after
// eclipse finds nothing, for a Vulcan of the size Mercury's orbit needs and
// for one allowed to shrink until it could hide.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { segmented } from 'didactics/ui';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { COL, figure, frame, sig, slider } from './kit';
import { INK, LOOK } from './look';

const [W, H, SKY] = [400, 336, 186]; // SKY: how much of the drawing is the eclipse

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
export const NEEDED = -2;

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

/** Where the eclipsed Sun stands in the picture, its radius, and where Vulcan should be. */
const [SX, SY, SR, VX, VY] = [142, 96, 25, 268, 78];

const rng = makeRng(23);
/** Stars round the Sun, each with a magnitude: more of them the fainter you look. Clear of the Sun and of Vulcan's place. */
const STARS = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng() * SKY, mag: 1.5 + 7 * rng() ** 0.6 }))
  .filter((s) => Math.hypot(s.x - SX, s.y - SY) > 52 && Math.hypot(s.x - VX, s.y - VY) > 24 && s.y > 32);
/** The corona's streamers: which way, how long, how wide. */
const RAYS = Array.from({ length: 34 }, (_, i) => ({ a: (i / 34) * Math.PI * 2 + rng() * 0.2, long: 0.9 + 1.1 * Math.abs(Math.cos((i / 34) * Math.PI * 2)) + rng() * 0.5, wide: 0.12 + rng() * 0.12 }));
/** Dot size for a magnitude. */
const spot = (mag: number) => Math.max(0.7, 4.6 - 0.5 * mag);

// The bridge's marquee: totality, seven times over, each search seeing fainter
// stars than the last. What the reader should work out: a miss counts for as
// much as the theory said a hit was sure, so a Vulcan allowed to fade keeps
// its believers and loses its use.
export const searchesFigure = figure(['both'], (ctx, t) => {
  let shrink = false;
  let prior = 0.6;
  let n = 0;
  /** How far the Moon has come over the Sun, 0 to 1. */
  let over = 1;
  const finished = { full: false, shrink: false };
  const art = stage(W, H, draw, 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const [g, scene] = [svg('g'), svg('g')];
  art.svg.append(scene, g);
  const [violet, green] = [LOOK.lit(COL.unseen), LOOK.lit(COL.good)];

  function draw(c: Ctx): void {
    const cover = n ? over : 0;
    const dark = Math.max(0, (cover - 0.55) / 0.45);
    c.fillStyle = ramp(c, 0, 0, 0, SKY, [[0, mix('#5d86c8', LOOK.dusk[0], dark)], [1, mix('#9dbce6', '#2a3f7c', dark)]]);
    c.fillRect(0, 0, W, SKY);
    glow(c, SX, SY, 150, '#fff3cf', 0.8 * (1 - dark));
    glow(c, SX, SY, 150, '#8ea4e0', 0.4 * dark);
    if (dark > 0) {
      const deep = n ? SEARCHES[n - 1].faintest : 0;
      for (const s of STARS) {
        if (s.mag > deep) continue;
        c.fillStyle = fade('#eef2ff', dark * 0.92);
        c.beginPath(); c.arc(s.x, s.y, spot(s.mag) * 0.62, 0, 7); c.fill();
      }
      for (const r of RAYS) {
        const reach = SR * (1 + r.long);
        const p = c.createRadialGradient(SX, SY, SR * 0.9, SX, SY, reach);
        p.addColorStop(0, fade('#fff6e2', 0.34 * dark)); p.addColorStop(1, fade('#c9d6ff', 0));
        c.fillStyle = p;
        c.beginPath();
        c.moveTo(SX + SR * 0.9 * Math.cos(r.a - r.wide * 2), SY + SR * 0.9 * Math.sin(r.a - r.wide * 2));
        c.quadraticCurveTo(SX + SR * 1.3 * Math.cos(r.a - r.wide * 0.6), SY + SR * 1.3 * Math.sin(r.a - r.wide * 0.6), SX + reach * Math.cos(r.a), SY + reach * Math.sin(r.a));
        c.quadraticCurveTo(SX + SR * 1.3 * Math.cos(r.a + r.wide * 0.6), SY + SR * 1.3 * Math.sin(r.a + r.wide * 0.6), SX + SR * 0.9 * Math.cos(r.a + r.wide * 2), SY + SR * 0.9 * Math.sin(r.a + r.wide * 2));
        c.fill();
      }
      glow(c, SX, SY, SR * 2.4, '#fff8e8', 0.95 * dark);
    }
    c.fillStyle = '#fff9e6';
    c.beginPath(); c.arc(SX, SY, SR, 0, 7); c.fill();
    if (n) {
      c.save();
      // Before totality the Moon is only seen where it hides the Sun.
      if (dark < 1) { c.beginPath(); c.arc(SX, SY, SR + 0.6, 0, 7); c.clip(); }
      c.fillStyle = mix('#5d86c8', '#0a0e22', Math.min(1, cover * 1.3));
      c.beginPath(); c.arc(SX - (1 - cover) * SR * 2.2, SY - (1 - cover) * 9, SR * 1.03, 0, 7); c.fill();
      c.restore();
    }
    // A Vulcan before it is looked for: how bright it would have to be.
    if (!n) glow(c, VX, VY, shrink ? 9 : 24, '#e2ccff', 0.9);
    c.fillStyle = ramp(c, 0, SKY, 0, H, [[0, '#101a42'], [1, LOOK.dusk[1]]]);
    c.fillRect(0, SKY, W, H - SKY);
  }

  const { wake } = stir(art.node, ctx, (dt) => {
    if (over >= 1) return;
    over = Math.min(1, over + dt / 0.6);
    say();
    art.flow();
  }, 1.4);

  /** The words on the sky wait for the dark. */
  const say = () => {
    const [last, seen] = [SEARCHES[Math.max(0, n - 1)], over > 0.85];
    const v = (words: string, sub: string) => [LOOK.cream(VX + 20, VY - 2, words, { edge: n ? '#0f1a42' : '#40609c' }), LOOK.cream(VX + 20, VY + 14, sub, { edge: n ? '#0f1a42' : '#40609c' })];
    const ring = (dash: string) => svg('circle', { cx: VX, cy: VY, r: 13, fill: 'none', stroke: violet, 'stroke-width': 1.8, 'stroke-dasharray': dash });
    redraw(scene,
      LOOK.cream(14, 24, !n ? 'Before the first search' : `The eclipse of ${last.year}`, { as: 'title', edge: n ? '#0f1a42' : '#40609c' }),
      ...(!n ? [svg('circle', { cx: VX, cy: VY, r: shrink ? 2 : spot(-2), fill: '#ffffff' }), ...(shrink ? v('Vulcan', 'as faint as need be') : v('Vulcan', 'magnitude −2'))]
        : !seen ? []
          : shrink ? [ring('2 4'), svg('circle', { cx: VX, cy: VY, r: 1.3, fill: violet }), ...v('not seen, unless', `fainter than ${last.faintest}`)]
            : [ring('5 4'), svg('path', { d: `M${VX - 5},${VY - 5} l10,10 m0,-10 l-10,10`, stroke: '#ff9a8c', 'stroke-width': 2.4 }), ...v('nothing here', 'so bright')]),
      ...(n && seen ? [LOOK.pale(14, SKY - 10, `stars down to about magnitude ${last.faintest}`, { edge: '#0f1a42' })] : []));
  };

  const paint = () => {
    const p = belief(prior, shrink ? MISS_SHRINKING : MISS_FULL, n);
    const share = shrink && n ? shareExplained(SEARCHES[n - 1].faintest) : 1;
    const parts: SVGElement[] = [];
    // The searches so far, as a row of dates.
    SEARCHES.forEach((s, i) => {
      const x = 32 + i * 56;
      const [done, now] = [i < n, i === n - 1];
      parts.push(...(done ? [svg('circle', { cx: x, cy: 206, r: 9.5, fill: '#cfd9f7', opacity: now ? 0.95 : 0.5 }), svg('circle', { cx: x, cy: 206, r: 6.6, fill: '#070b1e' })] : [svg('circle', { cx: x, cy: 206, r: 6.6, fill: 'none', stroke: INK.pale, 'stroke-width': 1.2 })]),
        (now ? LOOK.cream : LOOK.pale)(x, 231, String(s.year), { anchor: 'middle' }));
    });
    const bar = (y: number, label: string, v: number, color: string) => {
      const [x0, wide] = [14, 372];
      const said = `${v < 0.001 ? 'under 0.1' : sig(v * 100, 2)}%`;
      parts.push(LOOK.cream(x0, y, label), LOOK.cream(x0 + wide, y, said, { anchor: 'end', color, as: 'title' }),
        svg('rect', { x: x0, y: y + 7, width: wide, height: 13, fill: '#000000', opacity: 0.28 }),
        svg('rect', { x: x0, y: y + 7, width: Math.max(1.5, wide * v).toFixed(1), height: 13, fill: color }));
    };
    bar(260, 'Belief in Vulcan', p, violet);
    bar(303, 'How much of Mercury’s 43″ it could explain', share, green);
    redraw(g, ...parts);
    say();
    art.paint();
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
  next.addEventListener('click', () => { if (n >= SEARCHES.length) return; n++; over = 0; if (!wake()) over = 1; paint(); });
  const reset = () => { n = 0; over = 1; paint(); };
  const sp = slider('How likely Vulcan seemed in 1860', 0.1, 0.95, 0.05, prior, (v) => `${Math.round(v * 100)}%`, (v) => { prior = v; reset(); }, 'unseen');
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(next);
  f.controls.append(segmented([{ value: 'full', label: 'Full-sized Vulcan' }, { value: 'shrink', label: 'Shrinking Vulcan' }], 'full', (v) => { shrink = v === 'shrink'; reset(); }), row, sp.node);
  paint();
  return f.node;
});
