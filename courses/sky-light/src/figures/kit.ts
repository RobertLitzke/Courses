// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#1f2233',
  soft: '#5f6275',
  paper: '#fbf8f1',
  grid: 'rgba(31, 34, 51, 0.13)',
  /** The reader's own guess or choice, wherever it is shown. */
  you: '#d98a3c',
  good: '#3f8f5a',
  bad: '#c0392b',
  /** The daytime sky, and the night sky behind stars. */
  sky: '#4f86c6',
  night: '#101a33',
  /** The Sun and sunlight before it has crossed the air. */
  sun: '#f2b33d',
  /** A ray of light, traced through air, ice or water. */
  ray: '#d9a521',
  /** The colours of the spectrum when the text names one: red, green, blue and violet light. */
  red: '#d0453a',
  green: '#3f9a4a',
  blue: '#3a63c8',
  violet: '#7b4bc4',
  /** Ice crystals, and water drops. */
  ice: '#7fb3d5',
  water: '#3f7fb5',
  /** The air, drawn as a layer. */
  air: '#cfe0f0',
  /** The ground, and the Earth's shadow. */
  land: '#4a5a44',
  shadow: '#3b4363',
  /** A cloud, lit and in shadow. */
  cloud: '#eef1f6',
  /** A star, and a planet. */
  star: '#fff2c0',
  planet: '#e8b070',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);

/** A number to `d` significant figures, without a run of zeros after the point. */
export const sig = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US', { maximumFractionDigits: 6 });

/** A row of on/off buttons; `onChange` gets which are on. */
export function toggles(names: readonly string[], on: readonly boolean[], onChange: (on: boolean[]) => void): { node: HTMLElement; buttons: HTMLButtonElement[]; set: (i: number, v: boolean) => void } {
  const state = names.map((_, i) => !!on[i]);
  const node = document.createElement('div');
  node.className = 'chips';
  const buttons = names.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = n;
    b.setAttribute('aria-pressed', String(state[i]));
    b.classList.toggle('on', state[i]);
    b.addEventListener('click', () => {
      state[i] = !state[i];
      b.setAttribute('aria-pressed', String(state[i]));
      b.classList.toggle('on', state[i]);
      onChange(state.slice());
    });
    node.append(b);
    return b;
  });
  const set = (i: number, v: boolean) => {
    state[i] = v;
    buttons[i].setAttribute('aria-pressed', String(v));
    buttons[i].classList.toggle('on', v);
  };
  return { node, buttons, set };
}
