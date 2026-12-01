// Lesson 4, Climate in a lake's mud: what a varve is, and how a closed lake
// rises and falls with the rain, leaving trees on its floor in a drought and
// heavy oxygen in its mud.

import { svg } from 'didactics/dom';
import { line, note, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, player, slider, tint } from './kit';

const W = 400;

// ---- A varve, close up -----------------------------------------------------------

export const varveFigure = (): { node: HTMLElement } => {
  const s = still(W, 200);
  const parts: SVGElement[] = [note(20, 18, 'A core of glacial lake clay, cut lengthwise', { bold: true })];
  // Couplets from the top down: a thick light summer silt, a thin dark winter clay.
  const thick = [16, 10, 22, 12, 18, 8, 14, 20];
  let y = 30;
  thick.forEach((h, i) => {
    parts.push(svg('rect', { x: 40, y, width: 110, height: h, fill: COL.lime, stroke: '#b9ae93', 'stroke-width': 0.5 }));
    y += h;
    parts.push(svg('rect', { x: 40, y, width: 110, height: 4, fill: COL.mud }));
    y += 4;
    if (i === 2) {
      parts.push(line(152, y - 4 - h, 172, y - 4 - h, COL.ink, 1), line(152, y, 172, y, COL.ink, 1), line(162, y - 4 - h, 162, y, COL.ink, 1));
      parts.push(note(180, y - h / 2 - 4, 'one varve: one year', { bold: true }));
      parts.push(small(180, y - h / 2 + 8, 'light silt from the summer melt', { soft: true }));
      parts.push(small(180, y - h / 2 + 19, 'dark clay settled under winter ice', { soft: true }));
    }
  });
  parts.push(small(180, 150, 'A thick light layer: a warm summer, much melt.', { soft: true }), small(180, 162, 'A thin one: a cool summer.', { soft: true }));
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- A closed lake through a drought -------------------------------------------

export interface LakeYear {
  year: number;
  /** Rain as a share of the long-term average. */
  rain: number;
  /** Lake level in metres against its long-term average (negative is lower). */
  level: number;
  /** Heavy oxygen of the lake water, per mil: higher as the lake shrinks by evaporation. */
  heavy: number;
  /** Years the lake has stood more than 30 m low (a forest takes hold on the floor after about 25). */
  dry: number;
}

/**
 * A lake with no outlet, year by year. Its level climbs when more rain falls
 * than its surface evaporates, and settles back toward the level where the
 * two balance with a lag of about 15 years (a bigger lake evaporates more).
 * A drought of `length` years starting at `start` cuts the rain to `depth`
 * of its average. A sketch with round numbers, not Bosumtwi's own budget.
 */
export function lakeRun(start: number, length: number, depth = 0.7, years = 300): LakeYear[] {
  const out: LakeYear[] = [];
  let level = 0;
  let dry = 0;
  for (let y = 0; y < years; y++) {
    const wiggle = 0.06 * Math.sin(y * 0.9) + 0.04 * Math.sin(y * 2.3);
    const rain = (y >= start && y < start + length ? depth : 1) + wiggle;
    // Equilibrium level for this rain: 50 m lower for a rain at 70% of average.
    const target = (rain - 1) * (50 / 0.3);
    level += (target - level) / 15;
    dry = level < -30 ? dry + 1 : 0;
    out.push({ year: y, rain, level, heavy: 2 - level * 0.08, dry });
  }
  return out;
}

export const lakeLevelFigure = figure(['drowned'], (ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let start = 80;
  let length = 60;
  let now = 0;
  let run = lakeRun(start, length);
  const paint = () => {
    const at = run[Math.round(now)];
    // The crater in section, water at its level, trees on the dry floor.
    const rim = 30;
    const avg = 80; // drawing y of the average level
    const Yl = (m: number) => avg - m * 1.2;
    const crater = (x: number) => 170 * (1 - ((x - 200) / 170) ** 2); // depth of the floor below the rim at x
    const floor = Array.from({ length: 35 }, (_, i) => {
      const x = 30 + i * 10;
      return [x, Math.min(200, rim + crater(x))] as [number, number];
    });
    const water = Yl(at.level);
    const parts: SVGElement[] = [
      svg('polygon', { points: [...floor.map((p) => p.join(',')), '370,210', '30,210'].join(' '), fill: tint(COL.rock, 0.5) }),
    ];
    // Water: the part of the bowl below the level.
    const wet = floor.filter(([, y]) => y > water);
    if (wet.length > 1) parts.push(svg('polygon', { points: [`${wet[0][0]},${water}`, ...wet.map((p) => p.join(',')), `${wet[wet.length - 1][0]},${water}`].join(' '), fill: tint(COL.water, 0.6) }));
    parts.push(line(30, Yl(0), 370, Yl(0), COL.water, 1, { 'stroke-dasharray': '3 3' }), small(372, Yl(0) - 3, 'average', { anchor: 'end', soft: true }));
    // Trees: they grow on floor below the average shore that has been dry long enough, and stand drowned once the water returns.
    const grown = run.slice(0, Math.round(now) + 1).some((r) => r.dry >= 25);
    const lowest = Math.min(...run.slice(0, Math.round(now) + 1).map((r) => r.level));
    if (grown) {
      for (const [x, y] of floor) {
        if (y < Yl(0) + 4 || y > Yl(lowest + 10)) continue;
        const under = y > water;
        parts.push(line(x, y, x, y - 12, under ? COL.mud : COL.plant, 2), svg('circle', { cx: x, cy: y - 14, r: 4, fill: under ? 'none' : COL.plant, stroke: under ? COL.mud : COL.plant }));
      }
    }
    // The core: one band a year so far, darker purple where the water was heavier.
    parts.push(note(20, 228, 'mud', { soft: true }));
    run.slice(0, Math.round(now) + 1).forEach((r, i) => {
      const k = Math.max(0, Math.min(1, (r.heavy - 1) / 5));
      parts.push(svg('rect', { x: 50 + i * 1.1, y: 220, width: 1.2, height: 14, fill: COL.heavy, opacity: 0.15 + 0.8 * k }));
    });
    parts.push(small(50, 246, 'older', { soft: true }), small(380, 246, 'younger', { anchor: 'end', soft: true }));
    parts.push(note(20, 18, `Year ${Math.round(now)}: rain ${Math.round(at.rain * 100)}% of average, lake ${at.level >= 0 ? '+' : ''}${Math.round(at.level)} m`, { bold: true }));
    redraw(g, ...parts);
    const drowned = grown && at.level > lowest + 20;
    f.readout.textContent = drowned
      ? 'The rain came back and the lake rose over the trees that grew on its floor during the drought. They stand drowned, rooted far below today\'s shore: a gauge of how low the lake fell and, by their rings and radiocarbon, when.'
      : at.dry >= 25
        ? `The lake has stood ${at.dry} years far below its old shore, long enough for forest to take root on the exposed floor. Evaporation from the shrunken lake leaves its water, and the mud, richer in heavy oxygen.`
        : at.level < -5
          ? 'Less rain than evaporation: the lake falls, slowly, as its shrinking surface loses less water each year. Its water grows heavier, and so do the carbonates and shells settling into the mud.'
          : 'Rain and evaporation roughly balance, and the lake stands near its average level.';
    if (drowned && t.goal === 'drowned') t.done();
  };
  const remake = () => { run = lakeRun(start, length); paint(); };
  const ts = slider('Year', 0, 299, 1, now, (v) => `year ${Math.round(v)}`, (v) => { now = v; paint(); }, 'mud');
  const ss = slider('Drought starts', 20, 200, 5, start, (v) => `year ${Math.round(v)}`, (v) => { start = v; remake(); }, 'sand');
  const ls = slider('Drought lasts', 0, 120, 5, length, (v) => `${Math.round(v)} years`, (v) => { length = v; remake(); }, 'warm');
  f.controls.append(player(ts, ctx, { seconds: 15 }).node, ts.node, ss.node, ls.node);
  paint();
  return f.node;
});

/** The lake's level through a run, as points, for a test or a chart. */
export const levels = (start: number, length: number) => lakeRun(start, length).map((r) => [r.year, r.level] as [number, number]);

export const FIGS = {
  varve: varveFigure,
  'lake-level': lakeLevelFigure,
};
