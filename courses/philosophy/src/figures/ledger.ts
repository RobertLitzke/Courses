// Lesson 25 reads the reader's verdicts back: how many they gave, where they
// sided with the majority of philosophers in the 2020 survey and where not,
// where they changed their mind on a question asked twice, and the pairs of
// answers that pull against each other (tensions.ts). A still: it shows the
// save as it is when the lesson opens.
//
// Purpose: see the pattern in your own answers: how often you stand with most
// philosophers, where you moved, and which two of your answers pull apart.
// One pebble for each question the survey asked; under it your answer and the
// one most gave, as the rows they were picked from (ballot.ts).
//
// { "type": "diagram", "id": "ledger" }

import { el } from 'didactics/dom';
import { answerRow, type Marks } from './ballot';
import { COL, type FigureFactory } from './kit';
import { clay, GLAZE, LOOK, onGlaze, styled } from './look';
import { store, type Verdict } from '../store';
import { askedVerdicts, triggered, type AskedVerdict } from '../verdicts-page';

export interface LedgerReading {
  asked: number;
  answered: number;
  /** Verdicts with a poll, and whether the reader's answer was the one most philosophers gave. */
  polled: { v: AskedVerdict; pick: number; withMost: boolean }[];
  changed: { v: AskedVerdict; before: number; after: number }[];
}

/** The answer most philosophers gave to a polled question. */
const topOf = (v: AskedVerdict): number => v.options.poll!.shares.reduce<number>((b, s, i, all) => ((s ?? -1) > (all[b] ?? -1) ? i : b), 0);

/** What the ledger shows, from a set of saved verdicts. */
export function readLedger(verdicts: Record<string, Verdict>): LedgerReading {
  const asked = askedVerdicts();
  const latest = (a: AskedVerdict) => (a.options.again ? verdicts[a.options.key]?.after : verdicts[a.options.key]?.before);
  const answered = asked.filter((a) => latest(a) !== undefined);
  const polled = answered.filter((a) => a.options.poll).map((v) => {
    const pick = latest(v)!;
    return { v, pick, withMost: pick === topOf(v) };
  });
  const changed = asked.filter((a) => a.options.again).flatMap((v) => {
    const s = verdicts[v.options.key];
    return s?.before !== undefined && s.after !== undefined && s.before !== s.after ? [{ v, before: s.before, after: s.after }] : [];
  });
  return { asked: asked.length, answered: answered.length, polled, changed };
}

const heading = (text: string) => styled('h4', `margin:20px 14px 6px;font:700 1rem/1.3 var(--head);color:${LOOK.color.ink}`, text);
const small = (text: string) => styled('p', `margin:0 14px 2px;font:600 0.78rem/1.4 var(--font);color:${LOOK.color.soft}`, text);
const para = (text: string) => styled('p', 'margin:0 14px 4px;font:500 0.95rem/1.45 var(--font)', text);

/** A question and some of its answers, each marked. */
function entry(v: AskedVerdict, answers: [number, Marks][]): HTMLElement {
  return styled('div', 'padding:8px 0 6px', small(`Lesson ${v.n}`), para(v.options.ask), ...answers.map(([i, m]) => {
    const r = answerRow(v.options.choices[i], typeof m.share === 'number');
    r.mark(m);
    return r.node;
  }));
}

/** The counts, reversed onto black, with a pebble for every question the survey also asked. */
function summary(r: LedgerReading, most: number): HTMLElement {
  const pebble = (withMost: boolean) => styled('span', `display:inline-block;box-sizing:border-box;width:15px;height:15px;margin:0 6px 6px 0;border-radius:50%;border:2px solid ${COL.you};background:${withMost ? COL.you : 'none'}`);
  const key = (withMost: boolean, text: string) => styled('span', 'display:inline-flex;align-items:center;margin-right:14px', pebble(withMost), styled('span', 'margin-bottom:6px', text));
  const sorted = [...r.polled].sort((a, b) => Number(b.withMost) - Number(a.withMost));
  return styled('div', `padding:14px;background:${GLAZE};color:${LOOK.color.cream};font:500 0.95rem/1.45 var(--font)`,
    styled('p', 'margin:0', `You gave ${r.answered} of the ${r.asked} verdicts in the course.${r.polled.length ? ` On ${r.polled.length} of them the 2020 survey asked philosophers a similar question, and you gave the answer most of them gave ${most} ${most === 1 ? 'time' : 'times'}.` : ''}`),
    ...(r.polled.length ? [
      Object.assign(styled('div', 'margin:12px 0 2px;line-height:0', ...sorted.map((p) => pebble(p.withMost))), { ariaHidden: 'true' }),
      styled('p', `margin:0;font-size:0.8rem;color:${onGlaze(COL.you)}`, key(true, 'with most philosophers'), key(false, 'not with most')),
    ] : []));
}

export const ledgerFigure: FigureFactory = Object.assign(
  () => {
    const verdicts = store.get().verdicts;
    const r = readLedger(verdicts);
    const tensions = triggered(verdicts);
    const shell = (...inside: HTMLElement[]) => {
      const ground = clay(...inside);
      ground.classList.add('fig-drawing');
      ground.style.paddingBottom = '14px';
      return { node: el('div.fig-body.fig-still', {}, ground) };
    };
    if (!r.answered) {
      return shell(styled('p', 'margin:0;padding:14px 14px 0;font:500 0.95rem/1.45 var(--font)', 'You have not given any verdicts yet, so there is nothing to read back. Each lesson asks for one before its argument; the Verdicts page in the menu collects them.'));
    }
    const against = r.polled.filter((p) => !p.withMost);
    const lessons = new Map(askedVerdicts().map((a) => [a.options.key, a.n]));
    const share = (v: AskedVerdict, i: number) => v.options.poll?.shares[i];
    return shell(
      summary(r, r.polled.length - against.length),
      ...(against.length ? [heading('Where you differed from most philosophers'), small('Each bar is the share of philosophers who gave that answer.'),
        ...against.map((p) => entry(p.v, [[p.pick, { mine: true, share: share(p.v, p.pick), note: 'You' }], [topOf(p.v), { share: share(p.v, topOf(p.v)), note: 'Most common answer' }]]))] : []),
      ...(r.changed.length ? [heading('Where you changed your mind'),
        ...r.changed.map((c) => entry(c.v, [[c.before, { before: true, note: 'First' }], [c.after, { mine: true, note: 'Later' }]]))] : []),
      heading('Answers that pull against each other'),
      ...(tensions.length
        ? tensions.map((p) => {
          const at = [...new Set([p.a.key, p.b.key].map((k) => lessons.get(k)).filter((n) => n !== undefined))];
          return styled('div', `margin:8px 0;padding:10px 0 8px;border-left:4px solid ${LOOK.deep(COL.objection)};background:rgba(255,255,255,0.3)`, small(`Lesson${at.length > 1 ? 's' : ''} ${at.join(' and ')}`), para(p.text));
        })
        : [para('None of the pairs the course watches for came up in your answers.')]),
    );
  },
  { each: true as const },
) as FigureFactory;
