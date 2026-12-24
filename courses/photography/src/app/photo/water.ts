// Moving water in a photograph. A depth map can say how far off the creek is,
// but the rocks beside it are just as far, so it cannot say what moves. Here
// the falls and riffles of a photo are outlined by hand, each with the way it
// runs, and only what is inside them smears: drops at a fast shutter, threads
// as it slows, mist when it stays open for seconds.

import { makeRng } from 'didactics/rng';

interface Run { flow: readonly [number, number]; edge: readonly (readonly [number, number])[] }

/** Outlines in the photo's own pixels, by photo id. */
const WATER: Record<string, readonly Run[]> = {
  'running-water-01': [
    { flow: [0.16, 1], edge: [[545, 418], [562, 422], [592, 458], [612, 505], [628, 560], [662, 574], [668, 600], [640, 613], [596, 608], [572, 575], [566, 520], [556, 470]] },
    { flow: [0.05, 1], edge: [[515, 275], [548, 271], [552, 310], [558, 342], [530, 351], [503, 334]] },
    { flow: [-0.2, 1], edge: [[822, 430], [834, 426], [848, 446], [828, 480], [828, 540], [800, 540], [802, 500]] },
    { flow: [-1, 0.15], edge: [[795, 375], [864, 378], [860, 392], [834, 414], [806, 410]] },
    { flow: [-1, -0.3], edge: [[946, 403], [1008, 418], [1088, 452], [1060, 471], [952, 450]] },
    { flow: [1, 0.12], edge: [[830, 545], [900, 552], [940, 564], [900, 572], [842, 565]] },
    { flow: [1, 0.1], edge: [[438, 612], [498, 614], [510, 636], [440, 645]] },
    { flow: [0.5, 1], edge: [[284, 426], [308, 430], [328, 461], [306, 468]] },
  ],
};

export const hasWater = (id: string): boolean => Object.hasOwn(WATER, id);

/** Draw the water of photo `id` over a canvas that shows it at `k` canvas pixels a photo pixel from (x, y), having moved `moved` canvas pixels. */
export function paintWater(ctx: CanvasRenderingContext2D, id: string, k: number, x: number, y: number, moved: number): void {
  const { width: w, height: h } = ctx.canvas;
  const layer = document.createElement('canvas');
  layer.width = w; layer.height = h;
  const c = layer.getContext('2d')!;
  c.lineCap = 'round';
  const rng = makeRng(31);
  // As the drops draw out they thin into one another.
  const long = Math.min(1, moved / 60);
  for (const { flow, edge } of WATER[id]) {
    const pts = edge.map(([px, py]) => [(px - x) * k, (py - y) * k] as const);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const size = Math.hypot(...flow);
    const [fx, fy] = [flow[0] / size, flow[1] / size];
    c.save();
    c.beginPath();
    pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
    c.clip();
    const count = Math.round(((x1 - x0) * (y1 - y0)) / 11);
    for (let i = 0; i < count; i++) {
      const [px, py, t] = [x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), rng()];
      const half = Math.min(moved, 160) / 2;
      c.lineWidth = 0.9 + rng() * 1.7;
      c.strokeStyle = t < 0.62 ? `rgba(246,250,252,${0.95 - 0.72 * long})` : `rgba(58,66,68,${0.7 - 0.6 * long})`;
      c.beginPath();
      c.moveTo(px - fx * half, py - fy * half);
      c.lineTo(px + fx * half + 0.01, py + fy * half);
      c.stroke();
    }
    c.restore();
  }
  ctx.save();
  ctx.filter = long > 0.3 ? `blur(${(1.6 * long).toFixed(1)}px)` : 'none';
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}
