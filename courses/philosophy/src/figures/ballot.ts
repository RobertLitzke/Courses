// One answer to a question, as a row on the clay: a ring to mark it with, the
// words, and, once there is a survey to show, the share of philosophers who
// gave it, as a number and a bar along the foot of the row. The verdict asks
// with these rows and the ledger reads them back.
//
// An orange pebble in the ring is the reader's answer, a small one is what
// they said before. A locked answer is reversed: clay on a black slab.

import { el } from 'didactics/dom';
import { COL } from './kit';
import { GLAZE, LOOK, onClay, onGlaze, styled } from './look';

export interface Marks {
  /** The reader's answer now. */
  mine?: boolean;
  /** Locked in: the row is reversed. */
  slab?: boolean;
  /** What the reader said before the argument. */
  before?: boolean;
  /** Percent of philosophers; null where the survey did not ask. */
  share?: number | null;
  /** A small line under the answer. */
  note?: string;
}

export interface Row {
  node: HTMLElement;
  /** The part that holds the words, a button where the row can be tapped. */
  words: HTMLElement;
  mark: (m: Marks) => void;
}

/** A row for `text`. With `onTap` it is a button. `room` keeps a place for the number. */
export function answerRow(text: string, room: boolean, onTap?: () => void): Row {
  const words = (onTap ? el('button', { type: 'button', onclick: onTap }, text) : el('div', {}, text)) as HTMLElement;
  words.style.cssText = `appearance:none;display:block;box-sizing:border-box;width:100%;min-height:${onTap ? 44 : 34}px;margin:0;border:0;border-radius:0;background:none;color:inherit;text-align:left;font:500 0.95rem/1.35 var(--font);padding:${onTap ? 11 : 7}px ${room ? 58 : 12}px ${onTap ? 12 : 9}px 42px;${onTap ? 'cursor:pointer' : ''}`;
  const pebble = styled('span', '');
  const ring = styled('span', '', pebble);
  ring.setAttribute('aria-hidden', 'true');
  const number = styled('span', '');
  const fill = styled('span', '');
  const track = styled('span', 'position:absolute;left:0;right:0;bottom:0;display:block;pointer-events:none', fill);
  track.setAttribute('aria-hidden', 'true');
  const note = styled('span', '');
  const node = styled('div', '', words, ring, number, note, track);

  const mark = (m: Marks) => {
    const polled = typeof m.share === 'number';
    const orange = m.slab ? COL.you : onClay(COL.you);
    node.style.cssText = `position:relative;margin:0 0 4px;background:${m.slab ? GLAZE : m.mine ? 'rgba(255,255,255,0.42)' : 'none'};color:${m.slab ? LOOK.color.cream : LOOK.color.ink}`;
    // Thickened, not set in bold: bold is wider, and could wrap a line and move every row under the finger.
    words.style.webkitTextStroke = m.mine ? '0.4px' : '0';
    ring.style.cssText = `position:absolute;left:12px;top:${onTap ? 12 : 8}px;box-sizing:border-box;width:18px;height:18px;border-radius:50%;border:1.6px solid ${m.mine || m.before ? orange : LOOK.color.ink};display:grid;place-items:center;pointer-events:none`;
    const size = m.mine ? 10 : 0;
    pebble.style.cssText = `display:block;width:${size}px;height:${size}px;border-radius:50%;background:${COL.you}`;
    number.textContent = polled ? `${Math.round(m.share!)}%` : '';
    number.style.cssText = `position:absolute;right:12px;top:${onTap ? 11 : 7}px;font:700 0.95rem/1.35 var(--font);color:${m.slab ? onGlaze(COL.pros) : LOOK.deep(COL.pros)};pointer-events:none`;
    note.textContent = m.note ?? '';
    note.style.cssText = `display:${m.note ? 'block' : 'none'};padding:0 12px 11px 42px;margin-top:-7px;font:600 0.8rem/1.3 var(--font);color:${m.slab ? onGlaze(COL.you) : LOOK.deep(COL.you)}`;
    // Along the foot: a hairline, and on it the share, out of the whole width.
    track.style.height = polled ? '6px' : '0.8px';
    track.style.background = polled ? (m.slab ? 'rgba(251,230,213,0.22)' : 'rgba(36,24,21,0.12)') : 'rgba(36,24,21,0.28)';
    fill.style.cssText = `display:block;height:100%;width:${polled ? Math.max(0, Math.min(100, m.share!)) : 0}%;background:${m.slab ? onGlaze(COL.pros) : COL.pros}`;
  };
  mark({});
  return { node, words, mark };
}

/** Where the shares come from, with the color they are drawn in. */
export const source = (text: string): HTMLElement =>
  styled('p', `margin:6px 12px 0;font:500 0.76rem/1.4 var(--font);color:${LOOK.color.soft}`, styled('span', `display:inline-block;width:22px;height:6px;margin-right:6px;vertical-align:middle;background:${COL.pros}`), text);
