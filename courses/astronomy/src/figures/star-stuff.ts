// Lesson 17, Star stuff: the periodic table colored by where each element was
// made, one source at a time. The heavy star's last years, an onion of burning
// shells, are painted in onion.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { figure, guessFirst, sig, toggles } from './kit';
import { INKS, LOOK } from './look';

const W = 400;

/** The burning stages of a star of about 20 Suns: what burns, into what, and for how long (years). */
export const STAGES = [
  { fuel: 'hydrogen', ash: 'helium', years: 8e6, colour: '#7fa7e0' },
  { fuel: 'helium', ash: 'carbon and oxygen', years: 1e6, colour: '#9a86d6' },
  { fuel: 'carbon', ash: 'neon and magnesium', years: 1e3, colour: '#c77fb6' },
  { fuel: 'neon', ash: 'oxygen and magnesium', years: 1, colour: '#df8a7a' },
  { fuel: 'oxygen', ash: 'silicon and sulphur', years: 0.5, colour: '#e8ad5c' },
  { fuel: 'silicon', ash: 'iron', years: 1 / 365, colour: '#e8d35c' },
] as const;

/** Which stages have begun when `left` years remain before the core collapses. */
export function stagesBegun(left: number): number {
  let n = 0;
  let sum = 0;
  for (let i = STAGES.length - 1; i >= 0; i--) {
    sum += STAGES[i].years;
    if (left <= sum) n = Math.max(n, i + 1);
  }
  return Math.max(1, n);
}

export const say = (y: number) =>
  y >= 1e6 ? `${sig(y / 1e6, 2)} million years` : y >= 2 ? `${sig(y, 2)} years` : y > 0.95 ? `${sig(y, 2)} year${y >= 1.05 ? 's' : ''}` : y >= 2 / 365 ? `${sig(y * 365, 2)} days` : y >= 2 / 8760 ? `${sig(y * 8760, 2)} hours` : y * 31.5e6 < 1.05 ? '1 second' : `${sig(y * 31.5e6, 2)} seconds`;

// ---- The periodic table by origin (live) -----------------------------------------------------

/** Where the elements come from (after Jennifer Johnson's chart, simplified). */
export const SOURCES = [
  { key: 'B', name: 'Big Bang', colour: '#7fa7e0' },
  { key: 'L', name: 'Dying light stars', colour: '#7fc79a' },
  { key: 'M', name: 'Exploding heavy stars', colour: '#e8ad5c' },
  { key: 'W', name: 'Exploding white dwarfs', colour: '#f1e48f' },
  { key: 'N', name: 'Merging neutron stars', colour: '#c77fb6' },
  { key: 'R', name: 'Cosmic rays', colour: '#df6f5f' },
] as const;

/** Each element's symbol and its sources, main one first ('' for elements that only come from radioactive decay). */
const TABLE = 'H:B He:B Li:BRL Be:R B:R C:LM N:LM O:M F:ML Ne:M Na:M Mg:M Al:M Si:MW P:M S:MW Cl:M Ar:MW K:M Ca:MW Sc:M Ti:MW V:WM Cr:WM Mn:W Fe:WM Co:MW Ni:WM Cu:M Zn:M Ga:ML Ge:ML As:M Se:M Br:M Kr:ML Rb:LN Sr:L Y:L Zr:L Nb:L Mo:LN Tc: Ru:NL Rh:N Pd:NL Ag:N Cd:LN In:LN Sn:L Sb:N Te:N I:N Xe:N Cs:N Ba:L La:L Ce:L Pr:LN Nd:LN Pm: Sm:NL Eu:N Gd:N Tb:N Dy:N Ho:N Er:N Tm:N Yb:NL Lu:N Hf:LN Ta:NL W:LN Re:N Os:N Ir:N Pt:N Au:N Hg:LN Tl:LN Pb:L Bi:LN Po: At: Rn: Fr: Ra: Ac: Th:N Pa: U:N'
  .split(' ')
  .map((e, i) => {
    const [sym, src] = e.split(':');
    return { z: i + 1, sym, src };
  });

/** Grid position of element `z`: [column, row], 0-based, with the lanthanides and actinides in rows 7 and 8. */
export function cell(z: number): [number, number] {
  if (z === 1) return [0, 0];
  if (z === 2) return [17, 0];
  if (z <= 10) return [z <= 4 ? z - 3 : z + 7, 1];
  if (z <= 18) return [z <= 12 ? z - 11 : z - 1, 2];
  if (z <= 36) return [z - 19, 3];
  if (z <= 54) return [z - 37, 4];
  if (z <= 56) return [z - 55, 5];
  if (z <= 71) return [z - 55, 7];
  if (z <= 86) return [z - 69, 5];
  if (z <= 88) return [z - 87, 6];
  return [z - 87, 8];
}

