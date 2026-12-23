// Lesson 8, The gap in the coal: a block of wood under white rot or brown rot,
// and a model of how much wood ends up as coal, with and without fungi that
// can break lignin and with more or less swamp.
//
// The block is for: work out from a block's color and cracks which part of the
// wood was eaten. A marquee: the reader picks a rot and runs the months.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { COL, figure, pick, player, slider, toggles } from './kit';
import { INK, LOOK, mushroom, stipple } from './look';
import { floor, key } from './pieces';
import { paintBlock, paintFloor, PARTS } from './rot-art';

const W = 400;

/** Wood as shares of its dry weight. */
export const WOOD = { cellulose: 0.45, hemicellulose: 0.25, lignin: 0.3 } as const;

/** What is left of each part of a block after `months` of white or brown rot (shares of the fresh block). */
export function rotted(kind: 'white' | 'brown', months: number): { cellulose: number; hemicellulose: number; lignin: number } {
  const k = Math.min(1, months / 24);
  return kind === 'white'
    ? { cellulose: WOOD.cellulose * (1 - 0.85 * k), hemicellulose: WOOD.hemicellulose * (1 - 0.9 * k), lignin: WOOD.lignin * (1 - 0.85 * k) }
    : { cellulose: WOOD.cellulose * (1 - 0.95 * k), hemicellulose: WOOD.hemicellulose * (1 - 0.95 * k), lignin: WOOD.lignin * (1 - 0.1 * k) };
}

