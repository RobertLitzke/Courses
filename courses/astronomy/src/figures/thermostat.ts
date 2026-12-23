// Lesson 11, What makes the Sun shine?: the inside of a star after its core is
// nudged hotter, a marquee.
//
// What it is for: working out why the Sun doesn't blow up. Free to swell, a core
// that gets too hot spreads out, and that cools it; held rigid, nothing stops
// the heat making more heat.
//
// A playground: nudge the core, with the star free or held, and watch the star
// and the record of its temperature together. The swelling is drawn larger
// than it is, and the core too: the real one is about a quarter of the radius.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { fade, glow } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { COL, figure, frame, slider, toggles } from './kit';
import { GOLD, INKS, LOOK, night } from './look';

/**
 * The core's temperature over time (1 = steady) after a nudge of `nudge`
 * (0.05 = 5% hotter). Fusion runs about as T⁴. With the star free to swell,
 * extra heat lifts the layers above and the core cools (a star, held up by
 * its own heat against gravity, cools when it gains energy); held rigid, the
 * extra heat stays in the core and speeds fusion further.
 */
export function coreAfter(nudge: number, swells: boolean): P[] {
  let temp = 1 + nudge;
  const out: P[] = [[0, temp]];
  const dt = 0.01;
  for (let k = 1; k <= 400; k++) {
    const net = temp ** 4 - 1;
    temp += (swells ? -1 : 1) * 0.6 * net * dt;
    if (k % 4 === 0) out.push([k * dt, temp]);
    if (temp > 1.6) break;
  }
  return out;
}

const [W, H] = [400, 316];
const [CX, CY, R, CORE] = [110, 164, 80, 32];
/** How much time the record shows, in the model's units, and how much of it runs in a second. */
const [SPAN, PACE] = [2, 0.72];

