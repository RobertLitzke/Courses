// Lesson M5, When the world changes: a day of proposed map changes in three
// tiers of risk; the reader sets how confident a low-risk change must be to
// publish without a person, how many reviewers there are, and whether the top
// tier needs two of them, and watches the review queue and the bad changes
// that reach people's screens. A marquee: the scene is changes-art.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { dayX, drawChanges, EACH, FLOOR, H, OFFICE, viewX, W, type Scene } from './changes-art';
import { figure, frame, named, pick, slider } from './kit';
import { LIT, LOOK } from './look';
import { drive } from './trips-art';

export const PER_DAY = 10_000;
/** Share of proposed changes in each tier: a moved shop, a changed road rule, a closed road or a renamed city. */
export const TIERS = [
  { name: 'Low: a shop moved', share: 0.8, views: 100 },
  { name: 'Medium: a turn banned', share: 0.18, views: 10_000 },
  { name: 'High: a road closed, a city renamed', share: 0.02, views: 1_000_000 },
] as const;
/** Share of proposals that are wrong (mistakes, stale observations, vandalism). */
export const BAD = 0.05;
/** A reviewer misses this share of wrong changes; two independent reviewers miss its square. */
export const MISS = 0.05;
/** Changes one reviewer can check in a working day. */
export const PER_REVIEWER = 400;

/** Share of low-risk changes whose evidence reaches confidence c, and how often those are still wrong. */
export const eligible = (c: number) => Math.max(0, Math.min(1, (1 - c) / 0.4));
export const autoBad = (c: number) => 0.2 * (1 - c);

export interface Triage {
  /** Share of all changes published without a person. */
  autoShare: number;
  /** Reviews needed a day, and what the reviewers can do. */
  demand: number;
  capacity: number;
  /** Changes waiting for review at the end of each of seven days. */
  backlog: number[];
  /** Hours a change waits for review at the end of the week (Little's law: queue ÷ rate). */
  waitHours: number;
  /** Views of wrong map data a day, summed over the wrong changes that got through. */
  badViews: number;
  /** The same, by where they came from: published alone, reviewed low, medium, high. */
  badBy: readonly number[];
}

export function triage(c: number, reviewers: number, twoPerson: boolean): Triage {
  const low = PER_DAY * TIERS[0].share;
  const autoN = low * eligible(c);
  const reviewedLow = low - autoN;
  const med = PER_DAY * TIERS[1].share;
  const high = PER_DAY * TIERS[2].share;
  const demand = reviewedLow + med + high * (twoPerson ? 2 : 1);
  const capacity = reviewers * PER_REVIEWER;
  const backlog: number[] = [];
  let q = 0;
  for (let d = 0; d < 7; d++) {
    q = Math.max(0, q + demand - capacity);
    backlog.push(q);
  }
  // A change waits behind the backlog, plus about half a day of ordinary turnaround.
  const waitHours = 12 + (q / capacity) * 24;
  const badBy = [
    autoN * autoBad(c) * TIERS[0].views,
    reviewedLow * BAD * MISS * TIERS[0].views,
    med * BAD * MISS * TIERS[1].views,
    high * BAD * (twoPerson ? MISS * MISS : MISS) * TIERS[2].views,
  ];
  const badViews = badBy.reduce((x, y) => x + y, 0);
  return { autoShare: autoN / PER_DAY, demand, capacity, backlog, waitHours, badViews, badBy };
}

const count = (n: number) => Math.round(n).toLocaleString('en-US');

