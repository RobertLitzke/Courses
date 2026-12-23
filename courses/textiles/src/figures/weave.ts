// Lesson 4: how a loom makes a weave. A four-shaft loom: warp thread 1 is on
// shaft 1, thread 2 on shaft 2 and so on, repeating every four threads. For
// each pick of the weft the weaver lifts some shafts; the lifted warp threads
// show on the face and the weft hides the rest. The reader sets which shafts
// rise for the first pass and how the lift changes from each pick to the
// next, and the cloth builds row by row. The reader should be able to work
// out that a weave is nothing but the lift and how it changes. Plain weave, the 2/2 twill and the
// 3/1 twill of denim all come from four shafts; a satin needs at least five.
// Goal 'denim': a 3/1 warp-faced twill (three shafts up, stepping one thread
// each pick).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, pills } from './kit';
import { LIT, LOOK } from './look';
import { lit } from './pieces';

export type Step = 'same' | 'left' | 'right' | 'flip';
export const STEPS: Step[] = ['same', 'right', 'left', 'flip'];
const STEP_NAMES: Record<Step, string> = { same: 'Repeat it', right: 'Shift one right', left: 'Shift one left', flip: 'Swap up and down' };

/** The lift for pass `row`: which of the four shafts are up. */
export function liftAt(first: readonly boolean[], step: Step, row: number): boolean[] {
  return [0, 1, 2, 3].map((s) => {
    if (step === 'same') return first[s];
    if (step === 'flip') return row % 2 === 0 ? first[s] : !first[s];
    const shift = step === 'right' ? row : -row;
    return first[(((s - shift) % 4) + 4) % 4];
  });
}

/** What the lift and step make. */
export function weaveName(first: readonly boolean[], step: Step): string {
  const up = first.filter(Boolean).length;
  if (up === 0 || up === 4) return 'none';
  const rows = [0, 1, 2, 3].map((r) => liftAt(first, step, r));
  const same = rows.every((r) => r.join() === rows[0].join());
  if (same) return 'stripes';
  const alternating = (r: boolean[]) => r[0] !== r[1] && r[1] !== r[2] && r[2] !== r[3];
  if (rows.every(alternating)) return 'plain';
  if (step === 'flip') return 'blocks';
  const contiguous = [0, 1, 2, 3].some((k) => [0, 1, 2, 3].every((i) => first[(k + i) % 4] === i < up));
  if (!contiguous) return 'broken';
  return up === 2 ? 'twill 2/2' : up === 3 ? 'twill 3/1' : 'twill 1/3';
}

const [W, H] = [400, 262];
const N = 16; // threads shown each way
const CELL = 12;
const [OX, OY] = [196, 36];

/** The runs of a pattern along one thread: where each float starts and how many crossings it covers. */
function floats(on: readonly boolean[]): [number, number][] {
  const out: [number, number][] = [];
  on.forEach((v, i) => { if (v) { if (i && on[i - 1]) out[out.length - 1][1]++; else out.push([i, 1]); } });
  return out;
}