export const thermostatFigure = figure(['steady'], (ctx, t) => {
  let nudge = 0.05;
  let swells = true;
  /** The time the record has got to. */
  let run = SPAN;
  let pts = coreAfter(nudge, swells).filter(([a]) => a <= SPAN);
  const seen = { on: false, off: false };
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const c = axes(LOOK, { x: 250, y: 66, w: 136, h: 188, dusk: true, across: { from: 0, to: SPAN, marks: [], name: 'time →' }, up: { from: 0.9, to: 1.5, marks: [[1, '100%'], [1.2, '120%'], [1.4, '140%']] } });
  const g = svg('g');
  art.svg.append(
    LOOK.cream(14, 24, 'A star, cut through', { as: 'title' }), LOOK.cream(386, 24, 'Core temperature', { as: 'title', anchor: 'end' }),
    ...c.ground, svg('path', { d: `M250,${c.Y(1)}h136`, stroke: LOOK.lit(COL.good), 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }), LOOK.cream(384, c.Y(1) + 16, 'steady', { anchor: 'end', color: LOOK.lit(COL.good) }), g,
  );
  /** The core's temperature now, and how far the record has got. */
  const now = (): P => {
    const i = pts.findIndex(([a]) => a >= run);
    if (i < 1) return i < 0 ? pts[pts.length - 1] : pts[0];
    const [[a, b], [d, e]] = [pts[i - 1], pts[i]];
    return [run, b + ((e - b) * (run - a)) / (d - a)];
  };
  const blown = () => !swells && now()[1] > 1.4;

  function draw(k: Ctx): void {
    art.still(k, 'night', (s) => night(s, W, H, 33));
    const [when, temp] = now();
    const hot = Math.max(0, Math.min(1, (temp - 1) / 0.4));
    // Free, the layers ride up on the extra heat and come back as it goes.
    const swell = swells ? (temp - 1) * 2.2 * Math.min(1, 0.25 + when * 4) : 0;
    const [r, core] = [R * (1 + swell), CORE * (1 + swell * 1.5)];
    glow(k, CX, CY, r * 1.45, '#ffb84a', 0.6 + 0.3 * hot);
    k.save();
    k.beginPath(); k.arc(CX, CY, r, 0, 7); k.clip();
    const body = k.createRadialGradient(CX, CY, core * 0.7, CX, CY, r);
    body.addColorStop(0, '#ffd77a'); body.addColorStop(0.3, '#f0a840'); body.addColorStop(0.8, '#c9702c'); body.addColorStop(1, '#a4501f');
    k.fillStyle = body; k.fillRect(CX - r, CY - r, r * 2, r * 2);
    // Engraved shells, spreading as it swells.
    k.strokeStyle = fade('#5a2410', 0.5); k.lineWidth = 0.8;
    for (let i = 1; i < 12; i++) { k.beginPath(); k.arc(CX, CY, core + ((r - core) * i) / 12, -0.7, 2.2); k.stroke(); }
    k.restore();
    k.strokeStyle = fade('#fff0cf', 0.9); k.lineWidth = 1.4; k.beginPath(); k.arc(CX, CY, r, 0, 7); k.stroke();
    // The core, whiter as it heats.
    glow(k, CX, CY, core * (1.5 + 0.9 * hot), '#fffbe6', 0.55 + 0.45 * hot);
    k.fillStyle = hot > 0.6 ? '#f2f6ff' : '#fff6d6'; k.beginPath(); k.arc(CX, CY, core, 0, 7); k.fill();
    if (!swells) { k.strokeStyle = '#26345f'; k.lineWidth = 6; k.beginPath(); k.arc(CX, CY, core + 3, 0, 7); k.stroke(); k.strokeStyle = INKS.cream; k.lineWidth = 1.2; for (const q of [0, 6]) { k.beginPath(); k.arc(CX, CY, core + q, 0, 7); k.stroke(); } }
    if (blown()) {
      glow(k, CX, CY, R * 1.3, '#ffffff', 0.95);
      k.strokeStyle = fade('#fff3d0', 0.9); k.lineWidth = 2; k.lineCap = 'round';
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const [p, q] = [core + 12, core + 30 + (i % 3) * 11]; k.beginPath(); k.moveTo(CX + p * Math.cos(a), CY + p * Math.sin(a)); k.lineTo(CX + q * Math.cos(a), CY + q * Math.sin(a)); k.stroke(); }
    }
  }

  const words = () => {
    const color = swells ? LOOK.lit(COL.good) : LOOK.lit(COL.heat);
    const cap = pts.map(([a, b]) => [a, Math.min(b, 1.5)] as P);
    const [when, temp] = now();
    redraw(g,
      svg('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: swells ? 0.9 : 0 }),
      c.curve(cap, color, 1.6, '3 4'), c.curve([...cap.filter(([a]) => a < when), [when, Math.min(temp, 1.5)]], color, 2.8), c.dot(when, Math.min(temp, 1.5), GOLD, 5.5),
      LOOK.ink(CX, CY + 4, `${Math.round(Math.min(temp, 1.6) * 100)}%`, { anchor: 'middle' }),
      ...(blown() ? [LOOK.cream(c.X(when) + 8, 82, 'runaway', { color: LOOK.lit(COL.heat) })] : []),
      LOOK.cream(CX, 290, swells ? 'hotter core: the star swells' : 'core held rigid: it can’t swell', { anchor: 'middle' }),
      LOOK.pale(CX, 306, swells ? 'dashed: its steady size' : 'so the heat stays in', { anchor: 'middle' }),
    );
  };
  const tell = () => {
    if (nudge > 0.005) seen[swells ? 'on' : 'off'] = true;
    f.readout.textContent = nudge < 0.005
      ? 'Steady: fusion makes heat exactly as fast as the surface shines it away.'
      : swells
        ? `${Math.round(nudge * 100)}% hotter, fusion runs about ${Math.round(((1 + nudge) ** 4 - 1) * 100)}% faster. The extra heat makes the core swell, and a gas that expands cools, so fusion slows again: the core settles back.`
        : `Held rigid, the extra heat can’t escape by swelling. Fusion speeds up, which heats the core more, which speeds fusion more: a runaway, which is what a hydrogen bomb is.`;
    if (seen.on && seen.off && t.goal === 'steady') t.done();
  };
  const play = stir(art.node, ctx, (dt) => {
    if (run >= SPAN) return;
    run = Math.min(SPAN, run + dt * PACE);
    play.wake();
    art.flow();
    words();
  }, 3);
  const again = () => {
    pts = coreAfter(nudge, swells).filter(([a]) => a <= SPAN);
    run = 0;
    if (!play.wake()) run = SPAN;
    art.paint(); words(); tell();
  };
  const s = slider('Nudge the core hotter', 0, 0.15, 0.005, nudge, (v) => `${Math.round(v * 100)}%`, (v) => { nudge = v; again(); }, 'heat');
  const tg = toggles(['The star can swell'], [true], (on) => { swells = on[0]; again(); });
  f.controls.append(s.node, tg.node);
  words();
  tell();
  return f.node;
});
