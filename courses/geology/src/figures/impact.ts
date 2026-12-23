// Lesson P1, Craters: why fast impacts make round craters.
//
// What it is for: working out that a fast impact is an explosion, so its crater
// is round however low the rock came in, unless it only grazes. A playground:
// the path from the side stands over the crater from above.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, slider } from './kit';
import { AT, GROUND, H, HIT, paintImpact, W } from './impact-art';
import { LOOK } from './look';

const deg = (d: number) => (d * Math.PI) / 180;

/**
 * Below this angle (degrees above the ground) a crater comes out stretched.
 * Gun experiments (Gault and Wedekind 1978) put it near 12° at impact speeds;
 * at the speed of a thrown rock almost any slant gouges an oval.
 */
export function stretchBelow(kmps: number): number {
  if (kmps >= 5) return 12;
  const f = Math.log10(kmps / 0.1) / Math.log10(50);
  return 80 - f * 68;
}
/** Length over width of the crater. */
export const ellipticity = (kmps: number, angle: number) => {
  const c = stretchBelow(kmps);
  return angle >= c ? 1 : 1 + (2.2 * (c - angle)) / c;
};
/** Final crater diameter, m, for a 50 m stony body on the Moon (pi-scaling, after Collins, Melosh and Marcus 2005). */
export const craterSize = (kmps: number, angle: number) =>
  1.25 * 1.161 * 50 ** 0.78 * (kmps * 1000) ** 0.44 * 1.62 ** -0.22 * Math.sin(deg(angle)) ** (1 / 3);

/** A round distance to show on a scale: about `px` long at `perPx` meters a unit. */
const roundTo = (m: number) => { const p = 10 ** Math.floor(Math.log10(m)); return [5, 2, 1].map((k) => k * p).find((v) => v <= m) ?? p; };

export const impactFigure = figure(['shallow-round'], (ctx, t) => {
  let logV = Math.log10(20);
  let angle = 45;
  /** How much of the last hit has played: 0 as it strikes, 1 when the dust has settled. */
  let hit = 1;
  const now = () => {
    const v = 10 ** logV;
    return { v, angle, e: ellipticity(v, angle), hit };
  };
  const art: Stage = stage(W, H, (c) => paintImpact(c, art, now()), 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  art.svg.setAttribute('aria-label', 'Above, a rock flying in toward the surface of the Moon, seen from the side, at the angle you set. Below, the crater it leaves, seen from above, with the spray of broken rock thrown out around it.');
  const g = svg('g');
  art.svg.append(g);
  const HOT = LOOK.lit(COL.heat);
  const paint = () => {
    const { v, e } = now();
    const d = craterSize(v, angle);
    const perPx = d / 2 / 46; // meters a unit: the crater is always drawn 46 units from middle to rim
    const bar = roundTo(perPx * 90);
    const a = deg(angle);
    const arc = 40;
    redraw(g,
      words(14, 36, d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d)} m`, { as: 'figure' }),
      words(15, 55, e > 1.05 ? `wide, ${e.toFixed(1)} times as long` : 'wide and round'),
      words(388, 24, v < 1 ? `${Math.round(v * 1000)} m a second` : `${v < 10 ? v.toFixed(1) : Math.round(v)} km a second`, { anchor: 'end', color: HOT }),
      svg('path', { d: `M${HIT[0] - arc},${HIT[1]}A${arc},${arc} 0 0 1 ${HIT[0] - arc * Math.cos(a)},${HIT[1] - arc * Math.sin(a)}`, fill: 'none', stroke: '#fdeed4', 'stroke-width': 1.6 }),
      words(HIT[0] + 12, HIT[1] - 12, `${angle}° up`),
      words(388, 42, 'from the side', { as: 'note', anchor: 'end' }), words(14, GROUND + 22, 'from above', { as: 'note' }),
      span(14, H - 16, 14 + bar / perPx, H - 16), words(22 + bar / perPx, H - 12, bar >= 1000 ? `${bar / 1000} km` : `${bar} m`),
      words(388, H - 12, 'it flew this way →', { anchor: 'end' }),
      e > 1.05 ? span(AT[0] - 46 * e, AT[1] + 62, AT[0] + 46 * e, AT[1] + 62) : null,
    );
    art.paint();
    const round = e <= 1.02;
    f.readout.textContent = v < 3
      ? `At ${v < 1 ? `${Math.round(v * 1000)} m` : `${v.toFixed(1)} km`} a second, the rock plows in and pushes material ahead of it, so a slanting hit leaves ${round ? 'a round pit only because it came in steeply' : 'a stretched gouge'}.`
      : round
        ? `At ${v.toFixed(0)} km a second the rock stops in a fraction of a second and its energy bursts out as a shock wave from one spot, like a buried explosion. The crater is round${angle < 45 ? '; only the spray of ejecta shows which way the rock came from' : ''}.`
        : `Even at ${v.toFixed(0)} km a second, a grazing hit at ${angle}° stretches the crater. Only about ${Math.max(1, Math.round(100 * Math.sin(deg(angle)) ** 2))} impacts in a hundred come in this low.`;
    if (v >= 10 && angle <= 20 && round && t.goal === 'shallow-round') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { if (hit >= 1) return; hit = Math.min(1, hit + dt * 1.5); art.flow(); }, 2);
  const again = () => { hit = 0; if (!motion.wake()) hit = 1; paint(); };
  const sv = slider('Impact speed', -1, Math.log10(30), 0.01, logV, (x) => { const v = 10 ** x; return v < 1 ? `${Math.round(v * 1000)} m/s` : `${v.toFixed(1)} km/s`; }, (x) => { logV = x; again(); }, 'heat');
  const sa = slider('Angle above the ground', 5, 90, 1, angle, (x) => `${x}°`, (x) => { angle = x; again(); }, 'pressure');
  f.controls.append(sv.node, sa.node);
  paint();
  return f.node;
});
