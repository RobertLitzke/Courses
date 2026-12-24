// Over the Cascades: what the reader should work out is why the basin is warm
// and dry. The air cools slowly going up because it is making cloud, loses
// that water, and warms at the full dry rate coming down.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import type { Units } from 'didactics/progress';
import { DRY_RATE } from '../../core/air';
import { BASIN_M, COAST_C, crossRange } from '../../core/storm';
import { redraw } from './draw';
import { COL, deg, figure, height, slider } from './kit';
import { along, landform, sheetCloud } from './layer-art';
import { LOOK, NIGHT, bands, type Pt } from './look';
import { bend, flow, level } from './storm-art';
import { SEA } from './hurricane-art';

/** A year's or a day's rain, in millimeters or inches as the reader likes. */
export function rainDepth(mm: number, units: Units): string {
  if (units === 'metric') return `${mm.toLocaleString('en-US')} mm`;
  const inches = mm / 25.4;
  return `${inches < 10 ? inches.toFixed(1) : Math.round(inches)} in`;
}

export const rainShadowFigure = figure(['shadow'], (ctx, t) => {
  const [W, H, SEA_Y, KM, CREST] = [400, 300, 226, 45, 196];
  const f = LOOK.frame(W, H, 5);
  const units = ctx.save.units;
  const yOf = (m: number) => SEA_Y - (m / 1000) * KM;
  let crestM = 700;
  let dew = 10;
  const g = svg('g');
  f.svg.append(bands(W, SEA_Y), g);
  const ease = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * k);
  /** Height of the land at x, in meters: a coastal plain, the range, then the basin. */
  const land = (x: number) => (x < 36 ? 0 : x < 100 ? 40 : x < CREST ? 40 + (crestM - 40) * ease((x - 100) / (CREST - 100)) : x < 270 ? crestM + (BASIN_M - crestM) * ease((x - CREST) / (270 - CREST)) : BASIN_M);
  const paint = () => {
    const c = crossRange(crestM, dew);
    const base = c.cloudBaseM;
    const cloudy = base != null && base < crestM;
    /** Where the climbing air first makes cloud. */
    const foot = cloudy ? along(100, CREST, land, 2).find(([, m]) => m >= base)?.[0] ?? CREST : CREST;
    const parts: (SVGElement | null)[] = [];
    if (cloudy) {
      // Cloud on the western slopes, from where the climbing air reaches its base up over the crest.
      const from = foot;
      const at = (x: number) => Math.max(base, land(x));
      const tall = (x: number) => (420 + 520 * ((x - 100) / (CREST - 100))) * Math.sqrt(Math.max(0, Math.min(1, (x - from + 18) / 24, (CREST + 26 - x) / 34)));
      const to = CREST + 26;
      const wet = Math.min(1, c.wrungG / 3);
      parts.push(
        sheetCloud(along(from - 18, to, (x) => yOf(at(x) + tall(x)) - 3 * Math.abs(Math.sin(x / 9)), 4), along(from - 18, to, (x) => yOf(at(x)) + 1, 4), 0.5),
        ...along(from + 2, CREST + 2, (x) => yOf(at(x)), 7).map(([x, y], i) => line(x + 2, y - 12 - (i % 3) * 5, x - 3, yOf(land(x)) - 1, COL.blue, 1 + wet, { 'stroke-dasharray': '6 4', 'stroke-dashoffset': (i * 5) % 10, opacity: 0.35 + 0.6 * wet })),
      );
    }
    const top = along(36, W, (x) => yOf(land(x)), 3);
    const [up, down]: Pt[][] = [
      cloudy ? bend([4, SEA_Y - 14], [foot - 34, SEA_Y - 13], [foot + 6, yOf(base) - 6]) : bend([6, yOf(260)], [130, yOf(200)], [CREST - 10, yOf(crestM + 220)]),
      bend([CREST + 18, yOf(crestM + 240)], [CREST + 58, yOf(Math.max(BASIN_M, crestM * 0.6) + 200)], [332, yOf(BASIN_M + 190)]),
    ];
    parts.push(
      cloudy ? level(0, CREST - 20, yOf(base), LOOK.deep(COL.dew)) : null,
      cloudy ? LOOK.ink(12, Math.min(yOf(base) - 14, 196), `cloud base ${height(base, units)}`, { color: LOOK.deep(COL.dew), edge: 'none' }) : null,
      svg('rect', { x: 0, y: SEA_Y, width: W, height: H - SEA_Y, fill: COL.ground }),
      svg('rect', { x: 0, y: SEA_Y, width: 36, height: H - SEA_Y, fill: SEA.mid }),
      landform([...top, [W, SEA_Y]] as Pt[], SEA_Y + 1, { high: crestM > 1900 ? '#cfc3e2' : '#8f7fb5', low: '#51447a' }),
      flow(up, COL.parcel, 7), flow(down, COL.red, 7),
      // The same air at the coast, over the crest and in the basin.
      LOOK.soft(12, 22, 'at the coast'), LOOK.ink(12, 41, deg(COAST_C), { as: 'title', color: LOOK.deep(COL.parcel) }), LOOK.ink(12, 57, `dew point ${deg(dew)}`, { color: LOOK.deep(COL.dew) }),
      LOOK.soft(CREST - 4, 22, 'over the crest', { anchor: 'middle' }), LOOK.ink(CREST - 4, 41, deg(Math.round(c.crestC)), { as: 'title', anchor: 'middle', color: LOOK.deep(COL.parcel) }),
      LOOK.soft(388, 22, 'in the basin', { anchor: 'end' }), LOOK.ink(388, 41, deg(Math.round(c.eastC)), { as: 'title', anchor: 'end', color: LOOK.deep(COL.red) }), LOOK.ink(388, 57, `dew point ${deg(Math.round(c.eastDewC))}`, { anchor: 'end', color: LOOK.deep(COL.dew) }),
      LOOK.ink(388, 90, `${Math.round(c.eastRH * 100)}% of the vapor`, { anchor: 'end', color: LOOK.deep(COL.red) }), LOOK.ink(388, 105, 'it has room for', { anchor: 'end', color: LOOK.deep(COL.red) }),
      LOOK.soft(388, 126, 'coast air simply lifted', { anchor: 'end' }), LOOK.soft(388, 141, `this high: ${deg(Math.round(COAST_C - DRY_RATE * BASIN_M))}`, { anchor: 'end' }),
      LOOK.cream(388, SEA_Y - 5, `Columbia Basin, ${height(BASIN_M, units)} up`, { anchor: 'end' }),
      // What falls in a year, under the land that gets it.
      LOOK.pale(44, SEA_Y + 17, 'rain and snow in a year'), LOOK.cream(8, SEA_Y + 17, 'sea', { color: '#ffffff' }),
      ...([[44, 950, rainDepth(950, units), 'Seattle'], [150, 2500, rainDepth(2500, units), 'western slopes'], [300, 225, units === 'metric' ? '150 to 300 mm' : '6 to 12 in', 'the basin']] as const).flatMap(([x, mm, says, where]) => [
        svg('rect', { x, y: SEA_Y + 25, width: (mm / 2500) * 130, height: 8, fill: NIGHT.rain }),
        LOOK.cream(x, SEA_Y + 48, says), LOOK.pale(x, SEA_Y + 63, where),
      ]),
    );
    redraw(g, ...parts);
    const climb = !cloudy
      ? `The air crosses the ${height(crestM, units)} range without reaching its dew point: no cloud, no rain.`
      : `Climbing the ${height(crestM, units)} range, the air turns to cloud at ${height(base, units)} and leaves ${c.wrungG.toFixed(1)} g of water from every kilogram on the western slopes.`;
    const after = c.eastRH < 0.5
      ? ' It comes down the far side warming at the dry rate, with no cloud left to slow it: warm and dry. A rain shadow.'
      : cloudy
        ? ' It reaches the basin drier, and warmer than coast air simply lifted that high.'
        : '';
    f.readout.textContent = climb + after;
    if (t.goal === 'shadow' && c.eastRH < 0.5 && c.wrungG > 0) t.done();
  };
  f.controls.append(
    slider('Mountains', 0.5, 3, 0.1, crestM / 1000, (v) => height(v * 1000, units), (v) => { crestM = v * 1000; paint(); }, 'ink').node,
    slider('Pacific air’s dew point', 4, 13, 1, dew, (v) => `${v} °C`, (v) => { dew = v; paint(); }, 'dew').node,
  );
  paint();
  return f.node;
});
