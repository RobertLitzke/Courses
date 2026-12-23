// Lesson 13, Muons that live too long: muons raining past Mount Washington, a
// marquee.
//
// What it is for: working out that the muons counted at the sea can't be
// explained unless a fast clock runs slow. The same rain falls twice, once
// with every clock ticking alike and once with moving clocks slowed, against
// the count Frisch and Smith really made.
//
// A playground: the reader sets the muons' speed and which rule their clocks
// keep, and the rain falls. Each track is about twenty muons an hour, and
// each ends where a muon of its age would decay, so the ones that reach the
// sea can be counted. Heights are to scale.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { oneOf } from './atlas';
import { figure, frame, reducedMotion, sig, slider } from './kit';
import { edge, GOLD, INKS, LOOK, night } from './look';
import { DROP, MUON_LIFE, SEA, slowing, SUMMIT, survivors } from './muons';

const [W, H] = [400, 330];
const [TOP, SHORE] = [72, 262];
/** Tracks drawn, and the hour's muons each stands for. */
const TRACKS = 28;
/** Every track's own age at death, in average lives: spread as real decays are, and shuffled across the sky. */
const AGES = Array.from({ length: TRACKS }, (_, i) => -Math.log(1 - (((i * 11) % TRACKS) + 0.5) / TRACKS));
const LATE = (() => { const rnd = makeRng(1963); return AGES.map(() => rnd() * 0.55); })();
const X = (i: number) => 172 + i * 7.9;

function mountain(c: Ctx): void {
  const rough = wander(12, 16);
  const line = (x: number) => (x < 96 ? TOP + 2 + (96 - x) * 1.02 : TOP + 2 + (x - 96) * 1.6) + (Math.abs(x - 96) > 5 ? rough(x) * 6 : 0);
  const ridge = Array.from({ length: 58 }, (_, i) => [i * 4 - 8, Math.min(SHORE, line(i * 4 - 8))] as [number, number]);
  shape(c, [[-8, SHORE], ...ridge, [220, SHORE]], ramp(c, 0, TOP, 0, SHORE, [[0, '#8f9ccb'], [0.3, '#5e6ca4'], [1, '#2c3a70']]));
  // Engraved shade: lines down the slope away from the light, on the right.
  c.save();
  c.beginPath(); c.moveTo(96, TOP); for (const [x, y] of ridge) if (x >= 96) c.lineTo(x, y); c.lineTo(108, SHORE); c.closePath();
  c.fillStyle = 'rgba(8,13,38,0.42)'; c.fill(); c.clip();
  c.strokeStyle = '#0a1234'; c.lineWidth = 0.9;
  for (let k = 0; k < 34; k++) { c.beginPath(); c.moveTo(92 + k * 1.5, TOP - 2 + k * 6); c.lineTo(100 + k * 6.6, TOP + 30 + k * 8.6); c.stroke(); }
  c.restore();
  c.strokeStyle = fade('#e6f0ff', 0.75); c.lineWidth = 1.2;
  c.beginPath(); ridge.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  // Snow, on the lit side of the top.
  shape(c, [[96, TOP], [82, TOP + 17], [88, TOP + 15], [91, TOP + 22], [96, TOP + 16], [101, TOP + 20], [102, TOP + 11]], fade('#f2f6ff', 0.9));
}

