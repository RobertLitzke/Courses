// Lesson 22's ledger and outbox: a double-entry ledger laid out so that every
// row adds to zero, and the same orders saved and published in two designs,
// with crashes between the steps.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { traffic } from '../../../../models/diagram-art/src/traffic';
import { animate, COL, figure, named, pick, slider, tint } from './kit';
import { deep, LIT, LOOK, TONE } from './look';
import { balances, LEDGER, txnSums, type WriteMode } from './payments';
import { engine, roads, trips } from './trips-art';

const money = (c: number) => `${c < 0 ? '−' : c > 0 ? '+' : ''}${(Math.abs(c) / 100).toFixed(2)}`;

const ledgerStill = () => {
  const s = LOOK.still(400, 316);
  const accounts: [string, string[]][] = [
    ['owed by card network', ['owed by', 'card network']], ['owed to merchant', ['owed to', 'merchant']], ['fee income', ['fee', 'income']], ['cash at bank', ['cash', 'at bank']],
  ];
  const X = (i: number) => [160, 228, 282, 336][i];
  const parts: SVGElement[] = [LOOK.ink(12, 20, 'Entries, in dollars', { as: 'title' }), LOOK.soft(12, 37, 'Append only. Debits are +, credits are −.')];
  accounts.forEach(([, words], i) => words.forEach((w, k) => parts.push(LOOK.ink(X(i), 62 + k * 14, w, { anchor: 'end' }))));
  parts.push(LOOK.ink(388, 76, 'sum', { anchor: 'end', color: deep('answer') }));
  const sums = txnSums(LEDGER);
  [...sums.keys()].forEach((txn, r) => {
    const y = 84 + r * 34;
    parts.push(svg('rect', { x: 8, y, width: 384, height: 30, fill: '#f7fafc', 'fill-opacity': 0.8 }), LOOK.ink(14, y + 20, txn.slice(3).replace(/^./, (c) => c.toUpperCase())));
    for (const e of LEDGER.filter((x) => x.txn === txn)) {
      const i = accounts.findIndex(([a]) => a === e.account);
      parts.push(svg('rect', { x: X(i) - 53, y: y + 4, width: 57, height: 22, fill: tint(e.cents < 0 ? COL.write : COL.request, 0.13) }), LOOK.ink(X(i), y + 20, money(e.cents), { anchor: 'end', color: deep(e.cents < 0 ? 'write' : 'request') }));
    }
    parts.push(LOOK.ink(388, y + 20, (sums.get(txn)! / 100).toFixed(2), { anchor: 'end', color: deep('answer') }));
  });
  const y = 226;
  const b = balances(LEDGER);
  parts.push(line(8, y, 392, y, TONE.ink, 1.3), LOOK.ink(14, y + 21, 'Balances'));
  accounts.forEach(([a], i) => parts.push(LOOK.ink(X(i), y + 21, b.get(a) ? money(b.get(a)!) : '0.00', { anchor: 'end', color: b.get(a) ? TONE.ink : TONE.soft })));
  parts.push(LOOK.ink(388, y + 21, '0.00', { anchor: 'end', color: deep('answer') }), line(8, y + 32, 392, y + 32, TONE.ink, 0.8, { opacity: 0.3 }),
    LOOK.soft(12, y + 52, 'Down a column: a balance is the sum of its entries.'),
    LOOK.soft(12, y + 68, 'Across a row: every transaction sums to zero,'),
    LOOK.soft(12, y + 84, 'so all the balances together sum to zero.', { color: deep('answer') }));
  s.svg.append(...parts);
  return { node: s.node };
};

/** What became of one order: how many times its event was published, or lost for good. */
interface Order { sent: number; lost: boolean }

const APP = [62, 78] as const;
const DB = [204, 78] as const;
const RELAY = [204, 176] as const;
const LOG = [340, 176] as const;
const LOWER = 176;
const TO_DB = [[88, 78], [180, 78]] as const;
const TO_LOG = [[62, 96], [62, LOWER], [314, LOWER]] as const;
const TO_RELAY = [[204, 98], [204, 158]] as const;
const RELAY_OUT = [[230, LOWER], [314, LOWER]] as const;
/** Orders shown in the tally: the last this many. */
const SHOWN = 20;

