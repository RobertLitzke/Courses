// Lesson 22, Charging a card exactly once: a charge whose reply is lost and
// the retry that follows, with and without an idempotency key; what the
// server keeps for each key; a double-entry ledger; and the outbox, which
// keeps a database write and the event about it from drifting apart.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import type { Mark, Message } from 'sysdiagram/sequence';
import { seqFigure } from './sequence-art';
import { COL, figure, named, pick, tint } from './kit';
import { card, code, deep, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// The retry: client, payments API, card network.

export type Lost = 'nothing' | 'request' | 'reply';

export interface RetryRun {
  messages: Message[];
  marks: Mark[];
  /** Times the card was charged. */
  charges: number;
  /** The client ended with an answer. */
  answered: boolean;
}

/** The end of the timeline, ms. */
export const RETRY_END = 1000;

/**
 * One charge of $40 from a shop's server through a payments API to the card
 * network. `lost` says which message of the first try goes missing; the
 * client times out at 600 ms and tries again at 650. With `key`, both tries
 * carry the same idempotency key and the API keeps each key's reply.
 */
export function retryRun(lost: Lost, key: boolean): RetryRun {
  const messages: Message[] = [];
  const marks: Mark[] = [];
  let charges = 0;
  const k = key ? ' (key k7)' : '';
  // The first try.
  messages.push({ from: 'client', to: 'api', send: 0, arrive: 60, label: `charge $40${k}`, color: COL.request, lost: lost === 'request' });
  let charged = false;
  if (lost !== 'request') {
    messages.push({ from: 'api', to: 'net', send: 70, arrive: 130, label: 'authorise', color: COL.request });
    marks.push({ lane: 'net', at: 130, drop: 23, text: 'charged $40', color: COL.write });
    charges++;
    charged = true;
    messages.push({ from: 'net', to: 'api', send: 140, arrive: 200, label: 'approved', at: 0.72, color: COL.answer });
    if (key) marks.push({ lane: 'api', at: 205, drop: 19, text: 'k7: reply saved', color: COL.data });
    messages.push({ from: 'api', to: 'client', send: 210, arrive: 270, label: 'charged', color: COL.answer, lost: lost === 'reply' });
  }
  if (lost === 'nothing') {
    marks.push({ lane: 'client', at: 270, text: 'done', color: COL.answer });
    return { messages, marks, charges, answered: true };
  }
  // No reply: the client times out and tries again.
  marks.push({ lane: 'client', at: 600, text: 'no reply: retry', color: COL.busy });
  messages.push({ from: 'client', to: 'api', send: 650, arrive: 710, label: `charge $40${k}`, color: COL.request });
  if (key && charged) {
    marks.push({ lane: 'api', at: 715, text: 'k7 seen: send saved reply', color: COL.data });
    messages.push({ from: 'api', to: 'client', send: 720, arrive: 780, label: 'charged (saved)', color: COL.answer });
    marks.push({ lane: 'client', at: 780, drop: 11, text: 'done, charged once', color: COL.answer });
    return { messages, marks, charges, answered: true };
  }
  messages.push({ from: 'api', to: 'net', send: 720, arrive: 780, label: 'authorise', color: COL.request });
  charges++;
  marks.push({ lane: 'net', at: 780, drop: 23, text: charges > 1 ? 'charged again' : 'charged $40', color: charges > 1 ? COL.error : COL.write });
  messages.push({ from: 'net', to: 'api', send: 790, arrive: 850, label: 'approved', at: 0.72, color: COL.answer });
  messages.push({ from: 'api', to: 'client', send: 860, arrive: 920, label: 'charged', color: COL.answer });
  marks.push({ lane: 'client', at: 920, drop: 11, text: charges > 1 ? 'done, but charged twice' : 'done, charged once', color: charges > 1 ? COL.error : COL.answer });
  return { messages, marks, charges, answered: true };
}

const LANES = [
  { id: 'client', label: 'Shop\'s server' },
  { id: 'api', label: 'Payments API' },
  { id: 'net', label: 'Card network' },
];

const retryFigure = figure(['once'], (ctx, t) => {
  const LOSTS: Lost[] = ['nothing', 'request', 'reply'];
  let lost: Lost = 'reply';
  let key = false;
  const s = seqFigure(ctx, {
    h: 356, lines: 3, seconds: 8,
    script: () => {
      const run = retryRun(lost, key);
      const end = run.charges > 1
        ? 'The card was charged twice, $80 in all. The API had no way to know the second request was the first one again.'
        : lost === 'reply' ? 'Charged once. The API found key k7 already done and sent back the reply it had saved, without asking the card network again.'
          : lost === 'request' ? 'Charged once: the first request never arrived, so the retry was the only charge.' : 'Charged once, with no retry needed.';
      return {
        lanes: LANES, messages: run.messages, marks: run.marks, tMax: RETRY_END,
        story: [
          { at: 0, text: lost === 'nothing' ? 'The first try goes through and the reply comes back.' : `The ${lost} is lost on the way. The shop's server waits, and cannot tell what happened.` },
          ...(lost === 'nothing' ? [] : [{ at: 600, text: 'Timed out. The shop\'s server sends the charge again.' }]),
          { at: 930, text: end },
        ],
      };
    },
    onTime: (now) => { if (now >= 930 && lost === 'reply' && key) t.done(); },
  });
  // A change of what goes wrong plays from the start.
  const again = () => { s.time.set(0); s.redo(); s.play.play(); };
  s.f.controls.prepend(
    named(pick(['Nothing', 'The request', 'The reply'], 2, (i) => { lost = LOSTS[i]; again(); }), 'Lost:').node,
    named(pick(['No key', 'Idempotency key'], 0, (i) => { key = i === 1; again(); }), 'Retry:').node);
  return s.f.node;
});

// ---------------------------------------------------------------------------
// What the server keeps for a key, and the phases of one request.

const keysStill = () => {
  const s = LOOK.still(400, 486);
  const p: SVGElement[] = [LOOK.ink(12, 22, 'One row of the idempotency_keys table'), card(12, 32, 376, 112, 'data')];
  const row: [string, string][] = [['key', 'k7f3…a91'], ['request fingerprint', 'sha256 of the body'], ['recovery point', 'charge_created'], ['locked at', '14:02:07.410'], ['reply', '(none yet)']];
  row.forEach(([name, val], i) => {
    const y = 32 + i * 22.4;
    if (i) p.push(line(12, y, 388, y, tint(COL.data, 0.35), 1));
    p.push(LOOK.soft(22, y + 15.5, name), code(166, y + 15.5, val, { color: i === 2 ? deep('clock') : TONE.ink, bold: i === 2 }));
  });
  // The phases, down the page: solid for a transaction, dashed for the call between them.
  p.push(LOOK.ink(12, 170, 'One request, and the point each step leaves in the row'));
  const steps: [string, string, string][] = [
    ['Phase 1', 'insert the key row, and the charge as "pending"', 'started'],
    ['Call out', 'ask the card network, passing the key on', ''],
    ['Phase 2', 'save the network\'s answer', 'charge_created'],
    ['Phase 3', 'save the reply', 'finished'],
  ];
  steps.forEach(([name, what, point], i) => {
    const y = 180 + i * 46;
    const out = i === 1;
    p.push(svg('rect', { x: 12, y, width: 376, height: 38, fill: '#f7fafc', 'fill-opacity': out ? 0 : 0.8, stroke: out ? COL.request : COL.data, 'stroke-width': 1.6, ...(out ? { 'stroke-dasharray': '5 4' } : {}) }),
      LOOK.ink(22, y + 16, name, { color: deep(out ? 'request' : 'data') }), LOOK.soft(78, y + 16, out ? 'no transaction open' : 'one transaction'), LOOK.soft(22, y + 31, what),
      ...(point ? [code(380, y + 16, point, { color: deep('clock'), bold: true, anchor: 'end' })] : []));
    if (i) p.push(svg('path', { d: `M200,${y - 8}v7m-4,-4l4,4l4,-4`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.6 }));
  });
  p.push(LOOK.ink(12, 386, 'When a retry comes with the same key'));
  const finds: [string, string][] = [
    ['finished', 'send the saved reply; nothing else runs'],
    ['part way', 'carry on from the recovery point'],
    ['row locked', 'the first is still running: try later'],
    ['different body', 'refuse it: this is another request'],
  ];
  finds.forEach(([found, then], i) => p.push(LOOK.ink(22, 408 + i * 21, found), LOOK.soft(132, 408 + i * 21, then), ...(i ? [line(12, 393 + i * 21, 388, 393 + i * 21, tint(TONE.ink, 0.15), 1)] : [])));
  s.svg.append(...p);
  return { node: s.node };
};

// ---------------------------------------------------------------------------
// A double-entry ledger.

export interface Entry {
  txn: string;
  account: string;
  /** Cents; positive is a debit, negative a credit. */
  cents: number;
}

/** Four transactions of one $40 sale: the charge, the fee, the card network settling, the payout. */
export const LEDGER: readonly Entry[] = [
  { txn: 'T1 charge', account: 'owed by card network', cents: 4000 },
  { txn: 'T1 charge', account: 'owed to merchant', cents: -4000 },
  { txn: 'T2 fee', account: 'owed to merchant', cents: 146 },
  { txn: 'T2 fee', account: 'fee income', cents: -146 },
  { txn: 'T3 settled', account: 'cash at bank', cents: 4000 },
  { txn: 'T3 settled', account: 'owed by card network', cents: -4000 },
  { txn: 'T4 payout', account: 'owed to merchant', cents: 3854 },
  { txn: 'T4 payout', account: 'cash at bank', cents: -3854 },
];

/** Each account's balance: the sum of its entries. */
export function balances(entries: readonly Entry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of entries) out.set(e.account, (out.get(e.account) ?? 0) + e.cents);
  return out;
}

