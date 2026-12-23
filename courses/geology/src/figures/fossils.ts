// The fossil lesson (L1): what burial and groundwater chemistry leave of a
// log, a shell and a soft-bodied worm; and wood cells filling with silica,
// then being replaced by it.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { makeRng } from 'didactics/rng';
import { smooth } from '../../../../models/diagram-art/src/lines';
import { figure, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { FILL as WASH, keyBox } from './pieces';

const W = 400;

type Water = 'plain' | 'silica' | 'pyrite' | 'lime';
type Body = 'log' | 'shell' | 'worm';
/** What a body became. */
type Kind = 'gone' | 'rotten' | 'petrified' | 'calcite' | 'pyrite' | 'film' | 'mould' | 'kept';
/** How much of its detail survived: all of it, the outer wood rotted, or the surface worn or broken before burial. */
type Detail = 'full' | 'rotted' | 'worn';
export interface Outcome { kind: Kind; detail: Detail }

/**
 * What is left of each body, given burial speed, oxygen at the bottom, and
 * what the groundwater carries. Oxygen feeds the fungi, scavengers and
 * burrowers that destroy remains; slow burial leaves the remains exposed to
 * them, and to currents, for longer. Only fast burial with no oxygen keeps
 * every detail. Sulphate-reducing bacteria, which make pyrite, work only
 * where there is no oxygen.
 */
export function outcome(body: Body, fast: boolean, oxygen: boolean, water: Water): Outcome {
  const at = (kind: Kind, detail: Detail = 'full'): Outcome => ({ kind, detail });
  const chem: Water = water === 'pyrite' && oxygen ? 'plain' : water;
  if (body === 'worm') {
    if (!fast || oxygen) return at('gone');
    return at(chem === 'pyrite' ? 'pyrite' : chem === 'plain' ? 'film' : 'gone');
  }
  if (body === 'log') {
    if (!fast && oxygen) return at('gone');
    const detail: Detail = oxygen ? 'rotted' : fast ? 'full' : 'worn';
    // Buried with oxygen in the pore water and nothing to mineralize it, the wood rots on.
    if (oxygen && chem === 'plain') return at('rotten');
    return at({ plain: 'film', silica: 'petrified', pyrite: 'pyrite', lime: 'calcite' }[chem] as Kind, detail);
  }
  // A shell is mineral already. With oxygen and slow burial, scavengers, burrowers and currents break and wear it first.
  const detail: Detail = !fast && oxygen ? 'worn' : 'full';
  return at({ plain: 'mould', silica: 'petrified', pyrite: 'pyrite', lime: 'kept' }[chem] as Kind, detail);
}

/** Two short lines under each body in the drawing: what it became, and how much detail it kept. */
export function sayOutcome(body: Body, o: Outcome): [string, string] {
  const what: Record<Kind, string> = {
    gone: 'nothing left', rotten: 'rotted, crumbling', petrified: 'turned to quartz', calcite: 'cells filled with calcite',
    pyrite: 'outlined in pyrite', film: 'a black carbon film', mould: 'dissolved: a hollow mould', kept: 'the shell itself',
  };
  if (o.kind === 'gone' || o.kind === 'rotten') return [what[o.kind], ''];
  const how: Record<Detail, string> = {
    full: body === 'log' ? 'bark and cells kept' : body === 'shell' ? 'every rib kept' : 'whole outline kept',
    rotted: 'outer wood rotted first',
    worn: body === 'log' ? 'bark worn off first' : 'broken and worn first',
  };
  return [what[o.kind], how[o.detail]];
}

/** The figure's text: why the bodies fared as they did, cause by cause. */
export function explainBurial(fast: boolean, oxygen: boolean, water: Water): string {
  const burial = fast
    ? oxygen
      ? 'Sediment covered the bodies within days, but the water in it still held oxygen, so fungi kept rotting the outer wood and bacteria digested the worm.'
      : 'Sediment covered the bodies within days and kept oxygen out, so decay almost stopped and every detail was there for the groundwater to work on.'
    : oxygen
      ? 'The bodies lay uncovered for years in water with oxygen. Fungi and scavengers consumed the log and the worm, and burrowers and currents broke the shell.'
      : 'With no oxygen there were no scavengers or wood-rotting fungi, but the bodies lay uncovered for years. Currents wore the bark off the log, and bacteria that need no oxygen digested the worm.';
  const logLeft = fast || !oxygen;
  const flat = fast ? 'the log and the worm' : 'the log';
  const chem = {
    plain: !oxygen
      ? `Plain groundwater brought no minerals. Under later sediment, heat and pressure drove off everything but carbon from ${flat}, and the slightly acidic water dissolved the shell, leaving a mould.`
      : 'Plain groundwater brought no minerals to fill what was left, and its slight acidity dissolved the shell, leaving a mould.',
    silica: logLeft
      ? 'Silica from dissolved volcanic ash crystallised in the wood\'s cell spaces, then replaced the cell walls and the shell, as quartz.'
      : 'Silica from dissolved volcanic ash replaced the shell, as quartz.',
    pyrite: oxygen
      ? 'The water carried iron and sulphate, but the bacteria that turn sulphate to sulphide work only without oxygen, so no pyrite formed, and the slightly acidic water dissolved the shell.'
      : 'Without oxygen, bacteria turned the sulphate to sulphide, which combined with the dissolved iron as pyrite around the remains.',
    lime: logLeft
      ? 'Water rich in dissolved lime filled the wood\'s cell spaces with calcite and left the shell undissolved.'
      : 'Water rich in dissolved lime left the shell undissolved.',
  }[water];
  return `${burial} ${chem}`;
}

const FILL: Record<Kind, string> = {
  gone: 'none', rotten: '#7a5a3a', petrified: '#c39cc0', calcite: '#f2ead8', pyrite: '#d0a52c', film: '#2f2a28', mould: 'none', kept: '#fbf3e2',
};

// What it is for: working out which burial, oxygen and water keep every detail
// of a log and turn it to quartz. Each body has a row of its own, what is left
// of it on the left and, beside it, what became of it and why it lost detail.
export const fossilFigure = figure(['petrified'], (_ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 6);
  f.svg.setAttribute('aria-label', 'Three bodies buried in sediment under water, a log, a shell and a soft-bodied worm, each drawn as what is left of it, with its outline when it was alive dashed.');
  const g = svg('g');
  f.svg.append(g);
  let fast = false;
  let oxygen = true;
  let water: Water = 'plain';
  const LOG = 'M-52,-15 Q-58,0 -52,15 L46,15 Q54,0 46,-15 Z';
  const SHELL = 'M-34,15 Q-36,-6 -18,-15 Q0,-24 18,-15 Q36,-6 34,15 Q0,22 -34,15 Z';
  const WORM = smooth(Array.from({ length: 25 }, (_, i) => [-50 + i * 4.2, 9 * Math.sin(i / 2.7)] as const));
  const shape = (body: Body, x: number, y: number, o: Outcome): SVGElement => {
    const fill = FILL[o.kind];
    const there = o.kind !== 'gone' && o.kind !== 'mould';
    const parts: (SVGElement | null)[] = [];
    const outline = body === 'log' ? LOG : body === 'shell' ? SHELL : WORM;
    if (body === 'worm') {
      parts.push(there
        ? svg('path', { d: WORM, fill: 'none', stroke: fill, 'stroke-width': o.kind === 'film' ? 4 : 9, 'stroke-linecap': 'round' })
        : svg('path', { d: WORM, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }));
    } else if (!there) parts.push(svg('path', { d: outline, fill: o.kind === 'mould' ? '#ffffff' : 'none', 'fill-opacity': 0.4, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }));
    else if (body === 'log') {
      if (o.detail !== 'full') parts.push(svg('path', { d: LOG, fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }));
      const d = o.kind === 'film' ? 'M-52,8 Q-20,3 0,8 T50,8 L48,13 Q0,16 -52,13Z' : o.detail === 'full' ? LOG : o.kind === 'rotten' ? 'M-34,-4 L-20,-9 L-8,-5 L4,-10 L20,-4 L30,-7 L38,4 L24,10 L8,7 L-6,11 L-24,8 L-38,9Z' : 'M-42,-9 L-20,-10 L6,-8 L38,-10 L42,0 L38,10 L8,9 L-22,10 L-44,8 Q-48,0 -42,-9Z';
      parts.push(svg('path', { d, fill, stroke: INK, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
      if (o.kind === 'petrified' || o.kind === 'calcite' || o.kind === 'pyrite') {
        const [end, r] = o.detail === 'full' ? [42, 11] : [34, 7];
        parts.push(svg('ellipse', { cx: end, cy: 0, rx: r * 0.55, ry: r, fill: '#ffffff', 'fill-opacity': 0.4, stroke: INK, 'stroke-width': 0.9 }), svg('ellipse', { cx: end, cy: 0, rx: r * 0.3, ry: r * 0.55, fill: 'none', stroke: INK, 'stroke-width': 0.9 }));
        // Bark and grain, only where they were kept.
        if (o.detail === 'full') for (const dy of [-9, -3, 3, 9]) parts.push(svg('path', { d: `M-46,${dy} q14,-3 26,0 t26,0 t26,0`, fill: 'none', stroke: INK, 'stroke-width': 0.9, opacity: 0.6 }));
      }
    } else {
      if (o.detail === 'worn') parts.push(svg('path', { d: SHELL, fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }));
      parts.push(svg('path', { d: o.detail === 'worn' ? 'M-30,14 Q-30,-4 -14,-11 L-8,-2 L2,-7 L8,3 L18,2 L22,12 Q0,20 -30,14Z' : SHELL, fill, stroke: INK, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
      if (o.detail === 'full') for (let k = -3; k <= 3; k++) parts.push(svg('path', { d: `M${k * 1.5},17 Q${k * 7},2 ${k * 8.4},${-15 + Math.abs(k) * 3}`, fill: 'none', stroke: INK, 'stroke-width': 0.9, opacity: 0.7 }));
    }
    return svg('g', { transform: `translate(${x} ${y})` }, ...parts.filter((p) => p !== null));
  };
  const SOIL: Record<Water, string> = { plain: '#d6c8ab', silica: '#d9ccd6', pyrite: '#aba79f', lime: '#e4dcc8' };
  const paint = () => {
    const bodies = ['log', 'shell', 'worm'] as const;
    const FLOOR = 50;
    const parts: (SVGElement | null)[] = [
      svg('rect', { x: 0, y: 0, width: W, height: FLOOR, fill: oxygen ? WASH.water : '#5d7f8e' }),
      LOOK.ink(12, 21, oxygen ? 'bottom water with oxygen' : 'bottom water with no oxygen', { color: oxygen ? INK : '#ffffff' }),
      LOOK.soft(12, 38, fast ? 'the bodies are buried within days' : 'the bodies lie uncovered for years', { color: oxygen ? INK : '#ffffff' }),
      // Bubbles of oxygen, where there is any.
      ...(oxygen ? [[300, 18], [322, 32], [346, 14], [368, 30], [384, 16]].map(([x, y]) => svg('circle', { cx: x, cy: y, r: 4, fill: '#ffffff', 'fill-opacity': 0.5, stroke: '#ffffff', 'stroke-width': 1.2 })) : []),
      bed([[0, FLOOR], [W, FLOOR]], [[0, H], [W, H]], SOIL[water], 4),
      line(0, FLOOR, W, FLOOR, INK, 1.6),
      LOOK.soft(12, H - 10, { plain: 'plain groundwater', silica: 'groundwater with silica from volcanic ash', pyrite: 'sea mud: iron and sulfate in the water', lime: 'groundwater with dissolved lime' }[water], { color: INK }),
    ];
    bodies.forEach((b, i) => {
      const o = outcome(b, fast, oxygen, water);
      const y = 84 + i * 59;
      const [what, how] = sayOutcome(b, o);
      parts.push(i ? line(12, y - 30, W - 12, y - 30, '#ffffff', 1, { opacity: 0.6 }) : null, shape(b, 74, y, o),
        LOOK.ink(148, y - 8, b === 'worm' ? 'Soft worm' : b === 'log' ? 'Log' : 'Shell', { as: 'title' }), LOOK.ink(148, y + 9, what), how ? LOOK.soft(148, y + 24, how, { color: INK }) : null);
    });
    redraw(g, ...parts);
    const log = outcome('log', fast, oxygen, water);
    const quartz = log.kind === 'petrified' && log.detail === 'full';
    f.readout.textContent = `${explainBurial(fast, oxygen, water)}${quartz ? ' This is how the Arizona logs became quartz.' : ''}`;
    if (quartz && t.goal === 'petrified') t.done();
  };
  const sBurial = segmented([{ value: 'slow', label: 'Buried slowly' }, { value: 'fast', label: 'Buried fast' }] as const, 'slow', (v) => { fast = v === 'fast'; paint(); });
  const sOxygen = segmented([{ value: 'yes', label: 'Oxygen' }, { value: 'no', label: 'No oxygen' }] as const, 'yes', (v) => { oxygen = v === 'yes'; paint(); });
  const sWater = segmented([{ value: 'plain', label: 'Plain water' }, { value: 'silica', label: 'Silica' }, { value: 'pyrite', label: 'Iron + sulfate' }, { value: 'lime', label: 'Lime' }] as const, 'plain', (v) => { water = v; paint(); });
  f.controls.append(sBurial, sOxygen, sWater);
  paint();
  guessFirst(t, f, {
    ask: 'The Arizona logs are quartz all the way through, with every cell kept. Where did the silica that made the quartz come from? Guess first.',
    options: ['River sand', 'Volcanic ash', 'Sea mud'],
    answer: 1, reveal: 'done',
    why: [
      'River sand is mostly crystal grains, quartz among them, and crystals dissolve very slowly, so water passing through sand carries little silica. The logs were buried in river sand and mud, but the silica came from the ash mixed into it.',
      'Volcanic ash is glass, which dissolves far more readily than crystals and releases silica into the groundwater. Ash blown from volcanoes to the southwest was mixed into the sand and mud that buried the logs.',
      'Sea mud with no oxygen supplies iron and sulphate, which make pyrite, not quartz. The Arizona logs lay in river deposits on land, not on a sea floor.',
    ],
    sliders: [],
    hidden: [sBurial, sOxygen, sWater],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['river sand', 'volcanic ash', 'sea mud'][guess]}. Now set the burial, the oxygen and the water, and find what turns the whole log to quartz with every detail kept.`;
    },
  });
  return f.node;
});

// ---- Wood cells filling with silica ---------------------------------------------------------

/** Fraction of the cell spaces filled, and of the walls replaced, after `kyr` thousand years in water carrying `silica` (1 = rich). */
export function petrify(kyr: number, silica: number): { filled: number; replaced: number } {
  const rate = silica * 0.002;
  const filled = Math.min(1, kyr * rate);
  const replaced = Math.max(0, Math.min(1, (kyr * rate - 1) * 0.5));
  return { filled, replaced };
}

// What it is for: seeing the order, spaces first and walls after, and that less
// silica in the water makes both slower. The two bars carry the shares.
export const cellsFigure = figure(['replaced'], (ctx, t) => {
  const H = 268;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'A slice of wood seen close up, its cells in rows. Quartz fills the cell spaces one by one, and later takes the place of the walls. Two bars show how much of each is done.');
  const g = svg('g');
  f.svg.append(g);
  let kyr = 0;
  let silica = 1;
  const COLS = 12;
  const ROWS = 6;
  const [WOOD, QUARTZ, SPACE] = ['#9a6a3c', '#a86fa3', '#fffdf7'];
  const FULL = '#e2c6df';
  const rng = makeRng(12);
  // Cells in rows, as they grow: walls shared, no two quite alike, smaller toward the end of a year's growth.
  const cells = Array.from({ length: ROWS * COLS }, () => ({ dx: (rng() - 0.5) * 2.4, dy: (rng() - 0.5) * 2, r: 5 + rng() * 3 }));
  const paint = () => {
    const { filled, replaced } = petrify(kyr, silica);
    const parts: SVGElement[] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const [w, h] = [31.4, 28];
      const x = 11.6 + c * w;
      const y = 12 + r * h;
      const i = r * COLS + c;
      const k = (i * 0.618) % 1;
      const cell = cells[i];
      parts.push(
        svg('rect', { x: x.toFixed(1), y, width: w + 0.4, height: h + 0.4, fill: k < replaced ? QUARTZ : WOOD }),
        svg('rect', { x: (x + 4.4 + cell.dx * 0.5).toFixed(1), y: (y + 4 + cell.dy * 0.5).toFixed(1), width: w - 8.8, height: h - 8, rx: cell.r.toFixed(1), fill: k < filled ? FULL : SPACE, stroke: k < replaced ? '#7e4a7a' : '#6f4722', 'stroke-width': 1 }),
      );
    }
    const bar = (y: number, name: string, share: number, from: string, to: string) => [
      LOOK.ink(12, y + 10, name),
      svg('rect', { x: 152, y, width: 190, height: 12, fill: from, stroke: INK, 'stroke-width': 1 }),
      svg('rect', { x: 152, y, width: 190 * share, height: 12, fill: to }),
      LOOK.ink(388, y + 10, `${Math.round(share * 100)}%`, { anchor: 'end' }),
    ];
    parts.push(...bar(190, 'spaces filled', filled, SPACE, FULL), ...bar(211, 'walls replaced', replaced, WOOD, QUARTZ),
      ...keyBox(12, 253, 'wood', WOOD), ...keyBox(82, 253, 'quartz in the spaces', FULL), ...keyBox(246, 253, 'quartz for the walls', QUARTZ));
    redraw(g, ...parts);
    f.readout.textContent = kyr === 0
      ? 'A slice of buried wood: walls of cellulose and lignin around empty cell spaces. Groundwater soaks in.'
      : `${kyr >= 1000 ? `${(kyr / 1000).toFixed(1)} million` : `${Math.round(kyr)} thousand`} years. ${Math.round(filled * 100)}% of the cell spaces are filled with silica${filled < 1 ? ', which is permineralization: the walls are still the wood' : ''}${replaced > 0 ? `, and ${Math.round(replaced * 100)}% of the walls themselves have dissolved and been rebuilt in quartz: replacement` : ''}.`;
    if (replaced >= 0.95 && t.goal === 'replaced') t.done();
  };
  const st = slider('Time buried', 0, 3000, 10, kyr, (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} million years` : `${v} thousand years`), (v) => { kyr = v; paint(); }, 'old');
  const ss = slider('Silica in the water', 0.05, 1, 0.05, silica, (v) => (v > 0.7 ? 'rich (volcanic ash)' : v > 0.3 ? 'some' : 'little'), (v) => { silica = v; paint(); }, 'rose');
  f.controls.append(player(st, ctx).node, st.node, ss.node);
  paint();
  return f.node;
});
