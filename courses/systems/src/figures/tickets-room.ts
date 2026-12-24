// Lesson D4, the waiting room: a crowd at the doors of a seat service, as a
// town at night. What the reader should work out: past what the service can do,
// a crowd at its door stops the sale, because it spends its time on people who
// have already given up; the same crowd made to wait outside, and let in at a
// steady rate, leaves the service selling at full speed.
// A marquee and a playground. Goal 'calm': 400 a second or more, through the room.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { count } from 'sysdiagram/numbers';
import { stage } from '../../../../models/diagram-art/src/stage';
import { System } from './diagram';
import { animate, figure, frame, named, pick, slider } from './kit';
import { LIT, LOOK, TONE } from './look';
import { drawRoom, H, STEP_MS, streets, W, type RoomScene } from './tickets-room-art';
import { roomSpec, roomSummary } from './tickets';

/** Milliseconds of the system's clock to a second on screen: a light goes about 280 units in that second. */
const SPEED = 140;
/** Seconds before a scene nobody touches comes to rest. */
const REST = 45;
const ADMIT = 140;
/** A fan's own patience, ms, with no room to wait in. */
const PATIENCE = 3000;

function build(room: boolean, fans: number): System {
  const spec = roomSpec(room, fans, ADMIT);
  // Each way takes as long as its street is, so every light travels at one speed.
  return new System({ ...spec, links: spec.links.map((l) => ({ ...l, ms: streets.length(l.from, l.to) * STEP_MS })) });
}

export const FIGS = {
  'tickets-room': figure(['calm'], (ctx, t) => {
    let room = false;
    let fans = 200;
    let sys = build(room, fans);
    let idle = 0;
    let since = 1;
    let busy = 0;
    /** Seconds of time lapse left after a change: the crowd gathers in a moment, with the streets left dark. */
    let rush = 0;
    /** How many times faster time runs then. */
    let haste = 1;
    /** The system's milliseconds still to hurry through: long enough for the first fans to try three times and give up. */
    let owed = 0;
    const hurry = () => { rush = 4; haste = room ? 16 : 75; owed = room ? 2700 : 12_000; };
    const rng = makeRng(8);
    const scene: RoomScene = { room, lapse: false, slip: 0, stale: () => false, windows: Array.from({ length: 8 }, () => 0), jitter: Array.from({ length: 64 }, () => rng()) };
    const art = stage(W, H, (c) => drawRoom(c, art, sys, scene), 0.5);
    const f = frame({ drawing: art.node, lines: 4 });
    const g = svg('g');
    art.svg.append(g);
    // Whoever has waited past their patience has gone, but the request they sent still stands in line.
    scene.stale = (born) => !room && sys.now - born > PATIENCE;

    const tell = () => {
      const s = roomSummary(sys);
      const line = room ? s.waiting : s.backlog;
      const gone = room ? 0 : sys.part('seats').waiting.filter((c) => scene.stale(c.born)).length;
      const failed = Math.round(s.failed * 100);
      const edge = 'rgba(14, 22, 40, 0.8)';
      const { cream, pale } = LOOK;
      redraw(g,
        cream(12, 33, count(Math.round(s.sold)), { as: 'figure', edge }), pale(12, 49, 'checkouts finished a second', { edge, color: TONE.cream }),
        cream(388, 33, `${failed}%`, { as: 'figure', anchor: 'end', edge, color: failed > 10 ? LIT.error : TONE.cream }), pale(388, 49, 'failed for good', { anchor: 'end', edge, color: TONE.cream }),
        cream(12, 104, room ? 'Waiting room' : 'No waiting room', { edge }),
        ...(line > 0 ? [cream(368, 104, `${count(line)} ${room ? 'waiting' : 'at the door'}`, { anchor: 'end', edge, color: LIT.busy })] : []),
        ...(gone > 8 ? [cream(12, 270, `${count(gone)} timed out`, { edge, color: LIT.error }), pale(12, 284, 'but still in line', { edge, color: LIT.error })] : []),
        cream(116, 304, 'Seat service', { anchor: 'end', edge }), pale(116, 319, `${Math.round(busy * 100)}% busy`, { anchor: 'end', edge, color: busy > 0.95 ? LIT.busy : TONE.pale }),
        cream(116, 372, 'Seats table', { anchor: 'end', edge }),
        ...(room ? [pale(66, 262, `${ADMIT} let in a second`, { edge })] : []),
        ...(idle > REST ? [pale(388, 392, 'at rest: tap to run it again', { anchor: 'end', edge })] : []));
      f.readout.textContent = [
        room
          ? `Each fan in the room is told their place in line, and ${count(s.backlog)} wait inside the seat service.`
          : `Fans send ${count(s.offered)} requests a second, retries included${gone > 8 ? ', and the service works through ones that have already timed out' : ''}.`,
        ...(Number.isFinite(s.medianMs) ? [`Median ${(s.medianMs / 1000).toFixed(1)} s to the seat page.`] : []),
      ].join(' ');
    };

    let served = 0;
    const count0 = () => sys.part(room ? 'room' : 'seats').served;
    animate(art.node, ctx, (dt) => {
      if (idle > REST) return;
      idle += dt;
      since += dt;
      const before = performance.now();
      const pass = dt * SPEED * (rush > 0 ? haste : Math.min(1, Math.max(0, REST - idle) / 1.5));
      sys.run(pass);
      owed -= pass;
      // A long line is slow to work out: hurry less rather than drop frames.
      if (rush > 0 && performance.now() - before > 12) haste = Math.max(12, haste * 0.75);
      rush = owed <= 0 || sys.part('seats').waiting.length > 15_000 ? 0 : rush - dt;
      scene.lapse = rush > 0;
      // The line moves up as people go in, and slides rather than jumps.
      const now = count0();
      scene.slip = (scene.slip + Math.max(0, now - served)) * Math.exp(-dt / 0.09);
      served = now;
      const seat = sys.part('seats');
      busy += (seat.busy / seat.servers - busy) * Math.min(1, dt * 4);
      scene.windows = scene.windows.map((v, i) => v + ((i < seat.busy ? 1 : 0) - v) * 0.3);
      art.paint();
      if (since > 0.25 || idle > REST) { since = 0; tell(); }
    });
    const wake = () => { idle = 0; since = 1; };
    art.node.addEventListener('pointerdown', wake);
    const start = () => {
      sys = build(room, fans);
      scene.room = room;
      scene.slip = 0;
      sys.run(1200);
      if (fans > 160) hurry(); else rush = 0;
      served = count0();
      busy = Math.min(1, fans / 160);
      wake();
      tell();
      art.paint();
    };
    const goal = () => {
      if (room && fans >= 400) t.done();
    };
    const mode = named(pick(['Straight to the seats', 'Through a waiting room'], 0, (i) => { room = i === 1; start(); goal(); }), 'Front door:');
    const rate = slider('Fans arriving', 50, 1000, 10, fans, (v) => `${v} a second`, (v) => { fans = v; sys.setRate('fans', v); hurry(); wake(); goal(); }, 'request');
    f.controls.append(mode.node, rate.node);
    start();
    return f.node;
  }),
};
