// Plants, water animals and insects as plain silhouettes for SVG figures,
// beside the four-legged ones in silhouettes.ts. Each is about 100 units long
// (trees 100 tall), stands on y = 0 or, for what floats, is centered on it.

import { svg } from 'didactics/dom';

const SHAPES = {
  elephant: 'M-44,-34 Q-50,-62 -24,-68 Q-4,-73 12,-68 Q20,-78 34,-74 Q50,-70 50,-52 Q50,-40 53,-26 Q55,-13 62,-11 L63,-5 Q50,-3 46,-20 L41,-37 Q37,-32 31,-33 L30,0 L17,0 L15,-24 Q0,-20 -14,-23 L-17,0 L-31,0 L-33,-20 Q-38,-12 -38,0 L-46,0 Q-47,-16 -43,-26 L-48,-14 L-51,-15 Q-51,-28 -44,-34Z',
  fish: 'M-50,-15 L-32,-3 Q-8,-19 20,-15 Q42,-11 50,0 Q42,11 20,14 Q-8,17 -32,4 L-50,16 L-43,0Z M-4,-16 L8,-25 L18,-15Z M0,14 L4,23 L14,14Z',
  flea: 'M14,-42 Q-24,-46 -30,-8 Q-32,16 -14,30 L-24,52 L-4,36 Q26,30 28,-6 Q28,-22 20,-30 L44,-48 L38,-52 L18,-36Z',
  spruce: 'M0,-100 L9,-78 L5,-79 L15,-56 L9,-58 L21,-34 L13,-36 L26,-11 L4,-13 L4,0 L-4,0 L-4,-13 L-26,-11 L-13,-36 L-21,-34 L-9,-58 L-15,-56 L-5,-79 L-9,-78Z',
  bush: 'M-3,0 L-14,-22 Q-46,-18 -46,-42 Q-46,-62 -28,-64 Q-24,-86 0,-84 Q22,-88 28,-66 Q48,-64 46,-42 Q46,-20 16,-22 L4,0Z',
  star: 'M0,-50 Q6,-16 15,-20 Q30,-24 48,-15 Q22,0 24,10 Q26,26 29,40 Q4,24 0,24 Q-4,24 -29,40 Q-26,26 -24,10 Q-22,0 -48,-15 Q-30,-24 -15,-20 Q-6,-16 0,-50Z',
  ant: 'M-18,0 a17,12 0 1 0 -34,0 a17,12 0 1 0 34,0Z M14,0 a16,6 0 1 0 -32,0 a16,6 0 1 0 32,0Z M42,-1 a14,11 0 1 0 -28,0 a14,11 0 1 0 28,0Z M-8,-3 L-24,-30 L-19,-31 L-1,-4Z M0,-3 L2,-32 L7,-31 L7,-4Z M8,-3 L28,-29 L32,-26 L14,-3Z M-8,3 L-24,30 L-19,31 L-1,4Z M0,3 L2,32 L7,31 L7,4Z M8,3 L28,29 L32,26 L14,3Z M36,-6 L56,-20 L58,-16 L39,-2Z M36,4 L56,18 L58,14 L39,0Z',
  otter: 'M-50,-4 Q-47,-17 -39,-10 Q-37,-19 -29,-10 Q-8,-17 16,-12 Q21,-26 35,-25 Q51,-23 49,-6 Q46,7 27,7 Q-10,15 -36,7 Q-48,5 -50,-4Z',
  urchin: 'M0,-20 L4,-46 L8,-18 L24,-38 L20,-12 L46,-20 L24,-2 L48,8 L22,8 L36,30 L14,18 L10,44 L2,20 L-10,44 L-10,18 L-34,32 L-20,8 L-48,10 L-24,-2 L-46,-18 L-20,-12 L-26,-36 L-9,-18Z',
  broadleaf: 'M-4,0 L-5,-32 Q-34,-28 -37,-52 Q-40,-76 -18,-83 Q-8,-102 11,-97 Q35,-92 35,-68 Q43,-40 15,-34 L4,-31 L4,0Z',
  birch: 'M-3,0 L-3,-24 Q-21,-24 -21,-50 Q-20,-86 0,-100 Q20,-86 21,-50 Q21,-24 3,-24 L3,0Z',
  pine: 'M-3.5,0 L-3.5,-44 Q-26,-40 -25,-54 Q-23,-62 -14,-62 Q-24,-72 -12,-78 Q-12,-94 1,-100 Q14,-92 12,-79 Q24,-74 15,-63 Q27,-62 26,-52 Q24,-42 3.5,-44 L3.5,0Z',
  bear: 'M-44,0 L-30,0 L-29,-16 Q-26,-24 -14,-22 Q2,-20 12,-24 L13,0 L27,0 L28,-20 Q34,-26 38,-30 Q48,-28 56,-30 Q60,-34 56,-39 L46,-46 Q46,-53 40,-54 Q36,-54 35,-50 Q28,-56 14,-58 Q-10,-64 -30,-58 Q-48,-52 -48,-34 Q-49,-18 -44,0Z',
  bird: 'M-50,-10 L-24,-24 Q-10,-46 14,-47 Q18,-60 31,-60 Q43,-60 46,-50 L57,-44 L45,-40 Q42,-22 22,-13 L22,0 L18,0 L17,-11 Q14,-10 8,-10 L8,0 L4,0 L3,-9 Q-4,-8 -24,-11Z',
  grass: 'M-3,0 Q-12,-30 -34,-52 Q-10,-38 -3,-14 Q-6,-52 -14,-84 Q2,-56 2,-16 Q8,-50 24,-74 Q16,-44 7,-12 Q18,-32 38,-42 Q18,-24 7,0Z',
  shark: 'M-50,-20 L-34,-4 Q-10,-13 4,-12 L16,-29 L20,-11 Q40,-9 50,-1 Q38,8 16,8 L4,20 L4,8 Q-14,7 -34,3 L-44,14 L-40,-1Z',
  cell: 'M-50,0 Q-46,-15 -14,-17 Q26,-19 44,-10 Q53,-3 46,6 Q30,17 -8,16 Q-44,13 -50,0Z',
  beetle: 'M0,-46 Q10,-46 11,-36 Q24,-30 25,-6 Q26,30 0,42 Q-26,30 -25,-6 Q-24,-30 -11,-36 Q-10,-46 0,-46Z M22,-22 L44,-34 L46,-30 L24,-15Z M25,0 L48,2 L48,7 L25,6Z M20,22 L42,38 L39,42 L17,27Z M-22,-22 L-44,-34 L-46,-30 L-24,-15Z M-25,0 L-48,2 L-48,7 L-25,6Z M-20,22 L-42,38 L-39,42 L-17,27Z',
} as const;
export type ShapeName = keyof typeof SHAPES;

/** One silhouette, `size` units long, at (x, y); `turn` in degrees, `flip` to face left. */
export const shape = (name: ShapeName, x: number, y: number, size: number, color: string, o: { turn?: number; flip?: boolean; tall?: number } = {}): SVGElement => {
  const k = size / 100;
  return svg('path', { d: SHAPES[name], fill: color, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${o.turn ?? 0}) scale(${((o.flip ? -k : k)).toFixed(4)} ${(k * (o.tall ?? 1)).toFixed(4)})` });
};

/** A row of silhouettes, one for each `each` of `n`; the last is faint in proportion when it stands for part of one. */
export function row(name: ShapeName, x: number, y: number, n: number, each: number, size: number, gap: number, color: string): SVGElement[] {
  const whole = n / each;
  return Array.from({ length: Math.max(0, Math.ceil(whole - 0.05)) }, (_, i) => {
    const g = shape(name, x + (i + 0.5) * gap, y, size, color);
    if (whole - i < 1) g.setAttribute('opacity', Math.max(0.3, whole - i).toFixed(2));
    return g;
  });
}
