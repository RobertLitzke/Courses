// A ring out of crystals: what the reader should work out is that the 22°
// halo is nothing but many ice crystals, each turned at random, of which only
// those far enough from the Sun can bend its light to your eye. A marquee: a
// winter sky, drawn to one scale of degrees. No guess.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { deviation } from '../../core/optics';
import { fade, glow, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { spreadHand } from './hand-art';
import { figure, slider } from './kit';
import { INK, NIGHT, type Pt } from './look';

const [W, H, PX] = [400, 344, 4.4]; // PX: drawing units to a degree
const SUN: Pt = [196, 142];
const GROUND = 296;

export const haloFigure = figure(['ring'], (_ctx, t) => {
  // Crystals are scattered evenly over the whole sky, each turned at random.
  // A crystal sends sunlight to your eye only if the bend its angle gives
  // matches how far it sits from the Sun, within a degree. The rest are lit
  // too, but their light goes elsewhere.
  const rng = makeRng(22);
  const crystals: { x: number; y: number; lit: boolean; red: boolean; size: number }[] = [];
  const litTo: number[] = [];
  const grow = (n: number) => {
    while (crystals.length < n) {
      const [x, y] = [rng() * W, rng() * GROUND];
      const away = Math.hypot(x - SUN[0], y - SUN[1]) / PX;
      const d = deviation(rng() * 90);
      const lit = d != null && Math.abs(d - away) < 1;
      crystals.push({ x, y, lit, red: lit && away < 22.4, size: rng() });
      litTo.push((litTo[litTo.length - 1] ?? 0) + (lit ? 1 : 0));
    }
  };
  let count = 0;
  let hand = false;
  const art = stage(W, H, draw, 0.45);
  const f = frame({ drawing: art.node, lines: 4 });

  function sky(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#26235c'], [0.4, '#453a80'], [0.75, '#7d558f'], [1, '#c98187']]);
    c.fillRect(0, 0, W, GROUND);
    ['#4a4590', '#5d4c94', '#8a609a', '#b2748f'].forEach((color, i) => {
      const [y, a, b] = [GROUND * (0.08 + i * 0.24), wander(12 + i, 160), wander(42 + i, 130)];
      sweep(c, Array.from({ length: 21 }, (_, k): Pt => [k * 20, y + a(k * 20) * 11]));
      sweep(c, Array.from({ length: 21 }, (_, k): Pt => [W - k * 20, y + 24 + b(W - k * 20) * 11]), true);
      c.closePath();
      c.fillStyle = fade(color, 0.3);
      c.fill();
    });
    glow(c, ...SUN, 62, '#ffd9a0', 0.55);
  }

  function ground(c: Ctx): void {
    // A line of firs in the snow.
    c.fillStyle = ramp(c, 0, GROUND - 6, 0, H, [[0, '#8f7cb8'], [0.5, '#584887'], [1, '#3a2f66']]);
    c.fillRect(0, GROUND - 4, W, H - GROUND + 4);
    const r = makeRng(6);
    for (let i = 0; i < 34; i++) {
      const [x, tall] = [i * 12.4 + r() * 6, 9 + r() * 15 + (i < 6 || i > 27 ? 8 : 0)];
      c.fillStyle = i % 3 ? '#3a2d5e' : '#4b3a70';
      for (let k = 0; k < 3; k++) {
        const [y, w] = [GROUND + 3 - tall * (0.28 * k), tall * (0.3 - 0.075 * k)];
        c.beginPath();
        c.moveTo(x - w, y);
        c.lineTo(x, y - tall * 0.5);
        c.lineTo(x + w, y);
        c.fill();
      }
    }
  }

  function ice(c: Ctx): void {
    // Crystals whose light misses you: faint specks, which add up to a milky veil.
    c.fillStyle = fade('#dfe6ff', 0.3);
    for (let i = 0; i < count; i++) if (!crystals[i].lit) c.fillRect(crystals[i].x - 0.45, crystals[i].y - 0.45, 0.9, 0.9);
    for (let i = 0; i < count; i++) {
      const p = crystals[i];
      if (!p.lit) continue;
      // The red end of the spectrum bends least, so the ring is reddish inside.
      if (count < 3000) glow(c, p.x, p.y, 6, p.red ? '#ffb48a' : '#dfe9ff', 0.5);
      c.fillStyle = p.red ? '#ffc3a0' : '#ffffff';
      c.beginPath();
      c.arc(p.x, p.y, 1.1 + p.size * 0.8, 0, 7);
      c.fill();
    }
  }

  function draw(c: Ctx): void {
    art.still(c, 'sky', sky);
    art.still(c, 'ice', ice, { key: count });
    art.still(c, 'ground', ground, { box: [0, GROUND - 40, W, H - GROUND + 40] });
    if (hand) art.still(c, 'hand', (p) => spreadHand(p, SUN, 21.8 * PX));
    c.fillStyle = '#fffbe9';
    c.beginPath();
    c.arc(...SUN, 8, 0, 7);
    c.fill();
  }

  const live = svg('g');
  art.svg.append(live);
  const paint = (n: number) => {
    count = n;
    grow(n);
    const lit = litTo[n - 1] ?? 0;
    const said = n.toLocaleString('en-US');
    // Once there is a ring to see, how far out it sits.
    const y = SUN[1] - 21.8 * PX;
    redraw(live,
      words(14, H - 28, `${said} crystals`, { as: 'title' }), words(14, H - 11, 'all over the sky, each turned its own way', { as: 'note', color: INK.pale }),
      ...(n >= 3000 && !hand ? [svg('path', { d: `M${SUN[0]},${SUN[1] - 13} V${y + 3}`, stroke: '#2c2458', 'stroke-width': 4, opacity: 0.6 }), svg('path', { d: `M${SUN[0]},${SUN[1] - 13} V${y + 3} M${SUN[0] - 6},${y + 3} h12`, stroke: NIGHT.sun, 'stroke-width': 1.8 }), words(SUN[0] + 9, SUN[1] - 48, '22°', { as: 'title', color: NIGHT.sun })] : []),
      ...(hand ? [svg('path', { d: `M${SUN[0]},${SUN[1] - 14} v-8 h${21.8 * PX} v8`, fill: 'none', stroke: '#2c2458', 'stroke-width': 5, opacity: 0.7 }), svg('path', { d: `M${SUN[0]},${SUN[1] - 14} v-8 h${21.8 * PX} v8`, fill: 'none', stroke: NIGHT.sun, 'stroke-width': 2 }), words(SUN[0] + 21.8 * PX + 9, SUN[1] - 18, '22°', { as: 'title', color: NIGHT.sun })] : []),
    );
    f.readout.textContent = hand
      ? 'Arm straight out, fingers spread wide: thumb tip on the Sun, little-finger tip on the ring. That span is about 22°.'
      : n < 3000
        ? `${said} crystals all over the sky. Only ${lit} happen to be turned to send light to your eye.`
        : `${said} crystals; ${lit.toLocaleString('en-US')} send you light. None sit closer than about 22° to the Sun, and most sit right at 22°: a ring, with darker sky inside.`;
    art.paint();
    if (t.goal === 'ring' && n >= 10000) t.done();
  };
  const toCount = (v: number) => Math.round(Math.pow(10, v)) * 10;
  const many = slider('Crystals', 1, 3.5, 0.01, 1.5, (v) => toCount(v).toLocaleString('en-US'), (v) => paint(toCount(v)), 'ice');
  const handBtn = document.createElement('button');
  handBtn.type = 'button';
  handBtn.className = 'btn btn-small btn-ghost';
  handBtn.textContent = 'Measure with a hand';
  handBtn.addEventListener('click', () => {
    hand = !hand;
    handBtn.textContent = hand ? 'Put the hand away' : 'Measure with a hand';
    paint(toCount(many.value()));
  });
  f.controls.append(many.node, handBtn);
  paint(toCount(many.value()));
  return f.node;
});
