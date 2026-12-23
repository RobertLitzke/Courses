// A dialogue the reader takes part in: at each turn they pick what the other
// speaker says (from replies the speaker really gives, or could), and the
// philosopher answers that reply. The transcript builds up in a box of fixed
// height, so the controls do not move. Lesson 1 uses it for the Euthyphro.
//
// Purpose: feel why each reply that sounds right runs into trouble. The two
// face each other over the exchange (heads.ts); the questioner's lines keep to
// the left and the reader's side to the right, so who is pressing whom shows.
//
// { "type": "interactive_diagram", "id": "dialogue", "goal": "end", "task": "…",
//   "options": { "a": "Socrates", "b": "Euthyphro", "open": "What Socrates asks first",
//     "turns": [ { "replies": [ { "say": "What Euthyphro might say", "answer": "Socrates' answer to it" } ],
//                  "then": "Socrates' next question, after whichever reply" } ],
//     "end": "Said when the dialogue is over" } }

import { el } from 'didactics/dom';
import { head } from './heads';
import { choices as chipRow, COL, figure, frame, type Options } from './kit';
import { clay, LOOK, styled } from './look';

export interface DialogueTurn {
  replies: { say: string; answer: string }[];
  /** The philosopher's next question, whichever reply was picked. */
  then?: string;
}

export interface DialogueOptions {
  a: string;
  b: string;
  open: string;
  turns: DialogueTurn[];
  end: string;
}

export function dialogueProblems(o: Options | undefined): string[] {
  const d = o as Partial<DialogueOptions> | undefined;
  if (!d) return ['has no options'];
  const out: string[] = [];
  if (!d.a || !d.b) out.push('needs the speakers "a" and "b"');
  if (!d.open) out.push('needs an "open" line');
  if (!Array.isArray(d.turns) || !d.turns.length) out.push('needs "turns"');
  for (const [i, t] of (d.turns ?? []).entries()) {
    if (!Array.isArray(t.replies) || t.replies.length < 2) out.push(`turn ${i + 1} needs two or more replies`);
    for (const r of t.replies ?? []) if (!r.say || !r.answer) out.push(`turn ${i + 1}: a reply needs "say" and "answer"`);
  }
  if (!d.end) out.push('needs an "end"');
  return out;
}

export const dialogueFigure = figure<DialogueOptions & Options>(['end'], (_ctx, t, o) => {
  const d = o as DialogueOptions;
  const [asks, replies] = [LOOK.deep(COL.socrates), LOOK.deep(COL.other)];
  const who = (name: string, color: string, right: boolean) => styled('div', `display:flex;align-items:flex-end;gap:8px;${right ? 'flex-direction:row-reverse;text-align:right' : ''}`,
    head(name, right ? -1 : 1), styled('b', `padding-bottom:9px;font:700 0.95rem/1.2 var(--font);color:${color}`, name));
  const log = el('div', { 'aria-live': 'polite', tabindex: '0', role: 'log', 'aria-label': `${d.a} and ${d.b}` });
  log.style.cssText = 'position:relative;height:262px;overflow-y:auto;padding:2px 0 8px;box-sizing:border-box;scrollbar-width:thin';
  const drawing = clay(styled('div', `display:flex;justify-content:space-between;align-items:flex-end;padding:8px 12px 0;border-bottom:1.6px solid ${LOOK.color.ink}`, who(d.a, asks, false), who(d.b, replies, true)), log);
  const f = frame({ drawing, lines: 2 });
  const line = (name: string, text: string, reader = false) => {
    const color = reader ? replies : asks;
    const p = styled('p', `margin:9px ${reader ? 12 : 34}px 0 ${reader ? 34 : 12}px;padding:${reader ? 7 : 1}px 10px;font:500 0.95rem/1.45 var(--font);${reader ? `background:rgba(255,255,255,0.42);border-right:4px solid ${color}` : `border-left:4px solid ${color}`}`,
      styled('b', `color:${color}`, `${name}: `), text);
    log.append(p);
    return p;
  };
  const picks: number[] = [];
  const show = (k: number) => {
    f.controls.replaceChildren();
    if (k >= d.turns.length) {
      f.readout.textContent = d.end;
      t.keep({ picks });
      t.done();
      return;
    }
    f.readout.textContent = `What does ${d.b} say? Pick a reply (${k + 1} of ${d.turns.length}).`;
    const turn = d.turns[k];
    const row = chipRow(turn.replies.map((r) => r.say), (i) => answer(k, i));
    // Replies run to several lines, so square corners and room between lines.
    row.node.querySelectorAll('button').forEach((b) => (b.style.cssText = 'border-radius:4px;width:100%;line-height:1.35;padding:10px 12px'));
    f.controls.append(row.node);
  };
  const answer = (k: number, i: number) => {
    const turn = d.turns[k];
    picks[k] = i;
    line(d.b, turn.replies[i].say, true);
    const back = line(d.a, turn.replies[i].answer);
    if (turn.then) line(d.a, turn.then);
    // Down to the next question, but never past the start of the answer.
    log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, back.offsetTop - 6);
    show(k + 1);
  };
  line(d.a, d.open);
  const kept = (t.kept as { picks?: number[] } | undefined)?.picks;
  if (kept && kept.length === d.turns.length) {
    for (const [k, i] of kept.entries()) {
      const turn = d.turns[k];
      if (!turn.replies[i]) break;
      picks[k] = i;
      line(d.b, turn.replies[i].say, true);
      line(d.a, turn.replies[i].answer);
      if (turn.then) line(d.a, turn.then);
    }
    show(d.turns.length);
  } else show(0);
  return f.node;
}, { options: dialogueProblems });
