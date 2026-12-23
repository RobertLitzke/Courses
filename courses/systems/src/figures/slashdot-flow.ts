// Lesson 2, Which box fills first: a web tier in front of one database, as a
// town at night. What the reader should work out: the part whose line fills
// first sets what the whole system can do, and machines added anywhere else
// only move the crowd along to it.
// A marquee and a playground: turn up the requests, add web servers, watch
// where the lights pile up. Goal 'database': the database's line is full while
// the web servers still have room.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { duration, round } from 'sysdiagram/numbers';
import { System, type PartSpec } from './diagram';
import { Busy, DB_QUEUE, inFlight } from './slashdot';
import { animate, figure, frame, slider } from './kit';
import { stage } from '../../../../models/diagram-art/src/stage';
import { drawFlow, H, plotX, streetLength, W } from './slashdot-flow-art';
import { LIT, LOOK, TONE } from './look';

const WEBS = 6;
/** Milliseconds of the system's clock to a second on screen. */
const SPEED = 50;
/** Milliseconds a unit of street takes, so every light travels at one speed: 350 units a second on screen, and about 45 ms from a reader to the database. */
const PER_UNIT = 1 / 7;
const trip = (from: string, to: string) => ({ from, to, ms: streetLength(from, to) * PER_UNIT });
/** The window the numbers are taken over, ms of the system's clock. */
const WINDOW = 700;
/** Seconds on screen before a scene nobody touches comes to rest. */
const REST = 60;

/** All six web servers are there from the start; the balancer sends only to those that are up. */
function build(rate: number, webs: number): System {
  const ws = Array.from({ length: WEBS }, (_, i) => i);
  const parts: PartSpec[] = [
    { id: 'users', kind: 'client', x: 0, y: 0, rps: rate, timeoutMs: 3000 },
    { id: 'lb', kind: 'lb', x: 0, y: 0, servers: 8, health: true, policy: { type: 'spread', mode: 'least' } },
    ...ws.map((i): PartSpec => ({ id: `w${i}`, kind: 'server', x: 0, y: 0, serviceMs: 20, servers: 2, queue: 60, down: i >= webs })),
    { id: 'db', kind: 'db', x: 0, y: 0, serviceMs: 8, servers: 4, queue: DB_QUEUE },
  ];
  return new System({
    parts,
    links: [trip('users', 'lb'), ...ws.map((i) => trip('lb', `w${i}`)), ...ws.map((i) => trip(`w${i}`, 'db'))],
    seed: 3,
  });
}

const pct = (v: number) => `${Math.round(Math.min(1, v) * 100)}%`;

