// Controls most model figures share: a row of chips to pick one of, on/off
// chips, and a plain button. Charts stand on diagram-art's axes, in the
// course's look (./look).

/** A row of chips of which exactly one is on, as a radio group. */
export function pick(names: readonly string[], at: number, onChange: (i: number) => void): { node: HTMLElement; buttons: HTMLButtonElement[]; set: (i: number) => void; value: () => number } {
  let now = at;
  const node = document.createElement('div');
  node.className = 'chips';
  node.setAttribute('role', 'radiogroup');
  const buttons = names.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = n;
    b.setAttribute('role', 'radio');
    b.addEventListener('click', () => set(i));
    node.append(b);
    return b;
  });
  const show = () => buttons.forEach((b, i) => {
    b.classList.toggle('on', i === now);
    b.setAttribute('aria-checked', String(i === now));
  });
  const set = (i: number) => {
    now = i;
    show();
    onChange(i);
  };
  show();
  return { node, buttons, set, value: () => now };
}

/** A row of on/off chips; `onChange` gets which are on. */
export function toggles(names: readonly string[], on: readonly boolean[], onChange: (on: boolean[]) => void): { node: HTMLElement; buttons: HTMLButtonElement[]; set: (i: number, v: boolean) => void; state: () => boolean[] } {
  const state = names.map((_, i) => !!on[i]);
  const node = document.createElement('div');
  node.className = 'chips';
  const show = (i: number) => {
    buttons[i].setAttribute('aria-pressed', String(state[i]));
    buttons[i].classList.toggle('on', state[i]);
  };
  const buttons = names.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = n;
    b.addEventListener('click', () => {
      state[i] = !state[i];
      show(i);
      onChange(state.slice());
    });
    node.append(b);
    return b;
  });
  names.forEach((_, i) => show(i));
  return { node, buttons, set: (i, v) => { state[i] = v; show(i); }, state: () => state.slice() };
}

/** A plain button with words on it. */
export function button(text: string, onClick: () => void, ghost = true): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = ghost ? 'btn btn-ghost btn-small' : 'btn btn-small';
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}
