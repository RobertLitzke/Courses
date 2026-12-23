// Lesson 8: how a loom stores a pattern. The reader paints a motif on a grid
// of warp threads (columns) and picks (rows), or loads one. On a shaft loom
// every warp thread that behaves differently needs its own shaft, so the
// figure counts the distinct columns: a mirror-symmetric motif needs about
// half as many as a lopsided one. On a drawloom the warp is tied in cords and
// a second worker, the drawboy, pulls one prepared bundle (a lash) per pick,
// so the number of kinds of thread no longer matters; what is stored is one
// lash per row, and the cost is a second worker on every pick.
// A marquee: the reader should be able to work out what each loom has to
// remember, by changing the cloth and watching the store beside it. Whatever
// the loom, the right half has a mark across for every warp thread.
// Goal 'many': a motif that needs ten or more shafts, seen on both looms.
// Goal 'cards' (lesson 18) adds a third loom, the Jacquard: every warp thread
// has its own hook, and one punched card per pick says which hooks rise, so
// the deck replaces both the extra shafts and the drawboy. Done when the
// reader changes a square on the Jacquard and sees its card change.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, pills } from 'didactics/figure';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { COL, figure } from './kit';
import { LIT, LOOK, stitch, yarn, type Pt } from './look';

export const COLS = 16;
export const ROWS = 12;
export type Motif = boolean[][];

const art = (rows: string[]): Motif => rows.map((r) => [...r].map((c) => c === '#'));

export const MOTIFS: Record<string, Motif> = {
  Diamond: art([
    '................',
    '.......##.......',
    '......####......',
    '.....##..##.....',
    '....##....##....',
    '...##..##..##...',
    '...##..##..##...',
    '....##....##....',
    '.....##..##.....',
    '......####......',
    '.......##.......',
    '................',
  ]),
  Bird: art([
    '................',
    '..........##....',
    '.........####...',
    '.........#.###..',
    '..#.....#####...',
    '..##...#####....',
    '...########.....',
    '....#######.....',
    '.....#####......',
    '......#..#......',
    '.....##..##.....',
    '................',
  ]),
};

/** How many shafts a shaft loom needs: one for each different column (a thread that rises on a different set of picks). */
export function shaftsNeeded(m: Motif): number {
  const kinds = new Set<string>();
  for (let c = 0; c < COLS; c++) kinds.add(m.map((row) => (row[c] ? '1' : '0')).join(''));
  return kinds.size;
}

/** Threads raised on each pick: the cords the drawboy pulls. */
export const cordsPerPick = (m: Motif): number[] => m.map((row) => row.filter(Boolean).length);

const [W, H] = [400, 286];
const CELL = 14;
const [GX, GY] = [14, 60];
/** The right half: one mark across for each warp thread, whatever the loom, and one row for each thing it stores. */
const [PX, PITCH] = [256, 7.3];
const CREAM = '#f1e6cc';

/** Holes punched in a Jacquard deck for a motif: one per raised thread on each card. */
export const holesPunched = (m: Motif): number => cordsPerPick(m).reduce((a, b) => a + b, 0);

/** The shafts a motif needs: the threads on each, in the order the first of them comes. */
export function shafts(m: Motif): number[][] {
  const kinds = new Map<string, number[]>();
  for (let c = 0; c < COLS; c++) {
    const key = m.map((row) => (row[c] ? '1' : '0')).join('');
    kinds.set(key, [...(kinds.get(key) ?? []), c]);
  }
  return [...kinds.values()];
}

type Loom = 'shaft' | 'draw' | 'jacquard';

/** The cloth, close enough to see each float: a raised warp thread lies on top in blue, and the weft covers the rest. */
function cloth(c: Ctx, m: Motif): void {
  const [w, h] = [COLS * CELL, ROWS * CELL];
  for (const d of [9, 6, 3]) { c.fillStyle = fade('#070a20', 0.2); c.fillRect(GX - 3 + d * 0.5, GY - 3 + d, w + 6, h + 6); }
  c.fillStyle = '#0d1232';
  c.fillRect(GX - 3, GY - 3, w + 6, h + 6);
  // Each crossing in the dark of its own thread, so the motif reads as solid color from farther off.
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    c.fillStyle = m[r][k] ? mix(LIT.warp, '#0d1130', 0.36) : mix(LIT.weft, '#0d1130', 0.42);
    c.fillRect(GX + k * CELL, GY + r * CELL, CELL + 0.3, CELL + 0.3);
  }
  const [warp, weft]: [Pt[][], Pt[][]] = [[], []];
  const run = (on: (i: number) => boolean, n: number, add: (from: number, to: number) => void) => {
    for (let i = 0; i < n; i++) if (on(i)) { const from = i; while (i + 1 < n && on(i + 1)) i++; add(from, i); }
  };
  for (let r = 0; r < ROWS; r++) run((k) => !m[r][k], COLS, (a, b) => { const y = GY + (r + 0.5) * CELL; weft.push([[GX + a * CELL + 4, y], [GX + (b + 1) * CELL - 4, y]]); });
  for (let k = 0; k < COLS; k++) run((r) => m[r][k], ROWS, (a, b) => { const x = GX + (k + 0.5) * CELL; warp.push([[x, GY + a * CELL + 4], [x, GY + (b + 1) * CELL - 4]]); });
  yarn(c, weft, 10.4, LIT.weft);
  yarn(c, warp, 10.4, LIT.warp);
}