/** The element's colour with the given sources switched on: its main switched-on source, or none. */
export function madeBy(z: number, on: readonly boolean[]): string | null {
  const e = TABLE[z - 1];
  for (const k of e.src) {
    const i = SOURCES.findIndex((s) => s.key === k);
    if (on[i]) return SOURCES[i].key;
  }
  return null;
}

export const originsFigure = figure(['all'], (_ctx, t) => {
  const f = LOOK.frame(W, 244, 4);
  const g = svg('g');
  f.svg.append(g);
  let on = SOURCES.map(() => false);
  let guessed = false;
  const all = TABLE.filter((e) => e.src).length;
  const paint = () => {
    const parts: SVGElement[] = [];
    const [cw, ch] = [21.4, 24.6];
    let made = 0;
    for (const e of TABLE) {
      const [c, r] = cell(e.z);
      const [x, y] = [7.5 + c * cw, 8 + r * ch + (r >= 7 ? 6 : 0)];
      const src = SOURCES.find((s) => s.key === madeBy(e.z, on));
      if (src) made++;
      parts.push(svg('rect', { x, y, width: cw - 1.4, height: ch - 1.4, fill: src ? src.colour : '#ffffff', 'fill-opacity': src ? 1 : e.src ? 0.55 : 0.12, stroke: INKS.ink, 'stroke-width': 0.6, 'stroke-opacity': src ? 0.6 : 0.3 }));
      if (!e.src) parts.push(svg('path', { d: `M${x},${y + 8}l8,-8M${x},${y + 16}l16,-16M${x + 4},${y + ch - 1.4}l16,-16M${x + 12},${y + ch - 1.4}l8,-8`, stroke: INKS.soft, 'stroke-width': 0.6, opacity: 0.35 }));
      parts.push((e.src ? LOOK.ink : LOOK.soft)(x + cw / 2 - 0.7, y + 16, e.sym, { anchor: 'middle', as: 'note', color: e.src ? INKS.ink : INKS.soft }));
    }
    const [gx, gy] = cell(79);
    parts.push(
      svg('rect', { x: 7.5 + gx * cw - 1, y: 8 + gy * ch - 1, width: cw + 0.6, height: ch + 0.6, fill: 'none', stroke: INKS.ink, 'stroke-width': 2.4 }),
      // In the table's own gap: the count, and what the marks mean.
      LOOK.ink(168, 34, `${made} of ${all}`, { as: 'figure', anchor: 'middle' }), LOOK.soft(168, 51, 'elements accounted for', { anchor: 'middle' }),
      svg('rect', { x: 66, y: 59, width: 12, height: 12, fill: 'none', stroke: INKS.ink, 'stroke-width': 2.4 }), LOOK.soft(83, 70, 'gold'),
      svg('path', { d: 'M126,59h12v12h-12ZM126,67l8,-8M130,71l8,-8', fill: 'none', stroke: INKS.soft, 'stroke-width': 0.8 }), LOOK.soft(143, 70, 'radioactive decay'),
    );
    redraw(g, ...parts);
    if (!guessed) return;
    f.readout.textContent = made === all
      ? 'Every element in nature, accounted for. Gold (outlined) comes mostly from merging neutron stars, though how much also comes from rare kinds of exploding star is still argued about.'
      : `Switch on another source. ${on[SOURCES.findIndex((s) => s.key === 'N')] ? '' : 'Gold, outlined, is still waiting.'}`;
    if (made === all && t.goal === 'all') t.done();
  };
  const row = toggles(SOURCES.map((s) => s.name), on, (o) => { on = o; paint(); });
  row.buttons.forEach((b, i) => (b.style.borderLeft = `6px solid ${SOURCES[i].colour}`));
  f.controls.append(row.node);
  paint();
  guessFirst(t, f, {
    ask: 'Where did most of the gold in a wedding ring come from? Guess first.',
    options: ['The Big Bang', 'Stars exploding', 'Neutron stars colliding'],
    answer: 2,
    sliders: [],
    buttons: row.buttons,
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 2 ? 'Right, as far as anyone knows. ' : ''}Switch on each source of elements, one at a time, and see what it made.`;
    },
  });
  return f.node;
});
