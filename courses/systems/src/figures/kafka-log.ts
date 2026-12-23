// Lesson 16, Six logs and three readers: a topic at night, each partition a
// belt of messages that moves along as new ones are appended at its right end.
// What the reader should work out: a group reads each partition from where it
// last committed, so a stopped consumer's partitions wait, move to the others
// and are read again from there, and the group catches up only if those left
// are quick enough. Unread messages are amber, so the lag can be seen. A
// marquee and a playground. Goal 'rebalance'.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { along, length, type Pt } from 'sysdiagram/route';
import { glow, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { PACE, TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { animate, button, figure, frame, slider, type FigureContext, type Task } from './kit';
import { groupText, LogSim } from './kafka-model';
import { LIT, LOOK, tower } from './look';

const [W, H] = [400, 352];
/** Places drawn on a belt, their step, and where the belts start and end. */
const [CELLS, STEP, X0] = [20, 10.4, 34];
const X1 = X0 + CELLS * STEP;
const [ROWS, PITCH, BELT] = [84, 40, 17];
const DOOR = 330;
const rowY = (p: number) => ROWS + p * PITCH;
const mid = (p: number) => rowY(p) + BELT / 2;
const readerY = (i: number) => mid(1) - 14 + i * 78;
/** The street the producers' messages come down, and one lane for each consumer. */
const STREET = 262;
const LANE = [285, 296, 307];

/** From the producers, over the belts and down to the end of one. */
const inRoad = (p: number): Pt[] => [[66, 34], [STREET, 34], [STREET, mid(p)], [X1 + 6, mid(p)]];
/** From the end of a belt to the consumer that reads it. */
const outRoad = (p: number, i: number): Pt[] => [[X1 + 4, mid(p) + 5], [LANE[i], mid(p) + 5], [LANE[i], readerY(i)], [DOOR - 4, readerY(i)]];

function ground(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, X0 + 110, mid(2) + 20, 220, '#5277ad', 0.26);
  // The street, and a bed for each belt.
  c.lineJoin = 'miter';
  for (const [color, w] of [['rgba(168, 192, 226, 0.16)', 15], ['#131d33', 13]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(60, 34);
    c.lineTo(STREET, 34);
    c.lineTo(STREET, mid(5) + 7);
    c.stroke();
  }
  for (let p = 0; p < 6; p++) {
    c.fillStyle = 'rgba(168, 192, 226, 0.18)';
    c.fillRect(X0 - 3, rowY(p) - 3, X1 - X0 + 6, BELT + 6);
    c.fillStyle = '#131d33';
    c.fillRect(X0 - 2, rowY(p) - 2, X1 - X0 + 4, BELT + 4);
  }
  tower(c, { x: 14, y: 26, w: 20, h: 20, deep: 7 });
  tower(c, { x: 38, y: 22, w: 24, h: 24, deep: 7 });
}

export function logFigure(ctx: FigureContext, t: Task) {
  const sim = new LogSim();
  const billing = sim.groups[0];
  let replay: ReturnType<LogSim['addGroup']> | null = null;
  let wasBehind = false;
  /** Where each belt stands: the newest offset, sliding rather than jumping as messages arrive. */
  const shown = sim.end.slice();
  const lit = billing.consumers.map(() => 0);
  const at = (p: number, offset: number) => Math.max(X0, Math.min(X1, X1 - (shown[p] - offset) * STEP));

  const art = stage(W, H, (c) => {
    art.still(c, 'ground', ground);
    for (let p = 0; p < sim.P; p++) {
      const y = rowY(p);
      const read = billing.pos[p];
      c.save();
      c.beginPath();
      c.rect(X0, y - 1, X1 - X0, BELT + 2);
      c.clip();
      for (let o = Math.max(0, Math.floor(shown[p]) - CELLS); o < sim.end[p]; o++) {
        const x = X1 - (shown[p] - o) * STEP;
        const waits = o >= Math.floor(read);
        c.fillStyle = waits ? LIT.busy : '#5a5388';
        c.fillRect(x + 0.8, y, STEP - 1.8, BELT);
        c.fillStyle = waits ? 'rgba(255, 243, 207, 0.5)' : 'rgba(223, 232, 246, 0.16)';
        c.fillRect(x + 0.8, y, STEP - 1.8, 3);
      }
      c.restore();
    }
    billing.consumers.forEach((k, i) => tower(c, { x: DOOR, y: readerY(i) - 15, w: 44, h: 30, deep: 9, windows: [lit[i]], color: k.up ? '#5d7294' : '#39455c' }));
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const still = svg('g');
  const roads = svg('g', { fill: 'none' });
  const marks = svg('g');
  const cars = traffic({ edge: '#0f1830', glow: true });
  const names = svg('g');
  art.svg.append(still, roads, marks, cars.node, names);
  const { cream, pale } = LOOK;
  const produced = pale(72, 19, '');
  still.append(
    cream(14, 64, 'Producers', { edge: 'none' }), pale(82, 64, '(web servers)'), produced,
    ...Array.from({ length: sim.P }, (_, p) => cream(X0 - 8, mid(p) + 4.5, `P${p}`, { anchor: 'end' })),
    cream(388, 62, 'Billing group', { anchor: 'end' }), pale(388, 76, 'tap one to stop it', { anchor: 'end' }),
    // The key.
    svg('rect', { x: 12, y: 335, width: 8, height: 11, fill: LIT.busy }), pale(24, 345, 'not read yet'),
    svg('path', { d: 'M113,336 l-5,9 h10 z', fill: LIT.request }), pale(122, 345, 'read up to here'),
    line(226, 334, 226, 347, LIT.write, 2.6), pale(232, 345, 'last commit'));
  const ringKey = svg('g', {}, svg('circle', { cx: 318, cy: 341, r: 4, fill: 'none', stroke: LIT.answer, 'stroke-width': 2 }), pale(327, 345, 'new reader'));

  // Each consumer can be tapped.
  billing.consumers.forEach((c, i) => {
    const b = svg('g', { style: 'cursor:pointer', role: 'button', 'aria-label': `Consumer ${i + 1}: tap to stop or restart` }, svg('rect', { x: DOOR - 6, y: readerY(i) - 28, width: 72, height: 74, fill: 'transparent' }));
    b.addEventListener('click', () => { sim.setUp(billing, c.id, !c.up); paint(); });
    art.svg.append(b);
  });

  let laid = '';
  /** The roads out and the consumers' names: drawn again only when a consumer stops, starts or is dealt other partitions. */
  const lay = () => {
    const key = billing.consumers.map((c) => `${c.up}${sim.holds(billing, c.id).join()}`).join('/');
    if (key === laid) return;
    laid = key;
    const paths: SVGElement[] = [];
    const said: SVGElement[] = [];
    billing.consumers.forEach((c, i) => {
      const held = sim.holds(billing, c.id);
      for (const p of held) paths.push(svg('path', { d: `M${outRoad(p, i).map((q) => q.join(',')).join('L')}`, stroke: c.up ? LOOK.color.pale : LIT.error, 'stroke-width': 1.3, opacity: c.up ? 0.55 : 0.9, ...(c.up ? {} : { 'stroke-dasharray': '4 4' }) }));
      const y = readerY(i);
      said.push(cream(DOOR + 24, y + 30, `Consumer ${i + 1}`, { anchor: 'middle' }), pale(DOOR + 24, y + 44, c.up ? (held.length ? held.map((p) => `P${p}`).join(' ') : 'idle') : 'stopped', { anchor: 'middle', color: c.up ? LOOK.color.pale : LIT.error }));
      if (!c.up) said.push(svg('path', { d: `M${DOOR + 3},${y - 14} l38,28 m0,-28 l-38,28`, stroke: LIT.error, 'stroke-width': 3, 'stroke-linecap': 'round' }));
    });
    redraw(roads, ...paths);
    redraw(names, ...said);
  };

  let clock = 0;
  interface Trip { road: Pt[]; long: number; gone: number; color: string }
  let trips: Trip[] = [];
  const due = Array.from({ length: 6 }, (_, p) => p * 0.13);
  const go = (road: Pt[], color: string) => trips.push({ road, long: length(road), gone: 0, color });

  function paint(dt = 0): void {
    clock += dt;
    lay();
    const p0 = `${sim.produce} messages a second, to the partition of its key`;
    if (produced.textContent !== p0) produced.textContent = p0;
    // A mark stands for several messages, or the street would be a solid line.
    trips = trips.filter((x) => (x.gone += dt * PACE) < x.long);
    const parts: SVGElement[] = [];
    for (let p = 0; p < sim.P; p++) {
      shown[p] += (sim.end[p] - shown[p]) * (dt ? 1 - Math.exp(-dt / 0.09) : 1);
      const i = billing.consumers.findIndex((c) => c.id === billing.owner[p]);
      if (dt && (due[p] -= dt) <= 0) {
        due[p] = 60 / sim.produce;
        go(inRoad(p), LIT.write);
        if (i >= 0 && billing.consumers[i].up && billing.pos[p] > 0) go(outRoad(p, i), LIT.request);
      }
      const [y, first] = [rowY(p), shown[p] - CELLS];
      const pos = Math.floor(billing.pos[p]);
      if (billing.committed[p] >= first) parts.push(line(at(p, billing.committed[p]), y - 4, at(p, billing.committed[p]), y + BELT + 4, LIT.write, 2.6));
      parts.push(svg('path', { d: `M${at(p, pos).toFixed(2)},${y + BELT + 2} l-5,9 h10 z`, fill: LIT.request }));
      const behind = sim.end[p] - pos;
      if (behind > 3) parts.push(cream(Math.max(X0 + 8, Math.min(X1 - 70, at(p, pos) + 9)), y + BELT + 13, `${behind} unread`, { color: LIT.busy, edge: LOOK.dusk[1] }));
      if (replay) {
        const r = Math.floor(replay.pos[p]);
        parts.push(svg('circle', { cx: at(p, r).toFixed(2), cy: y - 5, r: 4, fill: LOOK.dusk[0], stroke: LIT.answer, 'stroke-width': 2 }));
        if (r < first) parts.push(pale(X0 + 9, y - 1, `new reader at ${r}`, { color: LIT.answer, edge: LOOK.dusk[0] }));
      }
    }
    redraw(marks, ...parts, ...(replay ? [ringKey] : []));
    billing.consumers.forEach((c, i) => {
      const works = c.up && sim.holds(billing, c.id).some((p) => billing.pos[p] < sim.end[p]);
      lit[i] = works ? Math.min(1, lit[i] + 0.4) : lit[i] * 0.93;
    });
    cars.draw(trips.map((x): Mover => {
      const q = along(x.road, x.gone / x.long);
      return { key: x, x: q.x, y: q.y, angle: q.angle, color: x.color, trail: Math.min(TRAIL, q.run), k: 0.82 };
    }));
    art.paint();
    const lag = sim.lag(billing);
    let text = groupText(sim, billing);
    if (replay) text += ` New reader: ${sim.lag(replay) > 20 ? `replaying history, ${sim.lag(replay)} messages to go` : 'caught up with the producers'}.`;
    if (f.readout.textContent !== text) f.readout.textContent = text;
    if (lag > 20) wasBehind = true;
    if (t.goal === 'rebalance' && billing.rebalances > 0 && wasBehind && lag <= 8) t.done();
  }
  const speed = slider('Each consumer handles', 5, 40, 1, billing.speed, (v) => `${v} a second`, (v) => { billing.speed = v; }, 'request');
  const produce = slider('Producers write', 10, 80, 5, sim.produce, (v) => `${v} a second`, (v) => { sim.produce = v; }, 'write');
  const add = button('Add a new reader from offset 0', () => {
    if (replay) return;
    replay = sim.addGroup('search index', 1, 200, 'start');
    add.disabled = true;
  });
  f.controls.append(speed.node, produce.node, add);
  animate(art.svg, ctx, (dt) => {
    // Several small steps a frame, so a rebalance is not skipped over.
    for (let i = 0; i < 4; i++) sim.step((dt * 1000) / 4);
    paint(dt);
  });
  paint();
  return { node: f.node, sim, paint };
}

/** For tests: build the log figure and get at its model. */
export const logFigureForTest = (ctx: FigureContext, t: Task) => logFigure(ctx, t);

export const FIGS = { 'kafka-log': figure(['rebalance'], (ctx, t) => logFigure(ctx, t).node) };