export const FIGS = {
  'changes-triage': figure(['balanced'], (ctx, t) => {
    let c = 0.95;
    let reviewers = 15;
    let two = false;
    let moved = false;
    let r = triage(c, reviewers, two);
    const scene: Scene = { shares: [], reviewers, busy: 1, backlog: r.backlog, wrong: r.badBy, t: 0, over: false };
    const art = stage(W, H, (k) => drawChanges(k, art, scene), 0.5);
    const f = frame({ drawing: art.node, lines: 5 });
    const g = svg('g');
    art.svg.append(g);
    const tell = () => {
      const { cream, pale } = LOOK;
      const edge = 'rgba(14, 22, 40, 0.8)';
      const auto = Math.round(r.autoShare * 100);
      const short = r.demand > r.capacity;
      redraw(g,
        cream(12, 18, `${count(PER_DAY)} proposed changes a day`), pale(388, 18, 'low, medium, high risk', { anchor: 'end' }),
        ...(r.autoShare > 0.004 ? [cream(12, 102, `${auto || 'under 1'}% published`, { color: LIT.answer, edge }), pale(12, 117, 'without a person', { edge })] : [cream(12, 102, 'None published', { edge }), pale(12, 117, 'without a person', { edge })]),
        cream(OFFICE.x + 24, 66, `${count(r.demand)} reviews`, { anchor: 'end', color: LIT.busy, edge }), pale(OFFICE.x + 24, 81, 'needed', { anchor: 'end', edge }),
        cream(388, 66, String(reviewers), { anchor: 'end', edge }), pale(388, 81, reviewers === 1 ? 'reviewer' : 'reviewers', { anchor: 'end', edge }),
        pale(OFFICE.x + OFFICE.w / 2, OFFICE.y + OFFICE.h + 13, `can do ${count(r.capacity)}`, { anchor: 'middle', edge, color: short ? LIT.error : LIT.answer }),
        cream(12, 157, 'Waiting for review at the end of each day', { edge }),
        ...r.backlog.flatMap((q, d) => [
          pale(dayX(d) + 21, FLOOR + 15, `day ${d + 1}`, { anchor: 'middle' }),
          ...(q > 0 && (d === 6 || d === 3 || d === 0) ? [cream(dayX(d) + 21, Math.max(154, FLOOR - 8 - Math.ceil(Math.ceil(q / EACH) / 8) * 3.95), count(q), { anchor: 'middle', edge, color: LIT.busy })] : []),
        ]),
        ...(r.backlog[6] === 0 ? [cream(200, 232, 'The reviewers keep up: no line builds.', { anchor: 'middle', color: LIT.answer, edge })] : [pale(12, 172, `one light is ${EACH} changes`, { edge })]),
        cream(12, 328, 'Wrong map data seen, times a day'),
        cream(126, 357, count(r.badViews), { as: 'title', anchor: 'end', color: r.badViews > 100_000 ? LIT.error : LIT.answer }),
        pale(134, 393, '0', { anchor: 'middle' }), pale(viewX(100_000), 393, '100,000', { anchor: 'middle' }), pale(380, 393, '600,000', { anchor: 'end' }),
        ...(r.badBy[3] > 60_000 ? [LOOK.ink(viewX(r.badViews) - 6, 356.5, 'high risk, one reviewer', { anchor: 'end', color: '#3a0f0c' })] : []));
      f.readout.textContent = [
        `${auto}% published without a person; a change for review waits about ${r.waitHours < 48 ? `${Math.round(r.waitHours)} hours` : `${(r.waitHours / 24).toFixed(0)} days`}.`,
        `Wrong data shown about ${count(r.badViews)} times a day.`,
        two ? 'High-risk changes need two reviewers who decide independently.' : 'One reviewer\'s mistake on a high-risk change reaches a million screens.',
      ].join(' ');
    };
    // The lights move while the reader plays, then rest.
    const flow = drive(art.node, ctx, (dt) => { scene.t += dt; art.flow(); }, 4);
    const change = () => {
      r = triage(c, reviewers, two);
      Object.assign(scene, { shares: [r.autoShare, TIERS[0].share - r.autoShare, TIERS[1].share, TIERS[2].share], reviewers, busy: Math.min(1, r.demand / r.capacity), backlog: r.backlog, wrong: r.badBy, over: r.waitHours > 48 });
      tell();
      art.paint();
      flow.wake();
      if (moved && two && r.waitHours <= 24 && r.badViews <= 100_000) t.done();
    };
    const conf = slider('Low-risk change publishes alone at confidence', { min: 0.6, max: 0.99, step: 0.01, value: c, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { c = v; moved = true; change(); }, color: 'answer' });
    const rev = slider('Reviewers', { min: 5, max: 40, step: 1, value: reviewers, show: (v) => String(v), onInput: (v) => { reviewers = v; moved = true; change(); }, color: 'busy' });
    const two_ = named(pick(['One reviewer', 'Two reviewers'], 0, (i) => { two = i === 1; moved = true; change(); }), 'High risk:');
    f.controls.append(conf.node, rev.node, two_.node);
    change();
    return f.node;
  }),
};