/** What this loom keeps the pattern in: shafts, lashes or cards. */
function store(c: Ctx, m: Motif, loom: Loom, changed: number): void {
  const wide = COLS * PITCH;
  const x = (k: number) => PX + (k + 0.5) * PITCH;
  if (loom === 'shaft') {
    const all = shafts(m);
    const tall = (ROWS * CELL) / Math.max(12, all.length);
    all.forEach((threads, i) => {
      const y = GY + (i + 0.5) * tall;
      const dye = i < 4 ? LIT.cloth : '#d98a3c';
      // A bar of the frame, with a heddle hanging from it for each thread it carries.
      c.fillStyle = ramp(c, 0, y - 3, 0, y + 1, [[0, mix(dye, '#ffffff', 0.45)], [1, mix(dye, '#0d1130', 0.35)]]);
      c.fillRect(PX - 2, y - 3, wide + 4, 3.4);
      for (const k of threads) {
        c.strokeStyle = CREAM; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x(k), y); c.lineTo(x(k), y + tall - 5); c.stroke();
        c.fillStyle = CREAM; c.beginPath(); c.arc(x(k), y + 2.4, 2.5, 0, 7); c.fill();
      }
    });
    return;
  }
  for (let r = 0; r < ROWS; r++) {
    const y = GY + (r + 0.5) * CELL;
    if (loom === 'jacquard') {
      c.fillStyle = fade('#070a20', 0.45);
      c.fillRect(PX - 2, y - 4.2, wide + 6, CELL - 2.4);
      c.fillStyle = ramp(c, 0, y - 6, 0, y + 6, [[0, '#f6e9c9'], [1, '#d9c497']]);
      c.fillRect(PX - 4, y - 5.8, wide + 8, CELL - 2.4);
      for (let k = 0; k < COLS; k++) {
        c.fillStyle = m[r][k] ? '#141a44' : fade('#a08a5c', 0.55);
        c.beginPath(); c.arc(x(k), y, m[r][k] ? 2.9 : 1, 0, 7); c.fill();
      }
      if (r === changed) { c.strokeStyle = '#ee9d49'; c.lineWidth = 2.4; c.strokeRect(PX - 5, y - 7, wide + 10, CELL); }
      continue;
    }
    // A lash: a string that gathers just the cords this pick lifts.
    const on = m[r].flatMap((v, k) => (v ? [k] : []));
    c.strokeStyle = fade(CREAM, 0.28); c.lineWidth = 1;
    c.beginPath(); for (let k = 0; k < COLS; k++) { c.moveTo(x(k), y - 6); c.lineTo(x(k), y + 6); } c.stroke();
    if (!on.length) continue;
    yarn(c, [[[x(on[0]), y + 2], [PX + wide + 1, y + 2]]], 2.8, '#d98a3c', { edge: 1 });
    c.lineCap = 'round';
    for (const [dye, w] of [['#0a0d26', 5], ['#ee9d49', 3.4]] as const) { c.strokeStyle = dye; c.lineWidth = w; c.beginPath(); for (const k of on) { c.moveTo(x(k), y - 4); c.lineTo(x(k), y + 4); } c.stroke(); }
  }
}