const outboxFigure = figure(['outbox'], (ctx, t) => {
  const f = LOOK.frame(400, 326, 3, LOOK.dusk);
  let mode: WriteMode = 'dual';
  let crash = 0.15;
  let clock = 0;
  let nextOrder = 0;
  let nextPoll = 0;
  let appDown = -1;
  let relayDown = -1;
  let orders: Order[] = [];
  let pending: Order[] = [];
  const rng = makeRng(7);
  const street = svg('g');
  const app = engine('server', ...APP);
  const db = engine('db', ...DB, { h: 34 });
  const relay = engine('server', ...RELAY);
  const log = engine('queue', ...LOG);
  const plot = svg('rect', { x: RELAY[0] - 23, y: RELAY[1] - 15, width: 46, height: 30, fill: 'none', stroke: 'none' });
  const go = trips();
  const rows = traffic({ edge: 'none' });
  const words = svg('g');
  const tallyG = svg('g');
  f.svg.append(street, plot, rows.node, go.node, app.whole, db.whole, relay.whole, log.whole, words, tallyG);

  const lay = () => {
    street.replaceChildren(roads(mode === 'dual' ? [TO_DB, TO_LOG] : [TO_DB, TO_RELAY, RELAY_OUT]));
    relay.whole.setAttribute('display', mode === 'dual' ? 'none' : '');
    redraw(words,
      LOOK.cream(APP[0], 52, 'Shop app', { anchor: 'middle' }), LOOK.pale(12, 26, mode === 'dual' ? 'saves, then publishes' : 'one transaction for both'),
      LOOK.cream(DB[0], 46, 'Database', { anchor: 'middle' }),
      ...(mode === 'outbox' ? [LOOK.cream(DB[0] + 34, 74, 'Outbox: events'), LOOK.cream(DB[0] + 34, 88, 'not sent yet'), LOOK.cream(172, 172, 'Relay', { anchor: 'end' }), LOOK.pale(172, 187, 'publishes, then marks sent', { anchor: 'end' })] : []),
      LOOK.cream(LOG[0], 146, 'Event log', { anchor: 'middle' }));
  };
  const paint = () => {
    app.up(clock >= appDown);
    relay.up(clock >= relayDown);
    rows.draw(mode === 'outbox' ? pending.slice(0, 14).map((o, i) => ({ key: o, x: DB[0] + 40 + (i % 7) * 13, y: 104 + Math.floor(i / 7) * 13, color: LIT.busy, from: [DB[0] + 20, 104] as const })) : []);
  };
  /** The last orders one under the other: saved above, published below, so a gap is an order nobody hears of. */
  const tally = () => {
    const last = orders.slice(-SHOWN);
    const X = (i: number) => 92 + i * 15.2;
    const box = (x: number, y: number, fill: string, stroke = fill) => svg('rect', { x: x - 5.5, y: y - 5.5, width: 11, height: 11, fill, stroke, 'stroke-width': 1.3 });
    const missing = orders.filter((o) => o.lost).length;
    const published = orders.filter((o) => o.sent).length;
    const twice = orders.reduce((s, o) => s + Math.max(0, o.sent - 1), 0);
    redraw(tallyG,
      line(12, 218, 388, 218, TONE.cream, 0.8, { opacity: 0.25 }),
      LOOK.pale(12, 235, `The last ${SHOWN} orders, side by side in both places`),
      LOOK.cream(12, 260, 'Saved'), LOOK.cream(12, 284, 'Published'),
      ...last.flatMap((o, i) => [
        box(X(i), 256, LIT.write),
        o.lost ? svg('g', {}, box(X(i), 280, 'none', LIT.error), svg('path', { d: `M${X(i) - 4},276l8,8m0,-8l-8,8`, stroke: LIT.error, 'stroke-width': 2 }))
          : o.sent ? box(X(i), 280, LIT.answer) : box(X(i), 280, 'none', 'rgba(180,195,216,0.5)'),
        ...(o.sent > 1 ? [LOOK.cream(X(i), 303, String(o.sent), { anchor: 'middle' })] : [])]),
      ...(twice ? [LOOK.pale(12, 303, 'times sent')] : []));
    f.readout.textContent = mode === 'dual'
      ? `${orders.length} orders saved, ${published} events published. ${missing ? `${missing} order${missing > 1 ? 's' : ''} the rest of the company will never hear about.` : 'None lost yet.'}`
      : `${orders.length} orders saved, ${published} published, none lost. ${twice ? `${twice} event${twice > 1 ? 's were' : ' was'} sent again after a relay crash; consumers drop repeats by event ID.` : ''}`;
  };
  const tick = (dt: number, draw = true) => {
    clock += dt;
    if (clock >= nextOrder) {
      nextOrder = clock + 0.95;
      const design = mode;
      const crashed = design === 'dual' && rng() < crash;
      go.send(TO_DB, LIT.write, () => {
        const o: Order = { sent: 0, lost: false };
        orders.push(o);
        if (design === 'outbox') pending.push(o);
        else if (crashed) { o.lost = true; appDown = clock + 0.6; }
        else go.send(TO_LOG, LIT.write, () => { o.sent++; if (draw) tally(); });
        if (draw) tally();
      });
    }
    if (mode === 'outbox' && clock >= nextPoll && pending.length) {
      nextPoll = clock + 0.62;
      const o = pending[0];
      const dies = rng() < crash;
      go.send(TO_RELAY, LIT.write, () => go.send(RELAY_OUT, LIT.write, () => {
        o.sent++;
        // The relay stops before it can mark the event sent, so it will send it again.
        if (dies) relayDown = clock + 0.5;
        else pending = pending.filter((x) => x !== o);
        if (draw) tally();
      }));
    }
    go.step(dt, draw);
  };
  const reset = () => {
    orders = [];
    pending = [];
    [clock, nextOrder, nextPoll, appDown, relayDown] = [0, 0, 0, -1, -1];
    go.clear();
    // A few orders have gone through already.
    for (let i = 0; i < 160; i++) tick(0.04, false);
    lay();
    paint();
    tally();
  };
  const check = () => { if (mode === 'outbox' && crash >= 0.1) t.done(); };
  const modes = named(pick(['Write, then publish', 'Outbox'], 0, (i) => { mode = i ? 'outbox' : 'dual'; reset(); check(); }), 'Design:');
  const crashes = slider('Crashes', 0, 0.4, 0.05, crash, (v) => `${Math.round(v * 100)}% of steps`, (v) => { crash = v; check(); }, 'error');
  f.controls.append(modes.node, crashes.node);
  reset();
  animate(f.svg, ctx, (dt) => { tick(dt); paint(); });
  return f.node;
});

export const FIGS = {
  'payments-ledger': ledgerStill,
  'payments-outbox': outboxFigure,
};