const flowFigure = figure(['database'], (ctx, t) => {
  let rate = 150;
  let webs = 2;
  let sys = build(rate, webs);
  let busy = new Busy(400);
  // Start with the streets already in use.
  busy.sample(sys);
  sys.run(900);
  const art = stage(W, H, (c) => drawFlow(c, art, sys, webs, rate, isFull()), 0.5);
  const f = frame({ drawing: art.node, lines: 6 });
  const g = svg('g');
  art.svg.append(g);
  let idle = 0;
  /** When the database's line was last full, on the system's clock. It empties by one and fills again many times a second, so full holds for a moment. */
  let fullAt = -1e9;
  const isFull = () => sys.now - fullAt < 120;
  let since = 1;

  const tell = () => {
    const u = busy.sample(sys);
    const each = Array.from({ length: webs }, (_, i) => u.get(`w${i}`) ?? 0);
    const web = each.reduce((a, b) => a + b, 0) / webs;
    const db = u.get('db') ?? 0;
    const line = sys.part('db').waiting.length;
    const webLine = Math.max(...each.map((_, i) => sys.part(`w${i}`).waiting.length));
    const s = sys.stats(WINDOW);
    const full = isFull();
    // Room to spare is what the percentages on screen say, with no crowd left from before, and more asked than the database can do (else its line is only a passing burst).
    const spare = web < 0.93 && webLine < 30 && rate > 500;
    const { cream, pale } = LOOK;
    const edge = 'rgba(14, 22, 40, 0.75)';
    redraw(g,
      cream(12, 33, s.count ? String(round(s.goodput, 2)) : '0', { as: 'figure', edge }), pale(12, 49, 'answered a second', { edge, color: TONE.cream }),
      cream(388, 33, Number.isFinite(s.p50) ? duration(s.p50) : ' ', { as: 'figure', anchor: 'end', edge }),
      pale(388, 49, Number.isFinite(s.p99) ? `median; 99th percentile ${duration(s.p99)}` : 'median', { anchor: 'end', edge, color: TONE.cream }),
      cream(216, 107, 'Readers', { edge }), cream(224, 126, 'Balancer', { edge }), cream(Math.min(98, plotX(webs - 1) - 25, plotX(Math.max(0, webs - 2)) - 25), 126, 'Web servers', { edge }),
      ...each.map((v, i) => cream(plotX(i) - 25, 262, pct(v), { edge, color: v > 0.9 ? LIT.busy : TONE.cream })),
      cream(12, 306, 'Database'), pale(12, 322, 'can handle'), pale(12, 336, '500 a second'),
      cream(12, 372, pct(db), { as: 'figure', color: db > 0.9 ? LIT.busy : TONE.cream }), pale(12, 388, 'busy'),
      cream(388, 306, full ? 'Line fills up' : 'In line', { anchor: 'end', color: full ? LIT.error : TONE.cream }),
      pale(388, 322, `${line} of ${DB_QUEUE}${full ? ' now' : ''}`, { anchor: 'end', color: line ? LIT.busy : TONE.pale }),
      ...(full ? [pale(388, 372, 'new requests', { anchor: 'end', color: LIT.error }), pale(388, 388, 'turned away', { anchor: 'end', color: LIT.error })] : []),
      ...(idle > REST ? [pale(200, 401, 'at rest: tap to run it again', { anchor: 'middle' })] : []));

    const inside = Number.isFinite(s.mean) ? ` Inside at once: ${round(s.goodput, 2)} a second × ${duration(s.mean)} ≈ ${Math.round(inFlight(s.goodput, s.mean / 1000))}.` : '';
    const failed = s.errors > 0.005 ? ` ${pct(s.errors)} of requests fail.` : '';
    f.readout.textContent = (full && spare
      ? `The database is the bottleneck: its line keeps reaching ${DB_QUEUE} of ${DB_QUEUE}, so it turns requests away. The web servers (${pct(web)} busy) can do ${webs * 100} a second, so adding more would not help.`
      : full
        ? `The database's line keeps reaching ${DB_QUEUE} of ${DB_QUEUE}, so it turns requests away. The web servers are ${pct(web)} busy too${rate > webs * 93 ? ': ask for fewer requests and see which line stays full' : ''}.`
        : (web > 0.88 || webLine > 15) && db < 0.88 && line < 13
          ? `The web servers are the bottleneck: ${pct(web)} busy, with ${webLine} of 60 waiting at the longest line. The database is ${pct(db)} busy.${webs < WEBS ? ' Another web server would help.' : ''}`
          : db > 0.88 || line > 12
            ? `The database is the bottleneck: ${pct(db)} busy, with ${line} of the ${DB_QUEUE} places in its line taken. The web servers are ${pct(web)} busy.`
            : `Every part keeps up: web servers ${pct(web)} busy, database ${pct(db)} busy, ${line} of ${DB_QUEUE} waiting at the database.`)
      + failed + inside;
    if (full && spare && t.goal === 'database') t.done();
  };

  animate(art.node, ctx, (dt) => {
    if (idle > REST) return;
    idle += dt;
    since += dt;
    // The town slows over the last second and a half, then rests.
    sys.run(dt * SPEED * Math.min(1, Math.max(0, REST - idle) / 1.5));
    if (sys.part('db').waiting.length >= DB_QUEUE) fullAt = sys.now;
    art.paint();
    if (since > 0.25 || idle > REST) { since = 0; tell(); }
  });
  const wake = () => { idle = 0; since = 1; };
  art.node.addEventListener('pointerdown', wake);

  const rs = slider('Requests a second', 50, 700, 10, rate, (v) => `${v}`, (v) => { rate = v; sys.setRate('users', v); wake(); art.paint(); }, 'request');
  const ws = slider('Web servers', 1, WEBS, 1, webs, (v) => `${v} (${v * 100} a second between them)`, (v) => {
    // One more opens beside the rest, lines and all; one fewer starts the town afresh, so no request is lost with it.
    if (v > webs) for (let i = webs; i < v; i++) sys.setUp(`w${i}`, true);
    else if (v < webs) { sys = build(rate, v); fullAt = -1e9; busy = new Busy(400); sys.run(100); }
    webs = v;
    wake();
    tell();
    art.paint();
  }, 'busy');
  f.controls.append(rs.node, ws.node);
  tell();
  return f.node;
});

export const FIGS = { 'slashdot-flow': flowFigure };
