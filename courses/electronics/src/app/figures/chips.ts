// A row of chips that picks one value, as several figures use under their drawings.

import { el } from 'didactics/dom';

/** A row of chips, one picked, which calls `pick` with the chosen value. */
export function chipRow<T>(values: readonly T[], show: (v: T) => string, at: () => T, pick: (v: T) => void): HTMLElement {
  const row = el('div.chips', { style: 'margin: 4px 0 8px' });
  const paint = () => row.replaceChildren(...values.map((v) => el('button.chip', { type: 'button', className: v === at() ? 'chip on' : 'chip', onclick: () => { pick(v); paint(); } }, show(v))));
  paint();
  return row;
}
