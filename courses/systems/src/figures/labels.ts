// Lesson P2, A million labels, and which are wrong: a labelling line where the
// reader sets the overlap, how confident the model must be for its own label to
// skip people, how clear the guideline is, and whether a random sample is
// audited; and a still of the label record, an append-only history from which
// the current label is derived.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { board, key, panel, type Spot, type Way } from './board-art';
import { COL, figure, named, pick, slider, type ColorKey } from './kit';
import { card, deep, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// The labelling line.

/** Share of items that are hard; error rates of one labeller on easy and on clear hard items. */
export const HARD = 0.2;
export const EASY_ERR = 0.03;
export const HARD_ERR = 0.15;
/** On an ambiguous item, labellers who read the guideline the same way give the same wrong answer this often. */
export const AMBIG_ERR = 0.5;
/** An expert who settles a disagreement, and how often the expert is wrong. */
export const EXPERT_ERR = 0.05;
/** Labeler-minutes: one label, one adjudication, one audited item. */
export const LABEL_MIN = 1;
export const EXPERT_MIN = 3;
/** Share of items audited when audits are on. */
export const AUDIT_SHARE = 0.02;
/** 300 labellers for 7 hours a day. */
export const WORKFORCE_MIN = 300 * 7 * 60;

export interface LabelChoices {
  /** Labelers per item: 1, 2 (an expert settles disagreements) or 3 (majority). */
  overlap: 1 | 2 | 3;
  /** The model's own label is accepted, unseen by people, when its confidence is at or above this. 1 means never. */
  skipAbove: number;
  /** Share of hard items the guideline leaves ambiguous. */
  ambiguity: number;
  /** Re-label a random sample with an expert. */
  audit: boolean;
}

/** Error after combining k independent labellers who each err with chance e. */
export function combined(e: number, k: 1 | 2 | 3): number {
  if (k === 1) return e;
  if (k === 2) return e * e + 2 * e * (1 - e) * EXPERT_ERR;
  return 3 * e * e * (1 - e) + e ** 3;
}

/** Share of items the model's label skips people at a threshold, and how often those labels are wrong. */
export function skipped(threshold: number): { share: number; err: number } {
  if (threshold >= 1) return { share: 0, err: 0 };
  return { share: (0.9 * (1 - threshold)) / 0.5, err: 0.5 * (1 - threshold) + 0.02 };
}

export interface LabelOutcome {
  /** Share of all labels that are wrong, from each source. */
  fromLabelers: number;
  fromAmbiguity: number;
  fromModel: number;
  trueErr: number;
  /** What the team's own measurement reports: gold questions alone see only clear items labelled by people; a random audit sees everything. */
  measuredErr: number;
  /** Labeler-minutes per 1,000 labels, and labels a day from the workforce. */
  costPer1000: number;
  perDay: number;
}

export function outcome(o: LabelChoices): LabelOutcome {
  const sk = skipped(o.skipAbove);
  const people = 1 - sk.share;
  const clear = (1 - HARD) * combined(EASY_ERR, o.overlap) + HARD * (1 - o.ambiguity) * combined(HARD_ERR, o.overlap);
  const fromLabelers = people * clear;
  const fromAmbiguity = people * HARD * o.ambiguity * AMBIG_ERR;
  const fromModel = sk.share * sk.err;
  const trueErr = fromLabelers + fromAmbiguity + fromModel;
  const goldOnly = (1 - HARD) * combined(EASY_ERR, o.overlap) + HARD * combined(HARD_ERR, o.overlap);
  // Two labellers disagree on clear items with chance 2e(1 − e); on ambiguous items they agree.
  const disagree = o.overlap === 2 ? (1 - HARD) * 2 * EASY_ERR * (1 - EASY_ERR) + HARD * (1 - o.ambiguity) * 2 * HARD_ERR * (1 - HARD_ERR) : 0;
  const costPer1000 = 1000 * people * (o.overlap * LABEL_MIN + disagree * EXPERT_MIN) + (o.audit ? 1000 * AUDIT_SHARE * EXPERT_MIN : 0);
  return { fromLabelers, fromAmbiguity, fromModel, trueErr, measuredErr: o.audit ? trueErr : goldOnly, costPer1000, perDay: (WORKFORCE_MIN / costPer1000) * 1000 };
}

const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
const count = (n: number) => Math.round(n).toLocaleString('en-US');

export const FIGS = {
  'labels-bench': figure(['trusted'], (_ctx, t) => {
    const f = LOOK.frame(400, 280, 5);
    const g = svg('g');
    f.svg.append(g);
    const o: LabelChoices = { overlap: 1, skipAbove: 1, ambiguity: 0.3, audit: false };
    let moved = false;
    /** The error axis, 0 to 12%. */
    const [x0, x1] = [110, 384];
    const X = (v: number) => x0 + (Math.min(v, 0.12) / 0.12) * (x1 - x0);
    const paint = () => {
      const r = outcome(o);
      const sk = skipped(o.skipAbove);
      const spots: Spot[] = [
        { id: 'items', kind: 'client', x: 40, y: 82, name: 'New items', sub: '1,000' },
        { id: 'model', kind: 'server', x: 142, y: 82, made: 'model', name: 'Model\'s labels', sub: 'and confidence', windows: [1] },
        { id: 'people', kind: 'server', x: 262, y: 54, name: `${o.overlap} labeller${o.overlap > 1 ? 's' : ''} each`, sub: o.overlap === 2 ? 'expert settles disputes' : o.overlap === 3 ? 'majority wins' : 'one answer', words: 'above', windows: Array.from({ length: o.overlap }, () => 1) },
        { id: 'labels', kind: 'store', x: 356, y: 82, w: 50, h: 34, made: 'data', name: 'Labels', sub: ['to training,', 'evaluation'] },
        { id: 'audit', kind: 'server', x: 230, y: 160, made: 'answer', name: 'Random audit', sub: '2% re-labelled by experts', words: 'left', windows: [o.audit ? 1 : 0], faded: !o.audit },
      ];
      const ways: Way[] = [
        { from: 'items', to: 'model', weight: 0.6, color: 'request' },
        { from: 'model', to: 'people', via: [[196, 76], [196, 52]], text: `${Math.round((1 - sk.share) * 100)}%`, at: [188, 48, 'end'], weight: 0.6 * (1 - sk.share), color: 'busy' },
        { from: 'people', to: 'labels', via: [[310, 52], [310, 74]], weight: 0.6 * (1 - sk.share), color: 'busy' },
        ...(sk.share ? [{ from: 'model', to: 'labels', via: [[196, 90], [196, 118], [310, 118], [310, 92]], text: `${Math.round(sk.share * 100)}% skip people`, at: [253, 108], weight: 0.6 * sk.share, color: 'model' } as Way] : []),
        { from: 'labels', to: 'audit', via: [[391, 82], [391, 160]], weight: 0.06, color: 'answer', faded: !o.audit, dashed: true },
      ];
      const more: SVGElement[] = [panel(x0, 194, x1 - x0, 50)];
      for (const v of [0, 0.03, 0.06, 0.09, 0.12]) more.push(line(X(v), 194, X(v), 244, TONE.ink, 0.8, { opacity: 0.18 }), LOOK.soft(X(v), 257, `${Math.round(v * 100)}%`, { anchor: v === 0.12 ? 'end' : 'middle' }));
      const row = (y: number, name: string, segs: readonly (readonly [number, ColorKey])[]) => {
        more.push(LOOK.ink(12, y + 13, name));
        let at = 0;
        for (const [v, col] of segs) {
          if (v > 0) more.push(svg('rect', { x: X(at), y, width: Math.max(0, X(at + v) - X(at)), height: 18, fill: COL[col] }));
          at += v;
        }
        const inside = X(at) > 340;
        more.push(LOOK.ink(X(at) + (inside ? -6 : 4), y + 13.5, pc(at), { anchor: inside ? 'end' : 'start', color: inside ? '#ffffff' : TONE.ink }));
      };
      // The error the team measures, and the true one, split by where it comes from.
      row(199, 'Measured error', [[r.measuredErr, o.audit ? 'answer' : 'soft']]);
      row(222, 'True error', [[r.fromLabelers, 'busy'], [r.fromAmbiguity, 'error'], [r.fromModel, 'model']]);
      more.push(line(X(0.03), 188, X(0.03), 244, TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }), ...key(12, 274, 'own slips', COL.busy), ...key(92, 274, 'same wrong reading', COL.error), ...key(242, 274, 'model labels, unseen', COL.model));
      board(g, spots, ways, ...more);
      f.readout.textContent = [
        `${count(r.costPer1000)} labeller-minutes per 1,000 labels: about ${count(r.perDay)} labels a day from 300 labellers.`,
        o.audit ? `The audit measures ${pc(r.measuredErr)} wrong, which is the true figure.` : `Gold questions report ${pc(r.measuredErr)} wrong; the true figure is ${pc(r.trueErr)}.`,
        r.fromAmbiguity > r.fromLabelers ? 'The largest share is agreed on: labellers share one wrong reading of the guideline.' : r.fromModel > r.fromLabelers ? 'The largest share is the model\'s own labels, accepted without anyone looking.' : 'The largest share is individual slips, which overlap and adjudication can catch.',
      ].join(' ');
      if (moved && o.audit && r.trueErr <= 0.03 && r.perDay >= 33_000) t.done();
    };
    const overlap = named(pick(['1', '2', '3'], 0, (i) => { o.overlap = (i + 1) as 1 | 2 | 3; moved = true; paint(); }), 'Labellers per item:');
    const skip = slider('Model label skips people above', { min: 0.8, max: 1, step: 0.01, value: o.skipAbove, show: (v) => (v >= 1 ? 'never' : `${Math.round(v * 100)}% confidence`), onInput: (v) => { o.skipAbove = v; moved = true; paint(); }, color: 'model' });
    const amb = slider('Hard items the guideline leaves unclear', { min: 0, max: 0.6, step: 0.05, value: o.ambiguity, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { o.ambiguity = v; moved = true; paint(); }, color: 'error' });
    const audit = named(pick(['Gold questions only', 'Gold and a random audit'], 0, (i) => { o.audit = i === 1; moved = true; paint(); }), 'Measure by:');
    f.controls.append(overlap.node, skip.node, amb.node, audit.node);
    paint();
    return f.node;
  }),

  'labels-record': () => {
    const s = LOOK.still(400, 334);
    const parts: SVGElement[] = [LOOK.ink(12, 20, 'One item, frame 88213, box 4: its label events'), LOOK.soft(388, 38, 'oldest first', { anchor: 'end' })];
    const rows: readonly (readonly [string, string, string, string, string, string, ColorKey])[] = [
      ['3 Mar 10:02', 'labeller 141', 'guideline v12', 'was shown "cyclist 0.71"', 'cyclist', 'label', 'busy'],
      ['3 Mar 10:04', 'labeller 208', 'guideline v12', 'was shown "cyclist 0.71"', 'pedestrian', 'label', 'busy'],
      ['3 Mar 15:30', 'expert 9', 'guideline v12', 'was shown nothing', 'pedestrian', 'adjudication', 'answer'],
      ['20 Apr 09:12', 'policy', 'guideline v13', 'was shown nothing', 'pedestrian with bicycle', 'reclassified', 'clock'],
    ];
    rows.forEach(([when, who, rule, shown, said, kind, col], i) => {
      const y = 46 + i * 50;
      parts.push(card(12, y, 376, 42, 'soft'), svg('rect', { x: 12, y, width: 5, height: 42, fill: COL[col] }),
        LOOK.soft(26, y + 17, when), LOOK.ink(108, y + 17, who), LOOK.ink(380, y + 17, said, { as: 'title', anchor: 'end', color: deep(col) }),
        LOOK.soft(26, y + 34, `${rule}, ${shown}`), LOOK.soft(380, y + 34, kind, { anchor: 'end' }));
    });
    const y = 256;
    parts.push(
      svg('path', { d: `M200,${y - 14}V${y - 6}`, stroke: COL.data, 'stroke-width': 2.6 }), svg('path', { d: `M200,${y}l-7,-9h14Z`, fill: COL.data }),
      card(12, y, 376, 70, 'data'),
      LOOK.ink(24, y + 18, 'The current label, worked out from the events'), LOOK.ink(24, y + 37, 'pedestrian with bicycle', { as: 'title', color: deep('data') }), LOOK.soft(380, y + 37, 'guideline v13', { anchor: 'end' }),
      LOOK.soft(24, y + 56, 'No event is ever edited; a new guideline adds events.'));
    s.svg.append(...parts);
    return { node: s.node };
  },
};