export const rotsFigure = figure(['cubes'], (ctx, t) => {
  let kind: 'white' | 'brown' = 'white';
  let months = 0;
  const art: Stage = stage(W, 322, (c: Ctx) => {
    art.still(c, 'floor', (s) => paintFloor(s, W, 322));
    paintBlock(c, kind, months / 24);
    c.fillStyle = fade('#1b0e16', 0.72);
    c.beginPath(); c.roundRect(8, 230, 384, 84, 8); c.fill();
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const r = rotted(kind, months);
    const bar = (y: number, name: string, part: keyof typeof WOOD) => {
      const wide = (v: number) => (190 * v) / 0.45;
      const share = r[part] / WOOD[part];
      return [
        LOOK.cream(18, y + 10, name),
        svg('rect', { x: 118, y, width: wide(WOOD[part]), height: 12, fill: 'none', stroke: INK.pale, 'stroke-width': 1.2, 'stroke-dasharray': '3 2', rx: 2 }),
        svg('rect', { x: 118, y, width: wide(r[part]), height: 12, fill: PARTS[part], rx: 2 }),
        LOOK.cream(384, y + 10, `${Math.round(share * 100)}% left`, { anchor: 'end', color: PARTS[part] }),
      ];
    };
    redraw(g,
      LOOK.cream(14, 34, `Month ${months}`, { as: 'figure' }),
      LOOK.cream(386, 29, months ? `${kind} rot` : 'fresh wood', { as: 'title', anchor: 'end' }),
      ...bar(238, 'cellulose', 'cellulose'), ...bar(258, 'hemicellulose', 'hemicellulose'), ...bar(278, 'lignin', 'lignin'),
      LOOK.pale(118, 307, 'dashed: the fresh block'),
    );
    art.paint();
    f.readout.textContent = months === 0
      ? 'A fresh block of wood: cellulose fibers, hemicellulose between them, and lignin gluing it all together.'
      : kind === 'white'
        ? 'White rot eats all three, lignin included. What is left is pale and stringy or spongy, bleached of the brown lignin.'
        : 'Brown rot takes the cellulose and hemicellulose and leaves the lignin, barely changed. The wood darkens, shrinks and cracks into brown cubes that crumble in the hand.';
    if (kind === 'brown' && months >= 18) t.done();
  };
  const which = pick(['White rot', 'Brown rot'], 0, (i) => { kind = i === 0 ? 'white' : 'brown'; paint(); });
  const ms = slider('Months', 0, 24, 1, months, (v) => `${v}`, (v) => { months = v; paint(); }, 'wood');
  const play = player(ms, ctx, { seconds: 7 });
  f.controls.append(which.node, play.node, ms.node);
  paint();
  return f.node;
});

// ---- How much wood becomes coal ---------------------------------------------------------------------

/**
 * Of the wood a forest drops, the share that ends up buried as peat (and
 * later coal). Wood in a waterlogged swamp barely rots, for want of oxygen;
 * wood on dry ground rots, and with no fungus able to break lignin its lignin
 * is left behind to be buried.
 */
export function buried(swamp: number, whiteRot: boolean): number {
  const wet = swamp * 0.6;
  const dry = (1 - swamp) * (whiteRot ? 0.003 : WOOD.lignin * 0.25);
  return wet + dry;
}

export const coalFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 256, 5);
  const g = svg('g');
  f.svg.append(g);
  let swamp = 0.05;
  let white = true;
  let sawFungi = false;
  let sawSwamp = false;
  const ref = buried(0.05, true);
  const land = 78;
  const X = (times: number) => 14 + times * 30;
  const logs = Array.from({ length: 12 }, (_, i) => 26 + i * 30.8);
  const paint = () => {
    const ratio = buried(swamp, white) / ref;
    const wet = (swamp * 0.6) / ref;
    const shore = 12 + 376 * swamp;
    const log = (x: number, y: number, fill: string, extra = {}) => svg('g', extra, svg('rect', { x: x - 12, y: y - 7, width: 24, height: 7.5, rx: 3, fill }), svg('ellipse', { cx: x + 11, cy: y - 3.3, rx: 2.4, ry: 3.6, fill: '#d9b48c' }));
    redraw(g,
      // The land: trees everywhere, logs sunk in the swamp or lying on dry ground.
      ...floor(land, 40, 12, 376),
      svg('rect', { x: 12, y: land - 2, width: shore - 12, height: 42, fill: '#8fb0b8' }),
      stipple([12, land + 4, Math.max(1, shore - 12), 35], (_, y) => (y - land) / 60, '#274a58', { size: 1.3, gap: 3, opacity: 0.6 }),
      svg('path', { d: `M12,${land - 2}H${shore}`, stroke: COL.water, 'stroke-width': 2 }),
      ...logs.flatMap((x, i) => [
        svg('path', { d: `M${x + 14},${land} v-26`, stroke: COL.wood, 'stroke-width': 2.6 }),
        svg('ellipse', { cx: x + 14, cy: land - 33 - (i % 3) * 2, rx: 9.5, ry: 13, fill: i % 2 ? '#7fa55f' : '#6d9450' }),
      ]),
      ...logs.map((x) => (x < shore - 4
        ? log(x, land + 30, COL.wood)
        : white ? svg('g', {}, svg('rect', { x: x - 12, y: land + 13, width: 24, height: 7.5, rx: 3, fill: 'none', stroke: INK.soft, 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }), mushroom(x + 2, land + 14, 12)) : log(x, land + 21, COL.lignin))),
      LOOK.ink(12, 20, `swamp ${Math.round(swamp * 100)}%`, { color: LOOK.deep(COL.water) }),
      LOOK.ink(388, 20, 'dry ground', { anchor: 'end', color: LOOK.deep(COL.leaf) }),
      LOOK.soft(12, land + 57, 'sunk logs do not rot'),
      LOOK.soft(388, land + 57, white ? 'white rot clears dry logs' : 'the lignin of dry logs stays', { anchor: 'end' }),
      // What gets buried, from each place, against a world like today's.
      LOOK.ink(12, 164, 'coal formed'),
      LOOK.ink(388, 174, `${ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)}×`, { as: 'figure', anchor: 'end' }),
      svg('rect', { x: X(0), y: 182, width: X(12) - X(0), height: 24, fill: '#ffffff', opacity: 0.4 }),
      svg('rect', { x: X(0), y: 182, width: X(wet) - X(0), height: 24, fill: COL.water }),
      svg('rect', { x: X(wet), y: 182, width: X(ratio) - X(wet), height: 24, fill: COL.lignin }),
      svg('path', { d: `M${X(0)},206H${X(12)}`, stroke: INK.ink, 'stroke-width': 1.3 }),
      svg('path', { d: `M${X(1)},176v34`, stroke: INK.ink, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }),
      ...[1, 4, 8, 12].map((n) => LOOK.soft(X(n), 222, `${n}×`, { anchor: n === 12 ? 'end' : 'middle' })),
      LOOK.soft(X(1) + 16, 222, 'like today', { color: INK.ink }),
      ...key(12, 246, [{ text: 'from swamp', color: COL.water, as: 'patch' }, { text: 'from lignin left on dry ground', color: COL.lignin, as: 'patch' }], 24),
    );
    if (!white) sawFungi = true;
    if (white && swamp >= 0.3) sawSwamp = true;
    f.readout.textContent = !white && swamp < 0.15
      ? `With no fungus able to break lignin, the lignin of every log on dry ground is left to be buried, and coal forms ${ratio.toFixed(0)} times as fast even with little swamp. This is Floudas's idea.`
      : white && swamp >= 0.3
        ? `With white rot everywhere, dry-ground wood rots away; but where a third or more of the land is waterlogged swamp, wood is buried before it can rot, and coal still forms ${ratio.toFixed(0)} times as fast. This is Nelsen's answer.`
        : !white
          ? `No white rot and a lot of swamp at once: coal forms ${ratio.toFixed(0)} times as fast. Compare the two colors in the bar to see which does more.`
          : 'Change the swamp and the fungi to see two ways to get a lot of coal: wet ground that stops all rot, or a world where nothing could rot lignin.';
    if (sawFungi && sawSwamp) t.done();
  };
  const sw = slider('Swampy land', 0.02, 0.6, 0.01, swamp, (v) => `${Math.round(v * 100)}%`, (v) => { swamp = v; paint(); }, 'water');
  const wr = toggles(['White rot fungi exist'], [true], (v) => { white = v[0]; paint(); });
  f.controls.append(wr.node, sw.node);
  paint();
  return f.node;
});