export const patternFigure = figure(['many', 'cards'], (_ctx, t) => {
  const jacquard = t.goal === 'cards';
  let motif: Motif = MOTIFS.Diamond.map((r) => [...r]);
  let loom: Loom = jacquard ? 'jacquard' : 'shaft';
  let changed = -1;
  const seen = new Set<string>();
  const art = stage(W, H, (c) => {
    c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
    c.fillRect(0, 0, W, H);
    glow(c, 126, 130, 220, '#6f86d6', 0.34, 0.8);
    cloth(c, motif);
    store(c, motif, loom, changed);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  const cells = svg('g');
  art.svg.append(g, cells);
  // A square of the cloth to tap for every crossing.
  const squares = Array.from({ length: ROWS * COLS }, (_, i) => {
    const [r, c] = [Math.floor(i / COLS), i % COLS];
    const cell = svg('rect', { x: GX + c * CELL, y: GY + r * CELL, width: CELL, height: CELL, fill: 'transparent', style: 'cursor:pointer', role: 'button' });
    cell.addEventListener('click', () => { motif[r][c] = !motif[r][c]; changed = r; paint(); });
    cells.append(cell);
    return cell;
  });

  const paint = () => {
    const kinds = shafts(motif);
    const n = kinds.length;
    squares.forEach((s, i) => { const [r, c] = [Math.floor(i / COLS), i % COLS]; s.setAttribute('aria-label', `Warp ${c + 1}, pick ${r + 1}${motif[r][c] ? ', raised' : ''}`); });
    const right = PX + COLS * PITCH + 7;
    const cords = cordsPerPick(motif);
    const rows = loom === 'shaft' ? kinds.map((k, i) => [GY + ((i + 0.5) * ROWS * CELL) / Math.max(12, n), k.length] as const) : cords.map((k, r) => [GY + (r + 0.5) * CELL, k] as const);
    const under = {
      shaft: ['blue: the 4 of a plain loom', 'orange: extra pattern shafts'],
      draw: ['the string gathers the cords', 'that rise on that pick'],
      jacquard: ['a hole lets its thread rise,', 'a blank holds it down'],
    }[loom];
    redraw(g,
      LOOK.cream(GX, 24, 'The cloth', { as: 'title' }), LOOK.pale(GX, 41, 'tap a square: blue is warp raised'),
      LOOK.cream(PX - 4, 24, { shaft: `${n} shafts`, draw: `${ROWS} lashes`, jacquard: `${ROWS} cards` }[loom], { as: 'title' }),
      LOOK.pale(PX - 4, 41, { shaft: 'and their threads', draw: 'one to a pick', jacquard: `${holesPunched(motif)} holes in all` }[loom]),
      ...rows.map(([y, k]) => LOOK.pale(right, y + 4.4, `${k}`)),
      ...under.map((l, i) => LOOK.pale(388, 256 + i * 15, l, { anchor: 'end' })),
      LOOK.pale(GX, 256, `${COLS} warp threads, ${ROWS} picks`),
      ...(changed >= 0 && loom !== 'shaft' ? [stitch([[GX - 5, GY + changed * CELL - 1], [GX + COLS * CELL + 5, GY + changed * CELL - 1], [GX + COLS * CELL + 5, GY + (changed + 1) * CELL + 1], [GX - 5, GY + (changed + 1) * CELL + 1]], '#ee9d49', { closed: true, wide: 2 })] : []),
    );
    art.paint();
    const sym = n <= Math.ceil(COLS / 2) + 1;
    f.readout.textContent = loom === 'jacquard'
      ? (changed >= 0
        ? `You changed pick ${changed + 1}, so only card ${changed + 1} is punched differently. Each of the ${COLS} warp threads has its own hook, so no shafts are threaded and no drawboy pulls cords; a new pattern is a new deck of cards.`
        : `Each card holds one pick: a hole lets that warp thread's hook rise, and a blank pushes it down. This motif takes ${ROWS} cards. Tap a square to change a card.`)
      : loom === 'shaft'
      ? `This motif has ${n} different kinds of warp thread, so a shaft loom needs ${n} shafts, threaded once and lifted in order pick by pick.${sym ? ' A mirror-image motif reuses its columns, which keeps the count down.' : ' A lopsided motif has few matching columns, so the count climbs.'}`
      : `The drawboy pulls one prepared lash of cords for each of the ${ROWS} picks, so any motif fits, however many kinds of thread it has. The cost is a second worker, pulling on every pick.`;
    if (n >= 10) seen.add(loom);
    if (jacquard ? (loom === 'jacquard' && changed >= 0) : seen.size === 2) t.done();
  };

  const kinds = ['shaft', 'draw', 'jacquard'] as const;
  const presets = pills('Motif', { options: Object.keys(MOTIFS), value: 0, color: LIT.warp, onInput: (i) => { motif = Object.values(MOTIFS)[i].map((r) => [...r]); changed = -1; paint(); } });
  const looms = pills('Loom', { options: jacquard ? ['Shaft loom', 'Drawloom', 'Jacquard'] : ['Shaft loom', 'Drawloom'], value: jacquard ? 2 : 0, color: COL.you, onInput: (i) => { loom = kinds[i]; changed = -1; paint(); } });
  f.controls.append(presets.node, looms.node);
  paint();
  return f.node;
});
