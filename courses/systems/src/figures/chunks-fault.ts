// Lesson 7, A rack goes dark: three racks of machines at night, every small
// light a copy of a chunk. What the reader should work out: machines in a
// rack fail together, so a chunk whose copies share a rack can be lost at one
// stroke, and the chunks down to one copy have to be repaired first.
// A marquee and a playground: tap a machine or a rack to fail it.
// Goal 'safe': a rack failed with rack-aware placement, and every repair done.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { Cluster } from './chunks-model';
import { animate, button, figure, frame, toggles } from './kit';
import { LIT, LOOK, TONE } from './look';

const [W, H] = [400, 372];
const [TOP, PITCH, FACE] = [48, 64, [118, 56]] as const;
const rackX = (r: number) => 13 + r * 128;
/** A copy's light on its machine's face: 13 across. */
const CELL = 8.4;
const lampAt = (k: number): [number, number] => [6 + (k % 13) * CELL, 7 + Math.floor(k / 13) * CELL];
/** Seconds a new copy shines green. */
const NEW = 0.7;

function hall(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, 200, 190, 260, '#5277ad', 0.3, 0.8);
  // Three cabinets, each standing by itself: what a rack shares, it loses together.
  for (let r = 0; r < 3; r++) {
    const x = rackX(r) - 4;
    const [w, h] = [FACE[0] + 8, 4 * PITCH + 1];
    c.fillStyle = 'rgba(8, 12, 24, 0.45)';
    c.beginPath();
    c.ellipse(x + w / 2 + 4, TOP + h + 1, w / 2 + 7, 7, 0, 0, 7);
    c.fill();
    c.fillStyle = '#0f1729';
    c.fillRect(x, TOP - 5, w, h + 4);
    c.fillStyle = '#4d6183';
    c.beginPath(); c.moveTo(x, TOP - 5); c.lineTo(x + 6, TOP - 11); c.lineTo(x + w - 6, TOP - 11); c.lineTo(x + w, TOP - 5); c.fill();
    c.strokeStyle = 'rgba(230, 238, 251, 0.3)';
    c.lineWidth = 0.9;
    c.strokeRect(x, TOP - 5, w, h + 4);
  }
}

/** One copy's light, by how many copies of its chunk there are now. */
function lamp(c: Ctx, x: number, y: number, left: number, full: number, fresh: number): void {
  const s = 6.2;
  if (left < full && left > 0 && !fresh) glow(c, x + s / 2, y + s / 2, left === 1 ? 11 : 7, left === 1 ? LIT.error : LIT.busy, left === 1 ? 0.7 : 0.35);
  c.fillStyle = fresh > 0 ? mix('#6f64ad', LIT.answer, fresh) : left >= full ? '#6f64ad' : left === 2 ? LIT.busy : LIT.error;
  c.fillRect(x, y, s, s);
  if (left === 1) {
    // The last copy is ringed as well as red.
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.2;
    c.strokeRect(x - 0.4, y - 0.4, s + 0.8, s + 0.8);
  }
}

