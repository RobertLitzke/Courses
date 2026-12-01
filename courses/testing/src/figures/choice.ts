// Two figures drawn from a lesson's JSON, used in more than one lesson.
//
// `choice`: one question, answered before the lesson says what happened. With
// an `answer` it is marked right or wrong; without one it is a verdict, and
// each choice gets its own reply. Options: { ask, choices, answer?, why?,
// replies? }.
//
// `blame`: a prediction that failed, built from the parts it rested on, each a
// box. Tap a box to blame it and read who did, and what came of it; the task is
// to try every part. Options: { title, predicted, seen, parts: [{ name, who }] }.

import { svg } from 'didactics/dom';
import { arrow, note, redraw, small } from 'didactics/draw';
import type { Options } from 'didactics/figure';
import { COL, figure, frame, guessFirst, tint } from './kit';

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

export const choiceFigure = figure<ChoiceOptions>(['answer'], (_ctx, t, o) => {
  const f = frame({ drawing: svg('svg', { viewBox: '0 0 400 1', class: 'fig-svg', 'aria-hidden': 'true' }), lines: 4 });
  f.drawing.setAttribute('style', 'display:none');
  if (!o) return f.node;
  guessFirst(t, f, {
    ask: o.ask,
    options: o.choices,
    answer: o.answer,
    why: o.why,
    sliders: [],
    after: (pick) => {
      f.readout.textContent = o.replies?.[pick] ?? '';
      if (t.goal === 'answer') t.done();
    },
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

/** Split `text` into lines of at most `n` characters, at spaces. */
const wrapText = (text: string, n: number): string[] => {
  const out: string[] = [];
  let lineText = '';
  for (const w of text.split(' ')) {
    if (lineText && (lineText + ' ' + w).length > n) {
      out.push(lineText);
      lineText = w;
    } else lineText = lineText ? `${lineText} ${w}` : w;
  }
  if (lineText) out.push(lineText);
  return out;
};

export const blameFigure = figure<BlameOptions>(['all-blamed'], (_ctx, t, o) => {
  const W = 400;
  const H = 214;
  const f = frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  if (!o) return f.node;
  const n = o.parts.length;
  const tried = new Set<number>();
  let on = -1;
  const boxW = (W - 28 - (n - 1) * 8) / n;
  const bx = (i: number) => 14 + i * (boxW + 8);
  const paint = () => {
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    parts.push(note(14, 20, o.title, { bold: true }));
    o.parts.forEach((p, i) => {
      const x = bx(i);
      const box = svg('rect', {
        x, y: 36, width: boxW, height: 50, rx: 6,
        fill: i === on ? tint(COL.bad, 0.16) : tried.has(i) ? tint(COL.soft, 0.08) : '#fff',
        stroke: i === on ? COL.bad : COL.soft, 'stroke-width': i === on ? 2 : 1, style: 'cursor:pointer',
      });
      box.addEventListener('click', () => pickPart(i));
      parts.push(box);
      wrapText(p.name, Math.max(10, Math.floor(boxW / 6.2))).slice(0, 4).forEach((l, k) => {
        const tx = small(x + boxW / 2, 52 + k * 11, l, { anchor: 'middle', bold: true, attrs: { style: 'pointer-events:none' } });
        parts.push(tx);
      });
      parts.push(arrow(x + boxW / 2, 88, W / 2, 122, COL.soft, 1));
    });
    parts.push(svg('rect', { x: 60, y: 124, width: W - 120, height: 26, rx: 6, fill: tint(COL.newton, 0.14), stroke: COL.newton }));
    parts.push(small(W / 2, 141, o.predicted, { anchor: 'middle', bold: true }));
    parts.push(svg('rect', { x: 60, y: 172, width: W - 120, height: 26, rx: 6, fill: '#fff', stroke: COL.seen }));
    parts.push(small(W / 2, 189, o.seen, { anchor: 'middle', bold: true }));
    parts.push(small(W / 2 + 92, 164, 'they disagree', { fill: COL.bad, bold: true }), arrow(W / 2 + 80, 152, W / 2 + 80, 170, COL.bad, 1.5));
    redraw(g, ...parts);
  };
  const pickPart = (i: number) => {
    on = i;
    tried.add(i);
    paint();
    f.readout.textContent = o.parts[i].who;
    if (tried.size === n && t.goal === 'all-blamed') t.done();
  };
  const buttons = o.parts.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = `Blame ${p.name.replace(/^The /, 'the ')}`;
    b.addEventListener('click', () => pickPart(i));
    return b;
  });
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(...buttons);
  f.controls.append(row);
  f.readout.textContent = 'Every part above went into the prediction. Tap one to blame it, and see who did.';
  paint();
  return f.node;
}, { options: blameProblems });
