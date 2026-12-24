// Figures for winter fog and ice: which fog a surface and the air over it
// make, rime and hoar frost on a fence, and what falls through a warm layer
// aloft onto a cold one at the ground. The cold pool is in cold-pool.ts.

import { el, svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { fallThrough, fogKind, meltShare, type Fall, type FogKind } from '../../core/winter-fog';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { ask } from './ask';
import { redraw } from './draw';
import { SEA } from './hurricane-art';
import { snow } from './ice-rain';
import { COL, choices, deg, figure, height, slider, type FigureFactory } from './kit';
import { along, sheetCloud } from './layer-art';
import { INK, LOOK, NIGHT, bands, blend, type Pt } from './look';
import { gust } from './storm-art';

// ---- Which fog --------------------------------------------------------------------------------
// What the reader should work out: what counts is the surface against the
// air's dew point. Colder than it, the air fogs from below; much warmer and
// wet, the surface steams; and the wind sets how deep.

const FOG_SAY: Record<FogKind, string> = {
  none: '',
  shallow: 'Still air: only the air touching the cold surface chills to its dew point. Dew or frost, and a fog a few meters deep, like Lesson 1’s night fog.',
  advection: 'A breeze carries the damp air over the colder surface and stirs the chill up through a deep layer: advection fog, tens to hundreds of meters deep. Sea fog on a cold coast, or fog over melting snow.',
  stratus: 'A strong wind stirs the chilled air so high that the cloud lifts off the surface: a low gray deck of stratus, not fog.',
  steam: 'Water much warmer than the air evaporates into air too cold to hold the vapor, and it condenses at once, like breath on a cold morning: steam fog.',
};

export const fogMakerFigure = figure(['steam'], (_ctx, t) => {
  const [W, H, Y] = [400, 216, 182];
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  // Hills and trees to lose in the fog: how deep it is shows in what it hides.
  const hill = (y0: number, rise: number, w: number, fill: string) => svg('path', { d: `${smooth(along(-4, 292, (x) => y0 - rise * Math.sin(x / w) - rise * 0.4 * Math.sin(x / (w * 0.37)), 12))}L292,${Y}L-4,${Y}Z`, fill });
  const tree = (x: number, tall: number) => svg('path', { d: `M${x},${Y - tall}l${tall * 0.2},${tall * 0.42}h${-tall * 0.09}l${tall * 0.18},${tall * 0.42}h${-tall * 0.22}v${tall * 0.16}h${-tall * 0.14}v${-tall * 0.16}h${-tall * 0.22}l${tall * 0.18},${-tall * 0.42}h${-tall * 0.09}Z`, fill: '#4b3f70' });
  f.svg.append(bands(W, Y), hill(112, 14, 58, '#b3a5d2'), hill(142, 9, 41, '#8877b2'), ...([[150, 44], [172, 58], [193, 40], [246, 52], [268, 36]] as const).map(([x, tall]) => tree(x, tall)), g);
  let surfaceC = 4;
  let airC = 10;
  let wind = 0;
  let water = 0;
  let sawChill = false;
  const tOf = (c: number) => 156 - ((c + 16) / 36) * 126;
  const paint = () => {
    const kind = fogKind(surfaceC, airC, wind, water === 1);
    if (kind === 'advection') sawChill = true;
    const freezing = kind !== 'none' && kind !== 'steam' && surfaceC < 0;
    const parts: SVGElement[] = [];
    const veil = (y0: number, y1: number, strong: number) => {
      const b = blend([0, 0, 0, 1], [[0, '#ffffff', 0], [0.25, '#fbf6fa', strong], [1, '#e9e0ee', 1]]);
      parts.push(b.node, svg('path', { d: `${smooth(along(-4, 292, (x) => y0 + Math.sin(x / 23) * Math.min(5, (y1 - y0) / 5), 12))}L292,${y1}L-4,${y1}Z`, fill: b.fill }));
    };
    if (kind === 'shallow') veil(Y - 26, Y, 0.95);
    if (kind === 'advection') veil(Y - 116, Y, 0.92);
    if (kind === 'stratus') parts.push(sheetCloud(along(-6, 292, (x) => 74 - 5 * Math.abs(Math.sin(x / 21)), 7), along(-6, 292, () => 116), 0.6));
    if (kind === 'steam') for (let i = 0; i < 8; i++) {
      const tall = 76 + ((i * 29) % 34);
      const curl = Array.from({ length: 9 }, (_, k): Pt => [20 + i * 35 + Math.sin(k * 0.95 + i) * (3 + k) + k * wind * 0.35, Y + 2 - (k * tall) / 8]);
      const thin = blend([0, 1, 0, 0], [[0, '#ffffff', 0.98], [0.6, '#fdf8fb', 0.8], [1, '#ffffff', 0]]);
      parts.push(thin.node, svg('path', { d: smooth([...curl.map(([x, y], k) => [x - 8 + k * 0.6, y] as const), ...curl.map(([x, y], k) => [x + 8 - k * 0.6, y] as const).reverse()], true), fill: thin.fill }));
    }
    const name = kind === 'none' ? 'no fog' : freezing ? `freezing ${kind === 'stratus' ? 'stratus' : 'fog'}` : kind === 'stratus' ? 'stratus, not fog' : kind === 'steam' ? 'steam fog' : 'fog';
    const dew = airC - 1;
    redraw(g,
      ...parts,
      svg('rect', { x: 0, y: Y, width: W, height: H - Y, fill: water ? SEA.deep : COL.ground }),
      LOOK.cream(12, Y + 22, `${water ? 'water' : 'ground'} ${deg(surfaceC)}`, { as: 'title' }),
      LOOK.ink(12, 24, name, { as: 'title' }),
      wind ? gust(12, 44, 40 + wind * 2.4, 44, INK.ink, 5 + wind / 14) : LOOK.soft(12, 46, 'still air'),
      ...(wind ? [LOOK.ink(48 + wind * 2.4 + 14, 48, `${wind} km/h`)] : []),
      // The three temperatures on one scale.
      svg('rect', { x: 292, y: 0, width: 108, height: Y, fill: '#ffffff', opacity: 0.55 }), line(308, tOf(20), 308, tOf(-16), INK.ink, 1.3),
      ...[-10, 0, 10, 20].map((c) => line(304, tOf(c), 308, tOf(c), INK.ink, 1.1)),
      ...(() => {
        const marks = [{ y: tOf(airC) - 2, c: airC, s: 'air', col: LOOK.deep(COL.parcel) }, { y: tOf(dew) + 2, c: dew, s: 'dew point', col: LOOK.deep(COL.dew) }, { y: tOf(surfaceC), c: surfaceC, s: 'surface', col: LOOK.deep(COL.blue) }];
        // Words keep apart; each has a line to its place on the scale.
        const sorted = [...marks].sort((a, b) => a.y - b.y).map((m) => ({ ...m, at: m.y }));
        for (let i = 1; i < 3; i++) sorted[i].at = Math.max(sorted[i].at, sorted[i - 1].at + 30);
        const over = Math.max(0, sorted[2].at + 20 - Y);
        for (let i = 2, floor = Y - 20; i >= 0; i--, floor -= 30) if (over) sorted[i].at = Math.min(sorted[i].at, floor);
        const under = Math.max(0, 14 - sorted[0].at);
        return sorted.flatMap((m) => [line(309, tOf(m.c), 324, m.at + under, m.col, 1.2), svg('circle', { cx: 308, cy: tOf(m.c), r: 4, fill: m.col, stroke: '#ffffff', 'stroke-width': 1.2 }), LOOK.ink(327, m.at + under + 1, m.s, { color: m.col }), LOOK.ink(327, m.at + under + 15, deg(m.c), { color: m.col })]);
      })(),
    );
    let say = FOG_SAY[kind];
    if (kind === 'none') {
      if (!water && surfaceC - airC >= 8) say = 'Ground much warmer than the air. Over water this would steam, but dry ground has no water to give it.';
      else if (water && surfaceC - airC >= 8) say = 'The water steams, but the wind tears the steam away as fast as it forms.';
      else say = `The surface is no colder than the air’s dew point, ${deg(dew)}, so nothing chills the air to saturation: no fog.`;
    }
    if (freezing) say += ' Below freezing: its droplets stay liquid until they touch something, and coat it in rime.';
    f.readout.textContent = say;
    if (t.goal === 'steam' && sawChill && kind === 'steam') t.done();
  };
  const surfaceS = slider('Surface temperature', -10, 20, 1, surfaceC, deg, (v) => { surfaceC = v; paint(); }, 'ice');
  const airS = slider('Air temperature', -15, 20, 1, airC, deg, (v) => { airC = v; paint(); }, 'parcel');
  const windS = slider('Wind', 0, 40, 1, wind, (v) => (v === 0 ? 'still' : `${v} km/h`), (v) => { wind = v; paint(); }, 'ink');
  const kind = choices(['Ground', 'Water'], (i) => { water = i; paint(); });
  f.controls.append(el('div.fig-guess', {}, kind.node), surfaceS.node, airS.node, windS.node);
  kind.pick(0);
  paint();
  return f.node;
});

// ---- Rime and frost ------------------------------------------------------------------------------
// What the reader should work out: which one is on the fence, from its shape.
// Rime grows on one side, toward the wind; hoar frost grows all round.

export const rimeDiagram: FigureFactory = () => {
  const [W, H, FOOT] = [400, 296, 212];
  const d = LOOK.still(W, H, ['#d5d3e4', '#ece3ea']);
  const night = blend([0, 0, 0, 1], [[0, LOOK.dusk[0]], [1, '#4b3a72']]);
  const wood = blend([0, 0, 1, 0], [[0, '#6b4f55'], [0.6, '#8f6a5f'], [1, '#c09077']]);
  const [A, B, HALF] = [136, 300, 9];
  const post = (x: number) => svg('path', { d: `M${x - HALF},${FOOT}V52Q${x},44 ${x + HALF},52V${FOOT}Z`, fill: wood.fill });
  const feathers = Array.from({ length: 17 }, (_, i) => {
    const y = 56 + i * 9.2;
    const long = 34 + ((i * 7) % 5) * 5;
    const rise = ((i * 3) % 5) - 2;
    const barb = [0.35, 0.6, 0.82].map((k) => `M${A - HALF - long * k},${y + rise * k}l-9,-6M${A - HALF - long * k},${y + rise * k}l-9,6`).join('');
    return svg('g', {}, svg('path', { d: `M${A - HALF + 1},${y - 5}Q${A - HALF - long * 0.6},${y - 6} ${A - HALF - long},${y + rise}Q${A - HALF - long * 0.6},${y + 6} ${A - HALF + 1},${y + 5}Z`, fill: '#ffffff', stroke: '#a9b9da', 'stroke-width': 0.9 }), svg('path', { d: barb, stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  });
  const rng = (i: number) => ((i * 9301 + 49297) % 233280) / 233280;
  const drops = Array.from({ length: 26 }, (_, i) => svg('circle', { cx: (8 + rng(i * 17) * 74).toFixed(1), cy: (54 + rng(i * 31 + 5) * 150).toFixed(1), r: 2.6, fill: '#8fa9d8', stroke: '#ffffff', 'stroke-width': 0.8 }));
  const frost = [
    ...Array.from({ length: 9 }, (_, i) => [snow(B - HALF - 8, 62 + i * 17, 9, '#eef5ff', 1.7), snow(B + HALF + 8, 70 + i * 17, 9, '#eef5ff', 1.7)]).flat(),
    ...Array.from({ length: 5 }, (_, i) => snow(B + (i % 2 ? 4 : -4), 66 + i * 32, 7, '#ffffff', 1.5)), snow(B, 40, 10, '#eef5ff', 1.8),
  ];
  d.svg.append(
    night.node, wood.node, svg('rect', { x: 200, y: 0, width: 200, height: H, fill: night.fill }),
    ...([[222, 30], [252, 58], [366, 34], [384, 88], [346, 66], [228, 104]] as const).map(([x, y]) => svg('circle', { cx: x, cy: y, r: 1.4, fill: '#ffffff' })),
    ...drops, ...[78, 124, 170].map((y) => gust(10, y, 76, y, INK.soft, 6)),
    post(A), ...feathers, post(B), ...frost,
    svg('rect', { x: 0, y: FOOT, width: 200, height: 5, fill: '#8a7f9c' }), svg('rect', { x: 200, y: FOOT, width: 200, height: 5, fill: '#241c4c' }),
    LOOK.ink(12, 28, 'fog blown by the wind'), LOOK.cream(388, 20, 'clear, still night', { anchor: 'end' }),
    LOOK.ink(100, 240, 'Rime', { as: 'title', anchor: 'middle' }), LOOK.ink(100, 258, 'fog droplets freeze', { anchor: 'middle' }), LOOK.ink(100, 273, 'where they hit: feathers', { anchor: 'middle' }), LOOK.ink(100, 288, 'grow toward the wind', { anchor: 'middle' }),
    LOOK.cream(300, 240, 'Hoar frost', { as: 'title', anchor: 'middle' }), LOOK.cream(300, 258, 'vapor turns straight', { anchor: 'middle' }), LOOK.cream(300, 273, 'to ice: crystals', { anchor: 'middle' }), LOOK.cream(300, 288, 'on every side', { anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- Through a warm layer ------------------------------------------------------------------
// What the reader should work out: what lands depends on two layers, whether
// the warm one melts the flake through, and whether the cold one under it is
// deep enough to freeze the drop again.

const FALL_GUESSES = ['Snow: it is below freezing at the ground', 'Rain that freezes on whatever it touches', 'Ordinary rain'] as const;

const FALL_SAY: Record<Fall, string> = {
  snow: 'No air above freezing anywhere: the snow falls as snow all the way down.',
  'wet snow': 'The warm layer only softens the flakes, and with no cold layer below they land as wet, heavy snow.',
  rain: 'The snow melts in the warm layer and, with nothing below freezing under it, lands as rain.',
  sleet: 'The drops freeze again on the way down, into little pellets of clear ice that bounce off the ground: sleet, or ice pellets.',
  'freezing rain': 'The snow melts to rain in the warm layer, then falls through cold air too shallow to freeze it. The drops land supercooled and freeze the moment they touch a road, a wire or a branch: freezing rain, the glaze of an ice storm.',
};

export const iceLayersFigure = figure(['pellets'], (ctx, t) => {
  const [W, H, FLOOR, PX] = [400, 272, 236, 322];
  const f = LOOK.frame(W, H, 5);
  const metric = ctx.save.units === 'metric';
  const a = axes(LOOK, {
    x: 50, y: 28, w: 216, h: FLOOR - 28,
    across: { from: -11, to: 9, marks: [[-10, '−10°'], [-5, '−5°'], [0, '0°'], [5, '5°']] },
    up: { from: 0, to: 3000, marks: metric ? [[1000, '1 km'], [2000, '2 km'], [3000, '3 km']] : [[914.4, '3k ft'], [1828.8, '6k ft'], [2743.2, '9k ft']], name: 'temperature, °C, by height' },
  });
  const Y = a.Y;
  const under = svg('g');
  const g = svg('g');
  f.svg.append(bands(W, FLOOR), under, ...a.ground, g);
  let warm = 4;
  let cold = 400;
  const drop = (y: number, color: string) => svg('path', { d: `M${PX},${y - 10}q8,10 0,15q-8,-5 0,-15Z`, fill: color, stroke: INK.ink, 'stroke-width': 1 });
  const soft = (y: number, melt: number) => [svg('ellipse', { cx: PX, cy: y, rx: 7 + 4 * melt, ry: 6 + 2 * melt, fill: '#8fb8ea', opacity: 0.35 + melt * 0.5 }), snow(PX, y, 9 - melt * 3, LOOK.deep(COL.ice), 1.8)];
  const paint = () => {
    // Up from the ground: cold air, the warm nose, and colder again to the cloud.
    const nose = cold + 600;
    const prof: Pt[] = [...(cold >= 50 ? [[-4, 0], [Math.min(0, warm), cold]] as Pt[] : [[warm, 0]] as Pt[]), [warm, nose], [warm - 4, nose + 600], [Math.max(-11, warm - 4 - 0.0065 * (2400 - nose)), Math.min(3000, nose + 600 + (warm + 7) / 0.0065)]];
    const fall = fallThrough(warm, cold);
    const melt = meltShare(warm);
    const back = nose + 600 * (warm / 4);
    const asking = q.asking();
    const mid = Y(nose);
    const [red, blue] = [LOOK.deep(COL.warm), LOOK.deep(COL.blue)];
    redraw(under,
      warm > 0 ? svg('rect', { x: 50, y: Y(back), width: W - 50, height: Y(cold) - Y(back), fill: COL.warm, opacity: 0.22 }) : null,
      cold >= 50 ? svg('rect', { x: 50, y: Y(cold), width: W - 50, height: FLOOR - Y(cold), fill: COL.cold, opacity: 0.45 }) : null,
    );
    const low = (mid + 12 + FLOOR - 24) / 2;
    redraw(g,
      line(a.X(0), 28, a.X(0), FLOOR, INK.ink, 1.3, { 'stroke-dasharray': '5 4' }), LOOK.ink(a.X(0) + 5, 42, 'freezing'),
      warm > 0 ? a.between([[0, cold], [0, back]], [...(cold >= 50 ? [] : [[warm, 0]] as Pt[]), ...(cold >= 50 ? [[0, cold]] as Pt[] : []), [warm, nose], [0, back]], COL.warm, 0.6) : null,
      a.curve(prof, COL.env, 2.5),
      LOOK.ink(56, mid + 4, warm > 0 ? `up to ${deg(warm)}` : 'never above', { color: warm > 0 ? red : blue }), LOOK.ink(56, mid - 11, warm > 0 ? 'warm layer,' : '', { color: red }), ...(warm > 0 ? [] : [LOOK.ink(56, mid + 19, 'freezing', { color: blue })]),
      cold >= 50 ? LOOK.ink(a.X(0) + 6, FLOOR - 7, `cold, ${height(cold, ctx.save.units)}`, { color: blue }) : null,
      line(PX, 40, PX, FLOOR - 26, INK.soft, 1.1, { 'stroke-dasharray': '2 4' }),
      snow(PX, 42, 10, LOOK.deep(COL.ice), 1.9), LOOK.ink(390, 24, 'snow falls', { anchor: 'end' }),
      ...(melt >= 1 ? [drop(mid + 2, COL.rain)] : melt > 0 ? soft(mid, melt) : [snow(PX, mid, 10, LOOK.deep(COL.ice), 1.9)]),
      ...(asking ? [LOOK.ink(PX, FLOOR - 8, '?', { as: 'figure', anchor: 'middle' })] : [
        LOOK.ink(PX + 14, mid + 4, melt >= 1 ? 'melted' : melt > 0 ? 'softened' : '', { color: red }),
        ...(cold >= 300 && fall === 'sleet' ? [svg('circle', { cx: PX, cy: low, r: 5.5, fill: '#b7d3f5', stroke: INK.ink, 'stroke-width': 1 })] : []),
        ...(fall === 'snow' || fall === 'wet snow' ? (fall === 'wet snow' ? soft(FLOOR - 13, melt) : [snow(PX, FLOOR - 13, 10, LOOK.deep(COL.ice), 1.9)])
          : fall === 'sleet' ? [-15, 0, 14].map((o, i) => svg('circle', { cx: PX + o, cy: FLOOR - (i === 1 ? 13 : 6), r: 5.5, fill: '#f4f9ff', stroke: LOOK.deep(COL.ice), 'stroke-width': 1.8 }))
            : [drop(FLOOR - 12, COL.rain)]),
      ]),
      svg('rect', { x: 278, y: FLOOR, width: 122, height: H - FLOOR, fill: COL.ground }),
      ...(!asking && fall === 'freezing rain' ? [svg('rect', { x: 278, y: FLOOR - 3, width: 122, height: 5, fill: '#cfe6ff', stroke: '#ffffff', 'stroke-width': 1 })] : []),
      asking ? null : LOOK.cream(339, FLOOR + 22, fall, { as: 'title', anchor: 'middle', color: NIGHT.ice }),
    );
    if (asking) {
      f.readout.textContent = `Snow falls from a cloud 3 km up. On the way down it meets a warm layer up to ${deg(4)}, then cold air ${height(400, ctx.save.units)} deep at the ground, at ${deg(-4)}. What lands?`;
      return;
    }
    const said = q.picked() < 0 || fall !== 'freezing rain' ? '' : q.mark() ? 'As you guessed. ' : 'Not what you guessed. ';
    f.readout.textContent = said + FALL_SAY[fall];
    if (t.goal === 'pellets' && fall === 'sleet') t.done();
  };
  const warmS = slider('Warmest air aloft', -3, 6, 0.5, warm, deg, (v) => { warm = v; paint(); }, 'parcel');
  const coldS = slider('Freezing layer at the ground', 0, 1500, 50, cold, (v) => (v === 0 ? 'none' : height(v, ctx.save.units)), (v) => { cold = v; paint(); }, 'ice');
  const q = ask(t, f.controls, { goal: 'pellets', options: FALL_GUESSES, right: 1, button: 'Let it fall', sliders: [warmS, coldS], go: () => paint() });
  q.begin();
  paint();
  return f.node;
});