export const muonRainFigure = figure(['count'], (ctx, t) => {
  let v = 0.95;
  let einstein = false;
  /** How far the rain has fallen: each track runs from its own late start to 1. */
  let fall = 1.6;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);

  /** How far down each track gets, 0 to 1; past 1 it reaches the sea. */
  const reach = (i: number) => (AGES[i] * MUON_LIFE * (einstein ? slowing(v) : 1)) / (DROP / (v * 299.792458));

  function draw(c: Ctx): void {
    art.still(c, 'ground', (s) => {
      night(s, W, H, 11);
      mountain(s);
      s.fillStyle = ramp(s, 0, SHORE, 0, H, [[0, '#2f6a9c'], [1, '#16325f']]);
      s.fillRect(0, SHORE, W, H - SHORE);
      s.strokeStyle = 'rgba(200,225,250,0.3)'; s.lineWidth = 0.8;
      for (let k = 0; k < 7; k++) { s.beginPath(); for (let x = 0; x <= W; x += 6) s.lineTo(x, SHORE + 3 + k * 2.2 + Math.sin(x / 9 + k * 2) * 0.8); s.stroke(); }
    });
    c.lineCap = 'round';
    for (let i = 0; i < TRACKS; i++) {
      const [k, x] = [reach(i), X(i)];
      const on = Math.max(0, Math.min(1, fall - LATE[i]));
      const down = Math.min(on, k);
      if (on <= 0) continue;
      const y = TOP + (SHORE - TOP) * Math.min(1, down);
      const lands = k >= 1;
      const line = ramp(c, 0, TOP, 0, y, [[0, fade(lands ? GOLD : INKS.pale, 0.35)], [1, fade(lands ? GOLD : INKS.pale, lands ? 1 : 0.7)]]);
      c.strokeStyle = line; c.lineWidth = lands ? 2 : 1.3;
      c.beginPath(); c.moveTo(x, TOP); c.lineTo(x, y); c.stroke();
      if (on < Math.min(1, k)) { glow(c, x, y, 9, GOLD, 0.9); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
      else if (lands) { glow(c, x, SHORE + 1, 8, GOLD, 0.8); }
      else { c.fillStyle = '#ef8264'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); c.strokeStyle = LOOK.dusk[0]; c.lineWidth = 0.8; c.stroke(); }
    }
  }

  const words = () => {
    const n = Math.round(survivors(v, einstein));
    const [g0, g1] = [14, 386];
    const at = (m: number) => g0 + (m / SUMMIT) * (g1 - g0);
    redraw(g,
      LOOK.cream(14, 24, einstein ? 'Moving clocks slowed' : 'Every clock ticking alike', { as: 'title' }),
      LOOK.pale(14, 42, 'each line: about 20 muons'),
      LOOK.cream(386, 46, `${SUMMIT} an hour pass the summit`, { anchor: 'end' }),
      LOOK.pale(386, 62, `${DROP.toLocaleString('en-US')} m up`, { anchor: 'end' }),
      svg('path', { d: `M100,${TOP}H386`, stroke: INKS.pale, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.7 }),
      svg('circle', { cx: 20, cy: 247, r: 3.4, fill: '#ef8264' }), LOOK.cream(28, 251, 'a muon decayed', { as: 'note', edge: '#1c2857' }),
      LOOK.cream(14, 295, `${n} an hour reach the sea`, { color: GOLD, edge: '#14305a' }),
      LOOK.cream(at(SEA) + 6, 295, `counted: ${SEA}`, { edge: '#14305a' }),
      edge(g0, g1, 306, (g1 - g0) / (SUMMIT / 20)),
      svg('rect', { x: g0, y: 304, width: Math.max(1.5, at(n) - g0), height: 9, fill: GOLD, stroke: INKS.ink, 'stroke-width': 0.8 }),
      svg('path', { d: `M${at(SEA)},286V318`, stroke: '#ffffff', 'stroke-width': 2 }),
    );
  };
  const say = () => {
    const n = survivors(v, einstein);
    const travel = DROP / (v * 299.792458);
    const close = Math.abs(n - SEA) / SEA < 0.08;
    f.readout.textContent = `The fall takes ${sig(travel, 2)} millionths of a second, ${sig(travel / MUON_LIFE, 2)} of a muon’s lifetimes${einstein ? `, but its clock runs ${sig(slowing(v), 2)} times slow, so it ages only ${sig(travel / slowing(v), 2)}` : ''}. About ${Math.round(n)} of the ${SUMMIT} should reach the sea; Frisch and Smith counted about ${SEA}.${close ? ' A match.' : ''}`;
    if (close && einstein && t.goal === 'count') t.done();
  };
  const show = () => { art.paint(); words(); say(); };
  const rain = stir(art.node, ctx, (dt) => {
    if (fall >= 1.6) return;
    fall = Math.min(1.6, fall + dt * 0.75);
    rain.wake();
    art.flow();
  });
  /** Let it rain again; with no motion wanted the tracks are simply there. */
  const pour = () => { if (rain.wake()) fall = 0; };

  const s = slider('Muons’ speed, share of light’s', 0.9, 0.999, 0.0005, v, (x) => `${sig(x * 100, 3)}%`, (x) => { v = x; fall = 1.6; show(); }, 'light');
  s.input.addEventListener('change', pour);
  const clocks = oneOf(['Clocks all alike', 'Moving clocks slow'], 0, (i) => { einstein = i === 1; fall = 1.6; pour(); show(); });
  f.controls.append(s.node, clocks.node);
  if (!reducedMotion()) fall = 0;
  words();
  say();
  return f.node;
});