const faultFigure = figure(['safe'], (ctx, t) => {
  let rackAware = false;
  let priority = true;
  let c = new Cluster({ rackAware, priority });
  let rackFailed = false;
  let clock = 0;
  let oneSince: number | null = null;
  let exposed = 0;
  /** When each copy was made, for the ones made since the start. */
  let made = new Map<string, number>();
  let lastMade = -1e9;

  const paint = (k: Ctx) => {
    art.still(k, 'hall', hall);
    const held: number[][] = c.up.map(() => []);
    c.where.forEach((ms, ch) => ms.forEach((m) => held[m].push(ch)));
    for (let m = 0; m < c.machines; m++) {
      const [x, y] = [rackX(c.rackOf(m)), TOP + (m % c.o.perRack) * PITCH];
      const up = c.up[m];
      k.fillStyle = up ? ramp(k, 0, y, 0, y + FACE[1], [[0, '#33486b'], [1, '#253653']]) : '#131b2c';
      k.fillRect(x, y, ...FACE);
      k.strokeStyle = up ? 'rgba(230, 238, 251, 0.34)' : fade(LIT.error, 0.75);
      k.lineWidth = 1;
      k.strokeRect(x, y, ...FACE);
      if (!up) {
        k.strokeStyle = LIT.error;
        k.lineWidth = 3;
        k.lineCap = 'round';
        k.beginPath(); k.moveTo(x + 44, y + 13); k.lineTo(x + 74, y + 43); k.moveTo(x + 74, y + 13); k.lineTo(x + 44, y + 43); k.stroke();
        continue;
      }
      held[m].forEach((ch, i) => {
        const [lx, ly] = lampAt(i);
        const age = clock - (made.get(`${m}:${ch}`) ?? -1e9);
        lamp(k, x + lx, y + ly, c.where[ch].length, c.o.copies, age < NEW ? 1 - age / NEW : 0);
      });
    }
  };
  const art = stage(W, H, paint, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  const fail = (what: () => void) => { what(); tell(); art.paint(); };
  // What a finger can reach: a rack's name, and each machine.
  for (let r = 0; r < c.o.racks; r++) {
    const x = rackX(r) + FACE[0] / 2;
    const name = LOOK.cream(x, 18, `Rack ${r + 1}`, { anchor: 'middle', as: 'title' });
    const failRack = () => fail(() => { c.failRack(r); rackFailed = true; });
    const pad = svg('rect', { x: rackX(r) - 4, y: 0, width: FACE[0] + 8, height: 38, fill: 'transparent', style: 'cursor:pointer', role: 'button', 'aria-label': `Rack ${r + 1}: tap to fail it` });
    name.setAttribute('pointer-events', 'none');
    name.addEventListener('click', failRack);
    pad.addEventListener('click', failRack);
    art.svg.append(name, LOOK.pale(x, 32, 'tap to fail it all', { anchor: 'middle' }), pad);
    for (let i = 0; i < c.o.perRack; i++) {
      const m = r * c.o.perRack + i;
      const hit = svg('rect', { x: rackX(r), y: TOP + i * PITCH, width: FACE[0], height: FACE[1], fill: 'transparent', style: 'cursor:pointer', role: 'button', 'aria-label': `Rack ${r + 1}, machine ${i + 1}: tap to fail or restore` });
      hit.addEventListener('click', () => fail(() => c.setUp([m], !c.up[m])));
      art.svg.append(hit);
    }
  }

  function tell(): void {
    const k = c.counts();
    const key = (x: number, n: number, words: string, color: string, on: boolean) => [
      svg('rect', { x, y: 330, width: 9, height: 9, fill: color, ...(words === 'one copy' ? { stroke: '#ffffff', 'stroke-width': 1.2 } : {}) }),
      LOOK.cream(x + 15, 340, String(n), { as: 'title', color: on ? LOOK.lit(color) : TONE.cream }), LOOK.pale(x, 358, words),
    ];
    redraw(g, ...key(14, k.full, 'three copies', '#8d82cc', false), ...key(116, k.two, 'two copies', LIT.busy, k.two > 0), ...key(212, k.one, 'one copy', LIT.error, k.one > 0),
      svg('path', { d: 'M305,330l9,9m0,-9l-9,9', stroke: LIT.error, 'stroke-width': 2.4 }), LOOK.cream(320, 340, String(k.lost), { as: 'title', color: k.lost ? LIT.error : TONE.cream }), LOOK.pale(305, 358, 'chunks lost'));
    f.readout.textContent = `${k.full} chunks with three copies, ${k.two} with two, ${k.one} with one, ${k.lost} lost. ${c.queue.length ? `Making copies: ${c.copiesMade} so far.` : c.copiesMade ? `Repairs done: ${c.copiesMade} copies made.` : 'Tap a machine or a rack to fail it.'}${exposed > 0 ? ` Chunks sat on one copy for ${exposed.toFixed(1)} s.` : ''}`;
    if (rackFailed && rackAware && k.lost === 0 && !c.queue.length && t.goal === 'safe') t.done();
  }

  // Repairs run at about 25 copies a second on screen.
  animate(art.node, ctx, (dt) => {
    clock += dt;
    if (!c.queue.length) {
      if (clock - lastMade < NEW + 0.1) art.paint();
      return;
    }
    if (c.counts().one > 0) {
      oneSince ??= clock;
      exposed = clock - oneSince;
    } else oneSince = null;
    let n = Math.max(1, Math.round(dt * 25));
    const before = c.where.map((w) => w.length);
    while (n-- > 0 && c.repairOne());
    c.where.forEach((w, ch) => {
      for (const m of w.slice(before[ch])) { made.set(`${m}:${ch}`, clock); lastMade = clock; }
    });
    tell();
    art.paint();
  });
  const reset = () => {
    c = new Cluster({ rackAware, priority });
    rackFailed = false;
    exposed = 0;
    oneSince = null;
    made = new Map();
    tell();
    art.paint();
  };
  const tg = toggles(['Rack-aware placement', 'Most endangered first'], [rackAware, priority], ([a, p]) => {
    rackAware = a;
    priority = p;
    reset();
  });
  tg.node.append(button('Start again', reset));
  f.controls.append(tg.node);
  tell();
  return f.node;
});

export const FIGS = { 'chunks-fault': faultFigure };
