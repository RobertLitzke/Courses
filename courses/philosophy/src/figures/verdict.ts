// The verdict: a question the reader answers before reading the argument
// (and, with "again", once more after it). The answer is saved (store.ts) and
// read back on the Verdicts page. Once locked in, the figure says who holds
// each view and, where the 2020 PhilPapers Survey asked the same question,
// how professional philosophers answered. There is no right answer, so
// nothing is marked right or wrong.
//
// Purpose: take a side before the argument, then see who stands with you and
// how far philosophers agree. The answers are rows on the clay, tapped where
// they stand (ballot.ts); the one locked in is reversed onto a black slab, and
// each answer's share runs along the foot of its own row.
//
// { "type": "interactive_diagram", "id": "verdict", "goal": "answer",
//   "task": "Give your verdict",
//   "options": { "key": "euthyphro", "ask": "…", "choices": ["…", "…"],
//     "who": ["Said after locking in, for each choice", "…"],
//     "poll": { "shares": [62, 26], "source": "PhilPapers Survey 2020, …" },
//     "again": false } }

import { el } from 'didactics/dom';
import { answerRow, source } from './ballot';
import { figure, frame, lockIn, type Options } from './kit';
import { clay, LOOK, styled } from './look';
import { giveVerdict, store } from '../store';

export interface VerdictOptions {
  /** Its name in the save; unique across the course. */
  key: string;
  ask: string;
  choices: string[];
  /** For each choice, who holds it, said once the verdict is in. */
  who?: string[];
  /** Said once the verdict is in, after `who`. */
  then?: string;
  /** The share of professional philosophers for each choice, in percent (null where not asked). */
  poll?: { shares: (number | null)[]; source: string };
  /** Asked after the argument: shows the earlier answer, and saves as `after`. */
  again?: boolean;
}

export function verdictProblems(o: Options | undefined): string[] {
  const v = o as Partial<VerdictOptions> | undefined;
  if (!v) return ['has no options'];
  const out: string[] = [];
  if (!v.key || !/^[a-z0-9-]+$/.test(v.key)) out.push('needs a "key" of lower-case letters, digits and hyphens');
  if (!v.ask) out.push('needs an "ask"');
  if (!Array.isArray(v.choices) || v.choices.length < 2 || v.choices.length > 5) out.push('needs two to five "choices"');
  if (v.who && v.who.length !== v.choices?.length) out.push('"who" needs one line for each choice');
  if (v.poll && v.poll.shares.length !== v.choices?.length) out.push('"poll.shares" needs one share (or null) for each choice');
  if (v.poll && !v.poll.source) out.push('"poll" needs a "source"');
  return out;
}

export const verdictFigure = figure<VerdictOptions & Options>(['answer'], (_ctx, t, o) => {
  const opts = o as VerdictOptions;
  const when = opts.again ? 'after' : 'before';
  const saved = store.get().verdicts[opts.key];
  const earlier = opts.again ? saved?.before : undefined;
  const kept = t.kept as { pick?: number } | undefined;
  const start = kept?.pick ?? saved?.[when];
  let picked = -1;
  let locked = false;

  const rows = opts.choices.map((c, i) => answerRow(c, !!opts.poll, () => pick(i)));
  const list = el('div', { role: 'group', 'aria-label': opts.ask }, ...rows.map((r) => r.node));
  const from = opts.poll ? source(`Philosophers: ${opts.poll.source}`) : null;
  const drawing = clay(styled('p', `margin:0;padding:14px 14px 10px;font:700 1.02rem/1.4 var(--font);color:${LOOK.color.ink}`, opts.ask), list, ...(from ? [from] : []));
  drawing.style.paddingBottom = '12px';
  const f = frame({ drawing, lines: 4 });
  const lock = lockIn('Lock it in', () => settle(picked, true));
  const change = el('button.btn.btn-small', { type: 'button', onclick: () => reopen() }, 'Change my answer') as HTMLButtonElement;
  f.controls.append(lock, change);
  f.readout.textContent = opts.again ? 'Answer again, now that you have read the argument.' : 'Pick the answer closest to yours. There is no wrong one.';

  function paint() {
    rows.forEach((r, i) => {
      const mine = i === picked;
      r.mark({
        mine, slab: mine && locked, before: i === earlier, share: locked ? opts.poll?.shares[i] : undefined,
        note: i !== earlier ? undefined : mine && locked ? 'You said this before the argument too' : 'You said this before the argument',
      });
      const b = r.words as HTMLButtonElement;
      b.disabled = locked;
      b.style.cursor = locked ? 'default' : 'pointer';
      b.setAttribute('aria-pressed', String(mine));
      if (mine && locked) b.setAttribute('aria-label', `Your answer: ${opts.choices[i]}`);
      else b.removeAttribute('aria-label');
    });
    if (from) from.style.display = locked ? '' : 'none';
    lock.style.display = locked ? 'none' : '';
    lock.disabled = picked < 0;
    change.style.display = locked ? '' : 'none';
  }

  function pick(i: number) {
    if (locked) return;
    picked = i;
    paint();
  }

  function settle(i: number, fresh: boolean) {
    if (i < 0) return;
    if (fresh) giveVerdict(opts.key, when, i);
    t.keep({ pick: i });
    picked = i;
    locked = true;
    paint();
    const said = [opts.who?.[i], opts.then].filter(Boolean).join(' ');
    // *Titles* are set in italics, as in the lesson.
    f.readout.replaceChildren(...(said || 'Your answer is kept on the Verdicts page.').split('*').map((x, k) => (k % 2 ? el('em', {}, x) : document.createTextNode(x))));
    t.done();
  }

  function reopen() {
    locked = false;
    paint();
  }

  paint();
  if (start !== undefined && start >= 0 && start < opts.choices.length) settle(start, false);
  return f.node;
}, { options: verdictProblems });