/** Each transaction's sum, which must be zero. */
export function txnSums(entries: readonly Entry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of entries) out.set(e.txn, (out.get(e.txn) ?? 0) + e.cents);
  return out;
}

// ---------------------------------------------------------------------------
// The outbox against writing, then publishing.

export type WriteMode = 'dual' | 'outbox';

export interface WriteTally {
  /** Orders committed in the database. */
  orders: number;
  /** Distinct orders the log has an event for. */
  events: number;
  /** Orders the log will never hear of. */
  missing: number;
  /** Events published more than once (a consumer drops the repeat by its ID). */
  repeats: number;
}

/**
 * What one order's write comes to. Dual write: the database commits, then
 * the app publishes; a crash between the two (chance `crash`) loses the event.
 * Outbox: the order and its event row commit in one transaction; a relay
 * publishes the event and then marks it sent, and a crash between those two
 * makes it publish again later, so the event is never lost but may repeat.
 */
export function writeOne(mode: WriteMode, crash: number, rng: Rng): { event: boolean; repeats: number } {
  if (mode === 'dual') return { event: rng() >= crash, repeats: 0 };
  let repeats = 0;
  while (rng() < crash && repeats < 20) repeats++;
  return { event: true, repeats };
}

/** `n` orders written one way, tallied. */
export function writeRun(mode: WriteMode, crash: number, n: number, seed = 1): WriteTally {
  const rng = makeRng(seed);
  const tally: WriteTally = { orders: 0, events: 0, missing: 0, repeats: 0 };
  for (let i = 0; i < n; i++) {
    const r = writeOne(mode, crash, rng);
    tally.orders++;
    if (r.event) tally.events++;
    else tally.missing++;
    tally.repeats += r.repeats;
  }
  return tally;
}

// The ledger and the outbox are drawn in payments-books.ts.

export const FIGS = {
  'payments-retry': retryFigure,
  'payments-keys': keysStill,
};
