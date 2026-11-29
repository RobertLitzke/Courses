// The fossil lesson (L1): what burial and groundwater chemistry leave of a
// log, a shell and a soft-bodied worm; and wood cells filling with silica,
// then being replaced by it.

import { svg } from 'didactics/dom';
import { label, redraw, small } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, frame, guessFirst, player, slider } from './kit';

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
  gone: 'none', rotten: '#7a5a3a', petrified: '#c9a6c4', calcite: '#e8dcc2', pyrite: '#c8a43c', film: '#2f2a28', mould: 'none', kept: '#efe4cf',
};

export const fossilFigure = figure(['petrified'], (_ctx, t) => {
  const f = frame(W, 200, 5);
  const g = svg('g');
  f.svg.append(g);
  let fast = false;
  let oxygen = true;
  let water: Water = 'plain';
  const shape = (body: Body, x: number, y: number, o: Outcome): SVGElement[] => {
    const fill = FILL[o.kind];
    const faint = o.kind === 'gone' || o.kind === 'mould' || o.detail !== 'full';
    const dash: Record<string, string> = faint ? { 'stroke-dasharray': '3 3' } : {};
    const stroke = o.kind === 'gone' ? COL.soft : COL.ink;
    const op = o.kind === 'gone' ? 0.4 : 1;
    if (body === 'log') {
      // Rotted or worn: a shorter, ragged log.
      const len = o.detail === 'full' ? 80 : 64;
      const out: SVGElement[] = [svg('rect', { x: x - len / 2, y: y - 12, width: len, height: 24, rx: 10, fill, stroke, 'stroke-width': 1, opacity: op, ...dash })];
      if (o.kind === 'petrified' || o.kind === 'calcite') for (let k = 1; k < (o.detail === 'full' ? 4 : 2); k++) out.push(svg('ellipse', { cx: x + len / 2 - 10, cy: y, rx: 3 + k * 2.5, ry: 3 + k * 2.5, fill: 'none', stroke: '#8a6a86', 'stroke-width': 0.6 }));
      return out;
    }
    if (body === 'shell') {
      const d = o.detail === 'worn'
        ? `M${x - 22},${y + 10} Q${x - 6},${y - 24} ${x + 6},${y - 6} L${x + 2},${y + 2} L${x + 12},${y + 10} Z`
        : `M${x - 26},${y + 10} Q${x},${y - 30} ${x + 26},${y + 10} Z`;
      const out: SVGElement[] = [svg('path', { d, fill: o.kind === 'mould' ? '#cbb994' : fill, stroke, 'stroke-width': 1, opacity: op, ...dash })];
      if (o.kind !== 'gone' && o.kind !== 'mould' && o.detail === 'full') for (let k = -2; k <= 2; k++) out.push(svg('line', { x1: x, y1: y + 10, x2: x + k * 10, y2: y - 6 + Math.abs(k) * 4, stroke: COL.ink, 'stroke-width': 0.5, opacity: 0.5 }));
      return out;
    }
    const d = `M${x - 34},${y} q8,-10 17,0 q8,10 17,0 q8,-10 17,0 q8,10 17,0`;
    return [svg('path', { d, fill: 'none', stroke: o.kind === 'gone' ? COL.soft : fill, 'stroke-width': o.kind === 'film' ? 3 : 5, 'stroke-linecap': 'round', opacity: op, ...dash })];
  };
  const paint = () => {
    const bodies = ['log', 'shell', 'worm'] as const;
    const parts: SVGElement[] = [
      svg('rect', { width: W, height: 200, fill: COL.paper }),
      svg('rect', { x: 0, y: 0, width: W, height: 40, fill: COL.water, opacity: oxygen ? 0.25 : 0.55 }),
      small(8, 14, oxygen ? 'bottom water with oxygen' : 'bottom water with no oxygen', { bold: true, fill: COL.paper, halo: COL.water }),
      small(W - 8, 14, fast ? 'buried within days' : 'uncovered for years', { bold: true, fill: COL.paper, halo: COL.water, anchor: 'end' }),
      svg('rect', { x: 0, y: 40, width: W, height: 160, fill: water === 'silica' ? '#ddd3dc' : water === 'pyrite' ? '#8f8a80' : water === 'lime' ? '#e9e1cd' : '#cdb98f' }),
      small(8, 192, { plain: 'plain groundwater', silica: 'water with silica from volcanic ash', pyrite: 'sea mud: iron and sulphate', lime: 'water with dissolved lime' }[water], { bold: true }),
    ];
    bodies.forEach((b, i) => {
      const o = outcome(b, fast, oxygen, water);
      const x = 70 + i * 130;
      const [what, how] = sayOutcome(b, o);
      parts.push(...shape(b, x, 100, o), label(x, 136, b === 'worm' ? 'soft worm' : b, { size: 'note', anchor: 'middle', bold: true }), small(x, 150, what, { anchor: 'middle' }));
      if (how) parts.push(small(x, 162, how, { anchor: 'middle', soft: true }));
    });
    redraw(g, ...parts);
    const log = outcome('log', fast, oxygen, water);
    const quartz = log.kind === 'petrified' && log.detail === 'full';
    f.readout.textContent = `${explainBurial(fast, oxygen, water)}${quartz ? ' This is how the Arizona logs became quartz.' : ''}`;
    if (quartz && t.goal === 'petrified') t.done();
  };
  const sBurial = segmented([{ value: 'slow', label: 'Buried slowly' }, { value: 'fast', label: 'Buried fast' }] as const, 'slow', (v) => { fast = v === 'fast'; paint(); });
  const sOxygen = segmented([{ value: 'yes', label: 'Oxygen' }, { value: 'no', label: 'No oxygen' }] as const, 'yes', (v) => { oxygen = v === 'yes'; paint(); });
  const sWater = segmented([{ value: 'plain', label: 'Plain water' }, { value: 'silica', label: 'Silica' }, { value: 'pyrite', label: 'Iron + sulphate' }, { value: 'lime', label: 'Lime' }] as const, 'plain', (v) => { water = v; paint(); });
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

export const cellsFigure = figure(['replaced'], (ctx, t) => {
  const f = frame(W, 190, 3);
  const g = svg('g');
  f.svg.append(g);
  let kyr = 0;
  let silica = 1;
  const COLS = 12;
  const ROWS = 6;
  const paint = () => {
    const { filled, replaced } = petrify(kyr, silica);
    const parts: SVGElement[] = [svg('rect', { width: W, height: 190, fill: COL.paper })];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = 30 + c * 28;
      const y = 14 + r * 26;
      const k = (r * COLS + c) * 0.618 % 1;
      const full = k < filled;
      const swapped = k < replaced;
      parts.push(
        svg('rect', { x, y, width: 26, height: 24, rx: 3, fill: swapped ? '#c9a6c4' : '#8a5a2b' }),
        svg('rect', { x: x + 3, y: y + 3, width: 20, height: 18, rx: 2, fill: full ? '#e4cfe0' : '#f8f1e3' }),
      );
    }
    parts.push(small(30, 180, `brown: wood cell walls; pale purple: quartz${replaced > 0 ? '; purple walls: wood replaced by quartz' : ''}`, { soft: true }));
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
