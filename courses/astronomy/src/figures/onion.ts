// Lesson 17, Star stuff: the inside of a star of twenty Suns in its last years,
// a marquee.
//
// What it is for: working out why a heavy star ends suddenly. Each fuel runs
// out sooner than the one before, the older ones burn on in shells around it,
// and iron, the last ash, gives nothing: so the core falls.
//
// A playground: the reader runs the clock down. The time left is by steps of
// ten, since the stages run from millions of years to a day. The layers are
// not to scale: the core is a speck inside the real star.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { fade, glow, mix } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { figure, frame, slider } from './kit';
import { GOLD, INKS, LOOK, night } from './look';
import { say, STAGES, stagesBegun } from './star-stuff';

const [W, H] = [400, 318];
const [CX, CY, R] = [102, 172, 92];
const TAU = Math.PI * 2;
/** The outside of fuel `i`'s layer. */
const rim = (i: number) => 81 - i * 12;
const IRON = 11;

export const onionFigure = figure(['collapse'], (ctx, t) => {
  /** The slider runs over the log of the years left. */
  let logLeft = 7;
  /** The end, from the core's fall (0) to the star blown wide (1). */
  let blast = 0;
  let beat = 0;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  const end = () => logLeft <= -7.4;

  const disc = (c: Ctx, r: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.arc(CX, CY, r, 0, TAU); c.fill(); };

  /** The star, cut through, with `n` fires lit; `squeeze` draws the layers in as the core falls. */
  function star(c: Ctx, n: number, squeeze: number): void {
    glow(c, CX, CY, R * 1.5, '#e07a4a', 0.55);
    const skin = c.createRadialGradient(CX - 30, CY - 34, 10, CX, CY, R);
    skin.addColorStop(0, '#b8573e'); skin.addColorStop(0.7, '#8d3d38'); skin.addColorStop(1, '#5a2434');
    disc(c, R, skin);
    const k = 1 - squeeze * 0.55;
    for (let i = 0; i < n; i++) {
      const [out, inner] = [rim(i) * k, (i === n - 1 ? 0 : rim(i + 1)) * k];
      const col = STAGES[i].colour;
      const fill = c.createRadialGradient(CX, CY, inner, CX, CY, out);
      fill.addColorStop(0, mix(col, '#ffffff', i === n - 1 ? 0.75 : 0.35)); fill.addColorStop(i === n - 1 ? 0.5 : 0.35, col); fill.addColorStop(1, mix(col, '#2a1b3a', 0.32));
      disc(c, out, fill);
    }
    if (n === STAGES.length) {
      disc(c, IRON * (1 - squeeze), '#54566a');
      c.strokeStyle = '#c9ccdc'; c.lineWidth = 1.2; c.beginPath(); c.arc(CX, CY, IRON * (1 - squeeze), 0, TAU); c.stroke();
    }
    // Engraved shade, on the side away from the light.
    c.save();
    c.beginPath(); c.arc(CX, CY, R, 0, TAU); c.clip();
    c.strokeStyle = INKS.ink;
    for (let i = 0; i <= n; i++) {
      const [out, inner] = [i ? rim(i - 1) * k : R, i === n ? (n === 6 ? IRON : 0) : rim(i) * k];
      for (let r = inner + 2.4; r < out; r += 3.1) { c.globalAlpha = 0.34; c.lineWidth = 0.7; c.beginPath(); c.arc(CX, CY, r, -0.12 * Math.PI, 0.62 * Math.PI); c.stroke(); }
    }
    c.restore();
    // Each fire is brightest where fresh fuel meets it: the inside edge of its layer.
    for (let i = 0; i < n; i++) {
      c.strokeStyle = fade('#fff2cf', 0.75 + 0.2 * Math.sin(beat * 5 + i * 1.7));
      c.lineWidth = 1.1;
      c.beginPath(); c.arc(CX, CY, rim(i) * k, 0, TAU); c.stroke();
    }
    if (n < STAGES.length) glow(c, CX, CY, rim(n - 1) * 0.9, '#fffbe8', 0.5 + 0.08 * Math.sin(beat * 4));
    c.strokeStyle = fade('#ffd2a8', 0.8); c.lineWidth = 1.2; c.beginPath(); c.arc(CX, CY, R, 0, TAU); c.stroke();
  }

  function draw(c: Ctx): void {
    art.still(c, 'night', (s) => night(s, W, H, 17));
    const n = stagesBegun(10 ** logLeft);
    if (!end() || blast < 0.25) { star(c, n, end() ? blast / 0.25 : 0); return; }
    // The blast: the layers thrown outward, thinning, round a new neutron star.
    const out = (blast - 0.25) / 0.75;
    const ease = 1 - (1 - out) ** 2;
    glow(c, CX, CY, 60 + 90 * ease, '#fff0c8', 0.95 - 0.55 * ease);
    c.save();
    c.beginPath(); c.rect(0, 0, 206, H); c.clip();
    STAGES.forEach((s, i) => {
      const r = 14 + ease * (90 - i * 9);
      for (let q = 0; q < 46; q++) {
        const a = (q / 46) * TAU + i * 0.4;
        const jag = 1 + 0.1 * Math.sin(q * 5.1 + i * 2) + 0.06 * Math.sin(q * 11.7);
        const long = 4 + 9 * ease;
        c.strokeStyle = mix(s.colour, '#ffffff', 0.25, 0.85 - 0.3 * ease);
        c.lineWidth = 1.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(CX + r * jag * Math.cos(a), CY + r * jag * Math.sin(a)); c.lineTo(CX + (r * jag + long) * Math.cos(a), CY + (r * jag + long) * Math.sin(a)); c.stroke();
      }
    });
    c.restore();
    glow(c, CX, CY, 20, '#cfc0ff', 1);
    disc(c, 4, '#ffffff');
  }

  const words = () => {
    const n = stagesBegun(10 ** logLeft);
    const over = end();
    const parts: SVGElement[] = [
      LOOK.cream(14, 24, over ? 'The core falls in' : 'Inside a star of 20 Suns', { as: 'title' }),
      LOOK.pale(14, 41, over ? 'the rest is blown away' : 'cut through, not to scale'),
      LOOK.cream(212, 24, 'What burns'), LOOK.pale(392, 24, 'lasts', { anchor: 'end' }),
    ];
    STAGES.forEach((s, i) => {
      const y = 52 + i * 43;
      const on = i < n;
      const now = i === n - 1 && !over;
      if (now) parts.push(svg('rect', { x: 206, y: y - 16, width: 189, height: 38, fill: '#ffffff', opacity: 0.1 }));
      parts.push(
        svg('rect', { x: 212, y: y - 10, width: 9, height: 26, fill: s.colour, opacity: on ? 1 : 0.35 }),
        LOOK.cream(227, y, s.fuel, on ? {} : { color: INKS.pale }), LOOK.cream(392, y, say(s.years), { as: 'note', anchor: 'end', color: now ? GOLD : on ? INKS.cream : INKS.pale }),
        LOOK.pale(227, y + 15, `into ${s.ash}`),
      );
    });
    if (over && blast > 0.6) parts.push(LOOK.cream(CX, CY + 28, 'a neutron star', { anchor: 'middle', edge: LOOK.dusk[0] }));
    else if (!over && n === STAGES.length) parts.push(svg('path', { d: `M${CX},${CY}L${CX - 34},${H - 28}`, stroke: INKS.cream, 'stroke-width': 1.3 }), LOOK.cream(CX - 34, H - 14, 'iron: it won’t burn', { anchor: 'middle' }));
    redraw(g, ...parts);
  };
  const tell = () => {
    if (end()) {
      f.readout.textContent = 'Iron won’t burn: fusing it takes energy instead of giving it. With nothing holding it up, the iron core, a little heavier than the Sun, collapses in under a second to a neutron star, and the rest of the star is blasted outwards: a supernova.';
      if (t.goal === 'collapse') t.done();
      return;
    }
    const s = STAGES[stagesBegun(10 ** logLeft) - 1];
    f.readout.textContent = `${say(10 ** logLeft)} to go. The core is burning ${s.fuel} into ${s.ash}${s.fuel === 'hydrogen' ? '' : ', and every older fuel burns on in a shell around it'}. Each new fuel gives less energy and must burn hotter, so each stage is shorter than the last.`;
  };
  const show = () => { art.paint(); words(); tell(); };
  const fire = stir(art.node, ctx, (dt) => {
    beat += dt;
    if (end() && blast < 1) {
      blast = Math.min(1, blast + dt / 2.4);
      fire.wake();
      words();
    }
    art.flow();
  }, 4);

  // Dragged rightwards, towards the end: the slider holds minus the log of the time left.
  const s = slider('Time left before the end', -7, 7.5, 0.01, -logLeft, (v) => say(10 ** -v), (v) => {
    logLeft = -v;
    if (!end()) blast = 0;
    if (!fire.wake() && end()) blast = 1;
    show();
  }, 'light');
  f.controls.append(s.node);
  words();
  tell();
  return f.node;
});
