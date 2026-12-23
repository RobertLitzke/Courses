// Thermals off a sunny valley, a marquee playground. What the reader should
// work out is why a sky of heaps has one flat floor: bubbles break away over
// the ground that warms fastest, and every one turns to cloud at the same
// height, set by how damp the air is.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { paintHeap } from './front-pass-art';
import { figure, slider } from './kit';
import { INK, NIGHT } from './look';

const [W, H, GROUND] = [400, 330, 272];
/** The valley's grounds. Dark, bare ones warm fast; the lake and the woods stay cool. */
const FIELDS = [
  { x: -10, w: 72, name: 'woods' }, { x: 62, w: 66, name: 'plowed', hot: true }, { x: 128, w: 60, name: 'lake' },
  { x: 188, w: 56, name: 'town', hot: true }, { x: 244, w: 74, name: 'woods' }, { x: 318, w: 92, name: 'rock', hot: true },
] as const;
const HOT = FIELDS.filter((d) => 'hot' in d).map((d) => d.x + d.w / 2);

interface Bubble { x: number; y: number; r: number; v: number; s: number }

export const thermalsFigure = figure(['clouds'], (ctx, t) => {
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  let sun = 0.2;
  let base = 170; // the cloud base, down from the top: humid air condenses sooner, so its base is lower
  let time = 0;
  let spawn = 0;
  const rng = makeRng(23);
  let bubbles: Bubble[] = [];
  const clouds = HOT.map((x, i) => ({ x, size: 0, seed: 4 + i * 3 }));
  const depthOf = (size: number) => size * (0.75 + sun * 0.5);

  function step(dt: number): void {
    time += dt;
    // The Sun has to clear the hills before the ground warms at all.
    spawn += dt * (sun < 0.15 ? 0 : sun) * 6;
    while (spawn > 1) {
      spawn--;
      bubbles.push({ x: HOT[Math.floor(rng() * HOT.length)] + (rng() - 0.5) * 34, y: GROUND - 4, r: 6, v: 90 + sun * 110, s: rng() * 6.3 });
    }
    for (const b of bubbles) { b.y -= b.v * dt; b.r += dt * 5; }
    for (const b of bubbles) if (b.y <= base) {
      const c = clouds.reduce((a, q) => (Math.abs(q.x - b.x) < Math.abs(a.x - b.x) ? q : a));
      c.size = Math.min(1, c.size + 0.06 * (0.4 + sun));
    }
    bubbles = bubbles.filter((b) => b.y > base);
    for (const c of clouds) c.size = Math.max(0, c.size - dt * 0.03); // the edges mix with dry air and evaporate
  }

  function draw(c: Ctx): void {
    const low = Math.max(0, 1 - sun * 1.6);
    c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, mix('#3c70bd', '#5b5fa6', low)], [0.6, mix('#93bce9', '#b8a2cf', low)], [1, mix('#dbe6f3', '#f6b391', low)]]);
    c.fillRect(0, 0, W, GROUND);
    const [sx, sy] = [348 - sun * 40, 214 - sun * 178];
    glow(c, sx, sy, 110, '#ffd890', 0.55);
    c.fillStyle = mix('#fff4d2', '#ffc58a', low);
    c.beginPath(); c.arc(sx, sy, 13, 0, 7); c.fill();
    art.still(c, 'hills', (p) => {
      for (const [seed, y, tall, color] of [[3, 232, 26, '#a193c8'], [9, 250, 20, '#7d6cab']] as const) {
        const r = wander(seed, 60);
        land(p, -4, W + 4, (x) => y + r(x) * tall, GROUND, color);
      }
    });
    // The warmth coming off the dark ground.
    for (const x of HOT) glow(c, x, GROUND, 66, '#ff9a5c', 0.12 + 0.5 * Math.max(0, sun - 0.12), 0.5);
    art.still(c, 'ground', paintGround, { box: [0, GROUND - 34, W, H - GROUND + 34] });
    c.fillStyle = fade('#2a2052', 0.35 * low);
    c.fillRect(0, GROUND, W, H - GROUND);

    // Bubbles of warm air: clear, with a warm rim and a wake.
    for (const b of bubbles) {
      const x = b.x + Math.sin(time * 2 + b.s) * 3;
      const long = Math.min(64, GROUND - b.y);
      c.fillStyle = ramp(c, 0, b.y, 0, b.y + long, [[0, fade('#ffb98a', 0.5)], [1, fade('#ffb98a', 0)]]);
      c.beginPath(); c.moveTo(x - b.r * 0.86, b.y); c.lineTo(x + b.r * 0.86, b.y); c.lineTo(x + b.r * 0.2, b.y + long); c.lineTo(x - b.r * 0.2, b.y + long); c.fill();
      c.fillStyle = ramp(c, 0, b.y - b.r, 0, b.y + b.r, [[0, '#ffe3cc'], [1, '#ff9f68']]);
      c.beginPath(); c.arc(x, b.y, b.r, 0, 7); c.fill();
      c.strokeStyle = fade('#5a2a48', 0.8); c.lineWidth = 1.2; c.stroke();
    }
    for (const k of clouds) {
      if (k.size < 0.04) continue;
      const s = 0.3 + 0.7 * depthOf(k.size);
      c.save();
      c.globalAlpha = Math.min(1, k.size * 5);
      // One cloud, grown from its flat base, so it swells instead of being dealt afresh.
      c.translate(k.x, base); c.scale(s, s);
      paintHeap(c, 0, 0, 74, 48, k.seed);
      c.restore();
    }
  }

  function paintGround(p: Ctx): void {
    for (const d of FIELDS) {
      const [a, b] = d.name === 'woods' ? ['#5f7f78', '#2f3f55'] : d.name === 'lake' ? ['#9cc4ea', '#4c6eb0'] : d.name === 'rock' ? ['#94777f', '#463450'] : d.name === 'town' ? ['#84706f', '#3f3150'] : ['#7d5348', '#432c48'];
      p.fillStyle = ramp(p, 0, GROUND, 0, H, [[0, a], [1, b]]);
      p.fillRect(d.x, GROUND, d.w + 0.6, H - GROUND);
      if (d.name === 'woods') for (let x = d.x + 4; x < d.x + d.w - 2; x += 7) { const tall = 11 + ((x * 7) % 6); p.fillStyle = '#3a5560'; p.beginPath(); p.moveTo(x - 4.5, GROUND + 1); p.lineTo(x, GROUND - tall); p.lineTo(x + 4.5, GROUND + 1); p.fill(); }
      if (d.name === 'plowed') { p.strokeStyle = fade('#2a1a34', 0.5); p.lineWidth = 1.4; for (let i = 0; i < 9; i++) { p.beginPath(); p.moveTo(d.x + 4 + i * 7.4, GROUND + 1); p.lineTo(d.x - 6 + i * 10, H); p.stroke(); } }
      if (d.name === 'lake') { p.strokeStyle = fade('#ffffff', 0.55); p.lineWidth = 1.3; for (const [x, y, w] of [[10, 6, 18], [32, 12, 14], [8, 17, 12]]) { p.beginPath(); p.moveTo(d.x + x, GROUND + y); p.lineTo(d.x + x + w, GROUND + y); p.stroke(); } }
      if (d.name === 'town') for (const [x, w, tall] of [[6, 11, 13], [19, 9, 20], [30, 12, 11], [44, 8, 16]]) { p.fillStyle = '#4b3b63'; p.fillRect(d.x + x, GROUND - tall, w, tall + 1); p.fillStyle = '#ffd9a0'; p.fillRect(d.x + x + 2.5, GROUND - tall + 4, 2.4, 3); }
      if (d.name === 'rock') { p.fillStyle = '#6f5a78'; p.beginPath(); p.moveTo(d.x + 2, GROUND + 1); p.lineTo(d.x + 18, GROUND - 14); p.lineTo(d.x + 30, GROUND - 8); p.lineTo(d.x + 50, GROUND - 26); p.lineTo(d.x + 96, GROUND - 32); p.lineTo(d.x + 96, GROUND + 1); p.fill(); p.fillStyle = '#a98f96'; p.beginPath(); p.moveTo(d.x + 50, GROUND - 26); p.lineTo(d.x + 96, GROUND - 32); p.lineTo(d.x + 96, GROUND - 20); p.lineTo(d.x + 60, GROUND - 12); p.fill(); }
    }
  }

  const live = svg('g');
  art.svg.append(live, ...FIELDS.map((d) => words(Math.max(34, Math.min(362, d.x + d.w / 2)), H - 24, d.name, { anchor: 'middle', color: 'hot' in d ? NIGHT.parcel : INK.cream })),
    words(12, H - 7, 'orange: ground that warms fast', { as: 'note', color: NIGHT.parcel }));
  const formed = () => clouds.filter((c) => c.size > 0.35).length;
  const say = () => {
    const n = formed();
    f.readout.textContent = sun < 0.15
      ? 'Early morning: the ground is barely warm and the air is still.'
      : n === 1 ? 'A cloud has formed over a patch of ground that heats quickly. Its base sits where the bubbles reach their dew point.'
        : n ? `${n} clouds have formed, each over a patch of ground that heats quickly, and every one with its base on the same level.`
          : 'Bubbles of warm air are rising off the ground that heats quickly.';
    if (t.goal === 'clouds' && n >= 2) t.done();
  };
  let said = -1;
  const motion = stir(art.node, ctx, (dt) => {
    step(dt);
    art.flow();
    if (formed() !== said) { said = formed(); say(); }
  }, 10);
  let built = false;
  const change = () => {
    redraw(live, line(0, base, W, base, INK.cream, 1.4, { 'stroke-dasharray': '6 5', opacity: 0.9 }), words(12, base + 17, 'cloud base'));
    // Nothing will move (reduced motion, or not on screen yet): show where it settles.
    if (!motion.wake() && built) for (let i = 0; i < 160; i++) step(0.05);
    said = -1;
    say();
    art.paint();
  };
  f.controls.append(
    slider('Sun', 0, 1, 0.01, sun, (v) => (v < 0.15 ? 'dawn' : v < 0.5 ? 'morning' : v < 0.85 ? 'late morning' : 'midday'), (v) => { sun = v; change(); }, 'sun').node,
    slider('Moisture', 50, 150, 1, 100, (v) => (v < 80 ? 'dry' : v < 120 ? 'moderate' : 'humid'), (v) => { base = 70 + v; change(); }, 'dew').node,
  );
  change();
  built = true;
  return f.node;
});
