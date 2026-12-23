// Two figures drawn from a lesson's JSON, used in more than one lesson.
//
// `choice`: one question, answered before the lesson says what happened. With
// an `answer` it is marked right or wrong; without one it is a verdict, and
// each choice gets its own reply. Options: { ask, choices, answer?, why?,
// replies? }.
//
// `blame`: a prediction in trouble, built from the parts it rested on, each a
// row on the clay. Tap a row to blame it and read who did, and what came of it; the task is
// to try every part. Options: { title, predicted, seen, parts: [{ name, who }] }.

import { el } from 'didactics/dom';
import { verdict, type Options } from 'didactics/figure';
import { figure, frame, lockIn } from './kit';
import { CLAY, clay, GLAZE, INK, LOOK, styled, tapRow } from './look';

interface ChoiceOptions extends Options {
  ask: string;
  choices: string[];
  answer?: number;
  why?: string[];
  /** What the lesson says to each choice, shown once it is locked in. */
  replies?: string[];
}

function choiceProblems(o: Options | undefined): string[] {
  const c = o as ChoiceOptions | undefined;
  if (!c?.ask || !Array.isArray(c.choices) || c.choices.length < 2) return ['needs "ask" and two or more "choices"'];
  const out: string[] = [];
  if (c.answer !== undefined && !(c.answer >= 0 && c.answer < c.choices.length)) out.push(`answer ${c.answer} is not one of its choices`);
  if (c.replies && c.replies.length !== c.choices.length) out.push('needs one reply per choice');
  if (c.answer === undefined && !c.replies) out.push('a verdict with no answer needs "replies"');
  return out;
}

// What the reader should do: take a side before the lesson tells. The question
// and its answers are Philosophy's clay ballot; the one locked in goes black.
export const choiceFigure = figure<ChoiceOptions>(['answer'], (_ctx, t, o) => {
  const rows = (o?.choices ?? []).map((c, i) => tapRow([c], () => pick(i)));
  const list = el('div', { role: 'group', 'aria-label': o?.ask ?? '' }, ...rows.map((r) => r.node));
  const f = frame({ drawing: clay(styled('p', `margin:0;padding:14px 14px 10px;font:700 1rem/1.4 var(--font);color:${INK.ink}`, o?.ask ?? ''), list), lines: 4 });
  if (!o) return f.node;
  let [picked, locked] = [-1, false];
  const lock = lockIn('Lock it in', () => settle());
  lock.disabled = true;
  f.controls.append(lock);
  f.readout.textContent = 'Pick the answer closest to yours, then lock it in.';
  const paint = () => rows.forEach((r, i) => {
    r.node.disabled = locked;
    r.mark({ on: i === picked, slab: locked && i === picked });
  });
  const pick = (i: number) => {
    if (locked) return;
    picked = i;
    lock.disabled = false;
    paint();
  };
  const settle = () => {
    if (picked < 0 || locked) return;
    locked = true;
    if (!t.card) t.keep(picked);
    paint();
    rows[picked].node.setAttribute('aria-label', `Your answer: ${o.choices[picked]}`);
    lock.remove();
    f.readout.textContent = o.replies?.[picked] ?? '';
    if (o.answer === undefined) f.controls.style.display = 'none';
    else {
      const right = picked === o.answer;
      const why = right ? [o.why?.[o.answer] ?? ''] : [o.why?.[picked] ?? '', o.why?.[o.answer] ?? ''];
      f.controls.append(verdict(right, right ? 'Your guess was right.' : `Your guess was wrong. The answer: ${o.choices[o.answer]}.`, why));
      if (!o.replies) f.readout.style.display = 'none';
      t.card?.verdict(right);
    }
    if (t.goal === 'answer') t.done();
  };
  paint();
  queueMicrotask(() => {
    if (t.card || typeof t.kept !== 'number' || locked || !rows[t.kept]) return;
    pick(t.kept);
    settle();
  });
  return f.node;
}, { options: choiceProblems });

interface BlameOptions extends Options {
  title: string;
  /** What the bundle predicted, and what was seen. */
  predicted: string;
  seen: string;
  parts: { name: string; who: string }[];
}

function blameProblems(o: Options | undefined): string[] {
  const b = o as BlameOptions | undefined;
  if (!b?.title || !b.predicted || !b.seen) return ['needs "title", "predicted" and "seen"'];
  if (!Array.isArray(b.parts) || b.parts.length < 2 || b.parts.length > 5) return ['needs two to five "parts"'];
  return b.parts.flatMap((p, i) => (p.name && p.who ? [] : [`part ${i + 1} needs "name" and "who"`]));
}

/** The color of blame, deep enough for the clay. */
const BLAME = LOOK.deep('#b4372f');

// What the reader should work out: the prediction rested on every part at once,
// so if it fails, any one of them could be the part that is wrong.
export const blameFigure = figure<BlameOptions>(['all-blamed'], (_ctx, t, o) => {
  if (!o) return frame({ drawing: clay(), lines: 5 }).node;
  const tried = new Set<number>();
  let on = -1;
  const rows = o.parts.map((p, i) => tapRow([styled('span', `color:${BLAME};font-weight:700`, 'Blame'), ` ${p.name.replace(/^The /, 'the ')}`], () => pickPart(i)));
  const small = `margin:0;padding:8px 14px 5px 42px;font:500 0.8rem/1.35 var(--font);color:${INK.soft}`;
  const slab = styled('p', '');
  const link = styled('p', small);
  const f = frame({
    drawing: clay(
      styled('p', `margin:0;padding:14px 14px 2px;font:700 1rem/1.35 var(--font);color:${INK.ink}`, o.title),
      styled('p', `${small};padding-left:14px`, 'It rests on all of these being right:'),
      el('div', { role: 'group', 'aria-label': o.title }, ...rows.map((r) => r.node)),
      link, slab,
      styled('p', `margin:0;padding:9px 14px 4px 42px;font:700 0.95rem/1.35 var(--font);color:${BLAME}`, o.seen)),
    lines: 7,
  });
  f.controls.style.display = 'none';
  const paint = () => {
    rows.forEach((r, i) => r.mark({ on: i === on, tried: tried.has(i), color: BLAME }));
    link.textContent = on < 0 ? 'and together they give' : 'with that part wrong, this no longer follows';
    // What followed is on a black slab; take a part away and only its outline is left.
    slab.style.cssText = `margin:0;box-sizing:border-box;padding:10px 14px 10px 42px;font:700 0.95rem/1.35 var(--font);${on < 0 ? `background:${GLAZE};color:${CLAY};box-shadow:inset 0 0 0 1.6px ${GLAZE}` : `background:none;color:${INK.soft};outline:1.6px dashed ${INK.soft};outline-offset:-4px`}`;
    slab.textContent = o.predicted;
  };
  const pickPart = (i: number) => {
    on = i;
    tried.add(i);
    paint();
    f.readout.textContent = o.parts[i].who;
    if (tried.size === o.parts.length && t.goal === 'all-blamed') t.done();
  };
  f.readout.textContent = 'Every part above went into the prediction. Tap one to blame it, and see who did.';
  paint();
  return f.node;
}, { options: blameProblems });
