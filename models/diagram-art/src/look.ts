// A course's look. The app's rules are the same everywhere and live here: a
// quiet grained ground, words in four voices, one box of controls and one
// readout under the drawing. What a course may choose for itself is a short
// list, the LookSpec: its two grounds, the inks that read on them, and the
// colors of its light. `look(spec)` gives back the frame, the still and the
// words with those filled in, so a drawing only says which ground it is on.

import { svg } from 'didactics/dom';
import { frame as plainFrame, type Frame } from 'didactics/figure';
import { sheet, stillSheet, DUSK, PAPER } from './sheet';
import { words, type Voice } from './type';
import { readable } from './tone';

export type Ground = readonly [top: string, bottom: string];

export interface LookSpec {
  /** The ground for charts and flat drawings: light. */
  paper: Ground;
  /** The ground for sections, night and things with light on them: dark. */
  dusk: Ground;
  /** Words on the light ground, and the quieter words. */
  ink: string;
  soft: string;
  /** Words on the dark ground, and the quieter words. */
  cream: string;
  pale: string;
  /** How strong the grain is on an everyday ground, 0 to 1. */
  grain: number;
}

export interface InkStyle {
  as?: Voice;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  /** A thin band of the ground behind the letters, over a busy drawing. */
  edge?: string;
}

/** What every course starts from. */
export const BASE: LookSpec = { paper: PAPER, dusk: DUSK, ink: '#2b2320', soft: '#6a5d55', cream: '#fbeedb', pale: '#d3c6da', grain: 0.5 };

export function look(choices: Partial<LookSpec> = {}) {
  const s: LookSpec = { ...BASE, ...choices };
  type Say = (x: number, y: number, text: string, o?: InkStyle) => SVGElement;
  const voice = (color: string, as: Voice): Say => (x, y, text, o = {}) => words(x, y, text, { edge: 'none', color, as, ...o });
  /** Words on paper, quieter words on paper, words on dusk, quieter words on dusk. */
  const [ink, soft, cream, pale] = [voice(s.ink, 'name'), voice(s.soft, 'note'), voice(s.cream, 'name'), voice(s.pale, 'note')];
  return {
    ...s,
    ink, soft, cream, pale,
    /** The four inks as colors, for lines and marks. */
    color: { ink: s.ink, soft: s.soft, cream: s.cream, pale: s.pale },
    /** A palette color dark enough for words and thin lines on the light ground. */
    deep: (hex: string): string => readable(hex, s.paper, s.ink),
    /** The same hue light enough for the dark ground. */
    lit: (hex: string): string => readable(hex, s.dusk, s.cream),
    /** A live figure's frame, its drawing `w` by `h` on `ground`. */
    frame(w: number, h: number, lines = 3, ground: Ground = s.paper): Pick<Frame, 'node' | 'svg' | 'controls' | 'readout'> {
      const art = sheet(w, h, ...ground, s.grain);
      return { ...plainFrame({ drawing: art.node, lines }), svg: art.svg };
    },
    /** A still, `w` by `h` on `ground`. */
    still: (w: number, h: number, ground: Ground = s.paper) => stillSheet(w, h, ground, s.grain),
    /** A name and its smaller lines, with a leader from the point it names. `dusk` is for the dark ground. */
    tag(at: readonly [number, number] | null, to: readonly [number, number], name: string, subs: readonly string[] = [], o: { dusk?: boolean; anchor?: 'start' | 'middle' | 'end'; color?: string } = {}): SVGElement[] {
      const [x, y] = to;
      const [big, small] = o.dusk ? [cream, pale] : [ink, soft];
      const [line, edge] = o.dusk ? [s.cream, s.dusk[0]] : [s.ink, s.paper[0]];
      const end = o.anchor === 'middle' ? (at && at[1] < y ? [x, y - 14] : [x, y + 5 + subs.length * 14]) : o.anchor === 'end' ? [x + 5, y - 4] : [x - 5, y - 4];
      const d = at ? `M${at.join(',')} L${end.join(',')}` : '';
      return [
        ...(at ? [svg('path', { d, stroke: edge, 'stroke-width': 3.6, opacity: 0.7 }), svg('path', { d, stroke: line, 'stroke-width': 1.3 }), svg('circle', { cx: at[0], cy: at[1], r: 2.8, fill: line })] : []),
        big(x, y, name, { anchor: o.anchor, ...(o.color ? { color: o.color } : {}) }), ...subs.map((t, i) => small(x, y + 15 + i * 14, t, { anchor: o.anchor })),
      ];
    },
  };
}
