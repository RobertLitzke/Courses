// Your hand is a ruler: what the reader should work out is which floor a
// lumpy layer is on, from how wide one lump looks against a hand at arm's
// length. A marquee: an evening sky seen high overhead, drawn to one scale of
// degrees, so the lumps and the hand can be compared by eye. No guess.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { genus } from '../../core/clouds';
import { angularSize, layerBySize } from '../../core/sky';
import { fade, glow, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { closedHand } from './hand-art';
import { figure, height, slider } from './kit';
import { INK, NIGHT, TONES, type Pt } from './look';

const [W, H, PX] = [400, 344, 9]; // PX: drawing units to a degree, so about 44° of sky across
/** The lump that is measured, and the hand's first finger. */
const [MX, MY] = [152, 128];
const [HX, HY] = [278, 176];

export const handFigure = figure(['all'], (ctx, t) => {
  let pieceM = 250;
  let layerM = 4000;
  const seen = new Set<string>();
  // High in the sky, about 60° up, a cloud is a little farther off than it is high.
  const angle = () => angularSize(pieceM, layerM / Math.sin(Math.PI / 3));
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });

  function sky(c: Ctx): void {
    c.fillStyle = ramp(c, 60, 0, W - 60, H, [[0, '#2b2560'], [0.4, '#54408a'], [0.75, '#8d5b93'], [1, '#c67f86']]);
    c.fillRect(0, 0, W, H);
    ['#6c56a4', '#4c3f86', '#a26c9d', '#7d5290', '#d08e8f'].forEach((color, i) => {
      const [y, a, b] = [H * (0.1 + i * 0.19), wander(30 + i, 150), wander(60 + i, 120)];
      sweep(c, Array.from({ length: 21 }, (_, k): Pt => [k * 20, y + a(k * 20) * 12]));
      sweep(c, Array.from({ length: 21 }, (_, k): Pt => [W - k * 20, y + 26 + b(W - k * 20) * 12]), true);
      c.closePath();
      c.fillStyle = fade(color, 0.34);
      c.fill();
    });
  }

  function lumps(c: Ctx): void {
    const deg = angle();
    const wide = deg * PX;
    // High pieces are thin and glow all through; lower ones are thick, with gray bellies.
    const belly = deg < 1 ? 0 : deg <= 5 ? 0.62 : 1;
    const [dx, dy] = [wide * 1.22, wide * 0.98];
    const [nx, ny] = [Math.ceil(W / dx) + 2, Math.ceil(H / dy) + 2];
    for (let j = -ny; j <= ny; j++) {
      for (let i = -nx; i <= nx; i++) {
        const rng = makeRng((i + 200) * 517 + (j + 200) * 31 + 5);
        const own = i === 0 && j === 0;
        const x = MX + (i + (j % 2 ? 0.5 : 0)) * dx + (own ? 0 : (rng() - 0.5) * dx * 0.2);
        const y = MY + j * dy + (own ? 0 : (rng() - 0.5) * dy * 0.2);
        if (x < -wide || x > W + wide || y < -wide || y > H + wide) continue;
        const r = (wide / 2) * (own ? 1 : 0.86 + rng() * 0.2);
        if (r < 3.2) {
          c.fillStyle = TONES.lit;
          c.beginPath();
          c.ellipse(x, y, r, r * 0.78, 0, 0, 7);
          c.fill();
          continue;
        }
        // A ragged round of small bulges, bright at the rim where the cloud is thin.
        const n = r < 12 ? 8 : 13;
        const bulge = Array.from({ length: n }, (_, k) => { const a = ((k + rng() * 0.8) / n) * 2 * Math.PI; const q = 0.2 + 0.24 * rng(); return [Math.cos(a) * (1 - q), Math.sin(a) * (1 - q) * 0.84, q] as const; });
        const put = (k: number, ox: number, oy: number, color: string) => {
          c.fillStyle = color;
          c.beginPath();
          c.ellipse(x + ox * r, y + oy * r, r * 0.78 * k, r * 0.66 * k, 0, 0, 7);
          c.fill();
          for (const [a, b, q] of bulge) {
            const [px, py, pr] = [x + (a * k + ox) * r, y + (b * k + oy) * r, q * r * (0.6 + 0.4 * k)];
            c.beginPath();
            c.arc(px, py, pr, 0, 7);
            c.fill();
          }
        };
        put(1, 0, 0, TONES.lit);
        if (belly) {
          put(0.86, -0.05, 0.05, TONES.mid);
          put(0.68, -0.09, 0.09, belly > 0.9 ? '#c0a4cb' : '#d9b9d0');
          if (r > 12) put(0.46, -0.12, 0.13, belly > 0.9 ? '#8f7cb4' : '#b9a0ca');
          if (belly > 0.9) glow(c, x - r * 0.12, y + r * 0.13, r * 0.6, '#6a5a98', 0.7, 0.8);
        }
      }
    }
  }

  function draw(c: Ctx): void {
    art.still(c, 'sky', sky);
    art.still(c, 'lumps', lumps, { key: `${pieceM} ${layerM}` });
    c.fillStyle = ramp(c, 0, 246, 0, 292, [[0, fade('#241c4c', 0)], [1, fade('#241c4c', 0.88)]]);
    c.fillRect(0, 246, W, H - 246);
    art.still(c, 'hand', (p) => closedHand(p, HX, HY, PX));
  }

  const live = svg('g');
  const plate = (x: number, y: number, w: number, tall = 19) => svg('rect', { x, y: y - 14, width: w, height: tall, rx: 5, fill: '#2c2458', opacity: 0.82 });
  const mark = (a: number, b: number, y: number, s: 1 | -1) => svg('path', { d: `M${a},${y + s * 7} V${y} H${b} V${y + s * 7}`, fill: 'none', stroke: INK.cream, 'stroke-width': 2 });
  const dark = (a: number, b: number, y: number) => { const m = mark(a, b, y, 1); m.setAttribute('stroke', '#2c2458'); m.setAttribute('stroke-width', '5.5'); return m; };
  const F3 = 5 * PX;
  art.svg.append(live,
    mark(HX, HX + F3, HY - 8, 1), plate(HX - 32, HY - 18, 114), words(HX + F3 / 2, HY - 18, 'three fingers 5°', { anchor: 'middle' }),
    plate(HX - 102, HY + 66, 62), words(HX - 71, HY + 66, 'thumb 2°', { anchor: 'middle' }),
    plate(HX + 62, HY + 32, 52), words(HX + 88, HY + 32, 'nail 1°', { anchor: 'middle' }),
  );
  const paint = () => {
    const deg = angle();
    const kind = layerBySize(deg);
    const wide = deg * PX;
    seen.add(kind);
    const says = `${deg < 10 ? deg.toFixed(1) : deg.toFixed(0)}°`;
    const name = genus(kind).name.toLowerCase();
    const y = Math.max(34, MY - Math.max(wide * 0.45, 8) - 8);
    const half = Math.min(wide / 2, 144);
    redraw(live,
      dark(MX - half, MX + half, y), mark(MX - half, MX + half, y, 1),
      plate(MX - 52, y - 9, 104), words(MX, y - 9, `one lump ${says}`, { anchor: 'middle', color: NIGHT.sun }),
      words(14, H - 34, name, { as: 'title' }),
      words(14, H - 16, `by its size: the ${kind === 'cirrocumulus' ? 'high' : kind === 'altocumulus' ? 'middle' : 'low'} floor`, { as: 'note', color: INK.pale }),
    );
    // The rule goes by size alone, so a layer set off its usual floor misleads it.
    const odd = (kind === 'altocumulus' && layerM > 7000) || (kind === 'stratocumulus' && layerM > 2500) ? ' Real lumps this high up are smaller.' : (kind === 'cirrocumulus' && layerM < 5000) || (kind === 'altocumulus' && layerM < 2000) ? ' Real lumps this low down are bigger.' : '';
    f.readout.textContent = `Each lump looks ${says} wide: ${deg < 1 ? 'smaller than your little-finger nail' : deg < 1.6 ? 'between your nail and your thumb' : deg <= 2.5 ? 'about a thumb' : deg <= 5 ? 'between a thumb and three fingers' : deg < 9 ? 'wider than three fingers' : 'a fist or more'}. Call it ${name}.${odd}`;
    art.paint();
    if (t.goal === 'all' && seen.size === 3) t.done();
  };
  f.controls.append(
    slider('Layer height', 500, 10000, 100, layerM, (v) => height(v, ctx.save.units), (v) => { layerM = v; paint(); }, 'ink').node,
    slider('Lump size', 50, 800, 10, pieceM, (v) => `${v} m across`, (v) => { pieceM = v; paint(); }, 'ink').node,
  );
  paint();
  return f.node;
});
