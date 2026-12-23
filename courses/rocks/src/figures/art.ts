// The look of Rocks & Minerals: a stone in the hand, and the ground cut open.
//
// 1. Light ground (PAPER), cream: trays, charts and flat drawings.
//    Dark ground (DUSK), violet: sections through the ground, crystals, and stones with light in them.
// 2. The material is the stone itself as a collector sees it: grain, facets, banding, a wet edge.
// 3. Lines: 1.3 for leaders, 2 to 3 for the thing measured. Dashed orange is a plane where something splits.
// 4. Each mineral keeps one color through the course (COL). Purple is always the reader's own guess.
// 5. A result shows in three places at once: on the button, on the chart as a lit band, and in the names it rules out.
// 6. A marquee is a real place or object with one light in it (a beach at sunset, a cut stone).
// 7. Avoid shine on a stone that has none, scenery behind a tray, and dark words on a dark bed without a patch.
//
// The calls are Didactics' `frame`, `still` and `label` on a grained ground,
// so a drawing only says which ground it stands on.

import { frame as plainFrame, type Frame } from 'didactics/figure';
import { DUSK, PAPER, sheet, stillSheet } from '../../../../models/diagram-art/src/sheet';
import { CREAM, words, type Voice } from '../../../../models/diagram-art/src/type';
import { svg } from 'didactics/dom';
import { COL } from './kit';

export { DUSK, PAPER, CREAM, words };
export { leader, span } from '../../../../models/diagram-art/src/type';
export { glide } from '../../../../models/diagram-art/src/sheet';
export { mix, fade } from '../../../../models/diagram-art/src/paint';

type Ground = readonly [string, string];

/** A live figure's frame, its drawing `w` by `h` on `ground`. */
export function frame(w: number, h: number, lines = 3, ground: Ground = PAPER): Pick<Frame, 'node' | 'svg' | 'controls' | 'readout'> {
  const art = sheet(w, h, ...ground);
  return { ...plainFrame({ drawing: art.node, lines }), svg: art.svg };
}

/** A still, `w` by `h` on `ground`. */
export const still = (w: number, h: number, ground: Ground = PAPER) => stillSheet(w, h, ground);

export interface InkStyle {
  as?: Voice;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  /** A thin band of the ground behind the letters, over a busy drawing. */
  edge?: string;
}
/** Dark words on paper. */
export const ink = (x: number, y: number, text: string, s: InkStyle = {}) => words(x, y, text, { edge: 'none', color: COL.ink, ...s });
/** Quieter words on paper. */
export const soft = (x: number, y: number, text: string, s: InkStyle = {}) => ink(x, y, text, { as: 'note', color: COL.soft, ...s });
/** Light words on dusk. */
export const cream = (x: number, y: number, text: string, s: InkStyle = {}) => words(x, y, text, { edge: 'none', ...s });
/** Quieter light words on dusk. */
export const pale = (x: number, y: number, text: string, s: InkStyle = {}) => cream(x, y, text, { as: 'note', color: '#d3c6da', ...s });

/** A name and its smaller lines, with a leader from the point it names. `dusk` is for a dark ground. */
export function tag(at: [number, number] | null, to: [number, number], name: string, subs: string[] = [], o: { dusk?: boolean; anchor?: 'start' | 'middle' | 'end'; color?: string } = {}): SVGElement[] {
  const [x, y] = to;
  const [big, small] = o.dusk ? [cream, pale] : [ink, soft];
  const s = { anchor: o.anchor, ...(o.color ? { color: o.color } : {}) };
  const end = o.anchor === 'middle' ? (at && at[1] < y ? [x, y - 14] : [x, y + 5 + subs.length * 14]) : o.anchor === 'end' ? [x + 5, y - 4] : [x - 5, y - 4];
  const d = at ? `M${at.join(',')} L${end.join(',')}` : '';
  return [
    ...(at ? [svg('path', { d, stroke: o.dusk ? '#1d1526' : '#fbf3e2', 'stroke-width': 3.6, opacity: 0.7 }), svg('path', { d, stroke: o.dusk ? '#fbeedb' : COL.ink, 'stroke-width': 1.3 }), svg('circle', { cx: at[0], cy: at[1], r: 2.8, fill: o.dusk ? '#fbeedb' : COL.ink })] : []),
    big(x, y, name, s), ...subs.map((t, i) => small(x, y + 15 + i * 14, t, { anchor: o.anchor })),
  ];
}
