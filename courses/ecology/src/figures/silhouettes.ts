// The course's animals, as small silhouettes. One path each, drawn once and
// used at any size, on the canvas of a painted scene (`beast`) or in an SVG
// chart (`mark`, `crowd`). All face right, stand on y = 0 and are about 100
// units long. A silhouette always stands for a stated number of animals.

import { svg } from 'didactics/dom';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

export interface Beast {
  /** The filled shape. */
  body: string;
  /** Lines drawn with a pen: antlers. */
  pen?: string;
}

const FAR_LEGS = 'M-26,-40 L-26,-20 L-20,0 L-16,0 L-20,-20 L-14,-38Z M22,-42 L27,-19 L27,0 L31,0 L32,-19 L31,-44Z';

export const BEASTS = {
  reindeer: {
    body: `M-37,0 L-32,0 L-31,-17 L-32,-27 L-25,-38 Q-6,-31 12,-36 L13,-17 L11,0 L16,0 L19,-17 L23,-38 Q34,-44 38,-55 L45,-60 L56,-58 Q61,-61 58,-66 L48,-76 L40,-79 L41,-73 Q30,-66 18,-65 Q-10,-68 -30,-66 Q-41,-64 -42,-50 L-38,-34 L-41,-26 L-37,-16Z ${FAR_LEGS}`,
    pen: 'M43,-76 C32,-90 28,-106 41,-120 M33,-95 L21,-103 M33,-107 L24,-118 M46,-76 C50,-86 58,-88 63,-83',
  },
  grazing: {
    body: `M-37,0 L-32,0 L-31,-17 L-32,-27 L-25,-38 Q-6,-31 12,-36 L13,-17 L11,0 L16,0 L19,-17 L23,-38 Q34,-32 41,-14 L48,-2 Q55,1 58,-4 L57,-12 L51,-24 Q44,-52 24,-65 Q-10,-69 -30,-66 Q-41,-64 -42,-50 L-38,-34 L-41,-26 L-37,-16Z ${FAR_LEGS}`,
    pen: 'M51,-23 C62,-32 70,-46 62,-60 M65,-41 L76,-46 M52,-20 C58,-22 62,-20 65,-15',
  },
  hare: {
    body: 'M-27,0 Q-35,-3 -36,-9 Q-45,-9 -43,-16 Q-41,-20 -36,-18 Q-33,-40 -10,-44 Q4,-46 11,-52 Q12,-58 16,-61 L6,-86 Q5,-97 13,-93 L23,-68 L22,-92 Q25,-101 30,-91 L30,-64 Q42,-58 42,-50 Q39,-43 28,-41 Q27,-26 23,-14 L30,-4 Q31,0 26,0 L15,0 L11,-13 Q5,-8 10,-3 Q10,0 6,0Z',
  },
  lynx: {
    body: 'M-46,0 L-36,0 L-37,-14 L-34,-26 Q-24,-30 -18,-36 Q0,-31 13,-35 L13,-16 L10,0 L21,0 L22,-16 L28,-36 Q32,-38 35,-43 L38,-39 L42,-44 L46,-41 L49,-46 Q57,-48 57,-54 Q57,-63 51,-67 L54,-84 L45,-71 L37,-71 L30,-84 L28,-66 Q20,-61 8,-59 Q-14,-57 -30,-62 Q-42,-64 -46,-58 L-55,-61 Q-59,-54 -53,-51 L-48,-49 Q-50,-36 -46,-27 L-51,-15Z M-26,-36 L-26,-17 L-24,0 L-15,0 L-17,-16 L-12,-34Z M22,-40 L30,-18 L31,0 L41,0 L38,-18 L34,-42Z',
  },
  /** What a crash leaves: ribs and a cast antler. */
  bones: { body: '', pen: 'M-40,-2 Q0,-12 34,-3 M-26,-4 Q-30,-22 -18,-26 M-12,-6 Q-16,-28 -2,-31 M4,-7 Q0,-26 14,-28 M36,-3 L52,-2 M40,-4 Q48,-22 62,-20' },
} as const satisfies Record<string, Beast>;
export type BeastName = keyof typeof BEASTS;

const paths = new Map<BeastName, [Path2D, Path2D]>();

/** One animal on a canvas, `size` units long, its feet at (x, y). */
export function beast(c: Ctx, name: BeastName, x: number, y: number, size: number, color: string, o: { flip?: boolean; pen?: string } = {}): void {
  let p = paths.get(name);
  if (!p) {
    const b: Beast = BEASTS[name];
    paths.set(name, (p = [new Path2D(b.body), new Path2D(b.pen ?? '')]));
  }
  const k = size / 100;
  c.save();
  c.translate(x, y);
  c.scale(o.flip ? -k : k, k);
  c.fillStyle = color;
  c.fill(p[0]);
  c.strokeStyle = o.pen ?? color;
  // Never thinner than a hair, or a far antler is lost.
  c.lineWidth = Math.max(5, 0.55 / k);
  c.lineCap = 'round';
  c.stroke(p[1]);
  c.restore();
}

/** One animal in an SVG drawing, `size` units long, its feet at (x, y). */
export function mark(name: BeastName, x: number, y: number, size: number, color: string): SVGElement {
  const b: Beast = BEASTS[name];
  return svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size / 100})`, 'aria-hidden': 'true' },
    svg('path', { d: b.body, fill: color }), ...(b.pen ? [svg('path', { d: b.pen, fill: 'none', stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round' })] : []));
}

/** A row of animals from (x, y), one for each `each` of `n`; the last is faint in proportion when it stands for part of one. */
export function crowd(name: BeastName, x: number, y: number, n: number, each: number, size: number, gap: number, color: string): SVGElement[] {
  const whole = n / each;
  return Array.from({ length: Math.ceil(whole - 0.05) }, (_, i) => {
    const g = mark(name, x + (i + 0.5) * gap, y, size, color);
    if (whole - i < 1) g.setAttribute('opacity', Math.max(0.25, whole - i).toFixed(2));
    return g;
  });
}
