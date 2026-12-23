// A guess before the controls unlock, as Clouds' figures ask it: the choices
// and a button, the sliders locked under them, and the guess kept so the
// figure comes back as it was left.

import { el } from 'didactics/dom';
import { choices, lock, lockIn, type Slider, type Task } from './kit';

export interface Asked {
  /** Still waiting for the guess. */
  asking: () => boolean;
  /** Which was picked, or -1. */
  picked: () => number;
  /** Say on the choices whether the guess was right. */
  mark: () => boolean;
  /** Put back a kept guess, if there is one. Call it once everything is made. */
  begin: () => void;
}

export interface AskOptions {
  /** The goal the guess comes before; for another goal nothing is asked. */
  goal: string;
  options: readonly string[];
  right: number;
  button: string;
  sliders: readonly Slider[];
  /** Another row of choices, put before the sliders and shown once the guess is made. */
  also?: HTMLElement;
  /** What the guess sets going. */
  go: () => void;
}

export function ask(t: Task, controls: HTMLElement, o: AskOptions): Asked {
  let asking = t.goal === o.goal;
  const also = o.also ? el('div.fig-guess', {}, o.also) : null;
  const pick = choices(o.options, () => (button.disabled = false));
  const button = lockIn(o.button, () => {
    asking = false;
    t.keep(pick.picked());
    pick.freeze(true);
    button.hidden = true;
    lock(o.sliders, false);
    if (also) also.style.display = '';
    o.go();
  });
  button.disabled = true;
  if (asking) controls.append(el('div.fig-guess', {}, pick.node, button));
  if (also) controls.append(also);
  controls.append(...o.sliders.map((s) => s.node));
  lock(o.sliders, asking);
  if (also && asking) also.style.display = 'none';
  return {
    asking: () => asking,
    picked: () => pick.picked(),
    mark: () => pick.mark(o.right),
    begin: () => {
      if (!asking || typeof t.kept !== 'number' || !o.options[t.kept]) return;
      pick.pick(t.kept);
      button.click();
    },
  };
}