export const weaveFigure = figure(['denim'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const [warp, weft] = [lit(LIT.warp, { up: true }), lit(LIT.weft)];
  const g = svg('g');
  f.svg.append(warp.defs, weft.defs, g);
  const first = [true, false, true, false];
  let step: Step = 'flip';

  const paint = () => {
    const parts: SVGElement[] = [LOOK.cream(14, 22, 'The first pick', { as: 'title' }), LOOK.pale(14, 38, 'tap a shaft to lift it')];
    for (let s = 0; s < 4; s++) {
      const [up, y] = [first[s], 50 + s * 34];
      const box = svg('g', { role: 'button', tabindex: 0, style: 'cursor:pointer', 'aria-label': `Shaft ${s + 1}`, 'aria-pressed': String(up) });
      // A shaft is a frame of heddles; a lifted one stands proud, and its warp threads with it.
      box.append(svg('rect', { x: 14, y, width: 152, height: 28, rx: 5, fill: up ? LIT.warp : '#0f1538', stroke: up ? '#a9c8ea' : '#5d6ba6', 'stroke-width': 1.4 }),
        LOOK.cream(24, y + 18.5, `Shaft ${s + 1}`), LOOK.cream(156, y + 18.5, up ? 'up' : 'down', { anchor: 'end', as: up ? 'name' : 'note' }));
      const toggle = () => { first[s] = !first[s]; paint(); };
      box.addEventListener('click', toggle);
      box.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); toggle(); } });
      parts.push(box);
    }
    parts.push(LOOK.pale(14, 204, 'Then, pick by pick:'), LOOK.cream(14, 219, STEP_NAMES[step].toLowerCase()));
    // The cloth: warp runs up and down (indigo), weft across (pale). Pick 1 is at the bottom, as the cloth grows away from the weaver's hands. Each float is one length of thread on top.
    const size = N * CELL;
    const lifts = Array.from({ length: N }, (_, r) => liftAt(first, step, r));
    const y = (r: number) => OY + (N - 1 - r) * CELL;
    parts.push(LOOK.cream(OX, 22, 'The cloth', { as: 'title' }), LOOK.pale(OX + size, 22, 'pale weft across', { anchor: 'end' }),
      svg('rect', { x: OX - 2, y: OY - 2, width: size + 4, height: size + 4, rx: 2, fill: '#0b1030' }));
    for (let r = 0; r < N; r++) {
      for (const [c, n] of floats(Array.from({ length: N }, (_, c) => !lifts[r][c % 4]))) parts.push(svg('rect', { x: OX + c * CELL - 1, y: y(r) + 1.4, width: n * CELL + 2, height: CELL - 2.8, rx: 3.4, fill: weft.url }));
    }
    for (let c = 0; c < N; c++) {
      for (const [r, n] of floats(lifts.map((l) => l[c % 4]))) parts.push(svg('rect', { x: OX + c * CELL + 1.4, y: y(r + n - 1) - 1, width: CELL - 2.8, height: n * CELL + 2, rx: 3.4, fill: warp.url }));
      // Which shaft each warp thread hangs from.
      parts.push((first[c % 4] ? LOOK.cream : LOOK.pale)(OX + (c + 0.5) * CELL, OY + size + 15, String((c % 4) + 1), { anchor: 'middle' }));
    }
    parts.push(LOOK.pale(OX - 6, y(0) + 10, 'pick 1', { anchor: 'end' }), LOOK.pale(OX - 6, OY + size + 15, 'its shaft', { anchor: 'end' }));
    redraw(g, ...parts);
    const name = weaveName(first, step);
    f.readout.textContent = {
      none: 'With every shaft down (or every one up) the weft never crosses the warp and there is no cloth, only a pile of loose threads.',
      stripes: 'The same shafts rise every pick, so the same warp threads always sit on top: the weft just lies across them and the cloth falls apart into stripes. The lift has to change from pick to pick.',
      plain: 'Plain weave: every thread goes over one and under one, and the next pick reverses it. It is the tightest, firmest weave, used for linen shirts, calico and canvas.',
      blocks: 'The lift swaps every pick, but with two neighboring shafts together the threads pair up into a basket weave, looser than plain weave.',
      broken: 'The lifted shafts are not side by side, so the floats break up and no clean diagonal forms.',
      'twill 2/2': 'A 2/2 twill: each thread floats over two and under two, and the pattern shifts one thread every pick, so the floats line up into a diagonal. Twills are softer than plain weave and drape better.',
      'twill 3/1': 'A 3/1 twill, the weave of denim: three warp threads up and one down, stepping one thread each pick. The face is mostly warp, so with an indigo warp and a pale weft the front is blue and the back is pale.',
      'twill 1/3': 'A 1/3 twill: one warp up and three down, so the face is mostly weft. It is denim seen from the back.',
    }[name] ?? '';
    if (name === 'twill 3/1') t.done();
  };

  const how = pills('Each pick', { options: STEPS.map((s) => STEP_NAMES[s]), value: 3, color: COL.weft, onInput: (i) => { step = STEPS[i]; paint(); } });
  f.controls.append(how.node);
  guessFirst(t, f, {
    ask: 'Denim shows diagonal lines on its face. On a loom, what has to happen from one pick of the weft to the next to make them?',
    options: ['The same threads are lifted every pick', 'The lifted threads shift one place sideways each pick', 'Lifted and lowered threads swap every pick'],
    answer: 1,
    sliders: [],
    hidden: [how.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});
