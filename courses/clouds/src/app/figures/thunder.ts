// What a storm does besides rain: how its ice and soft hail sort electric
// charge, the seconds between the flash and the thunder, and the pouches that
// hang under its anvil.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { strikeKm } from '../../core/sky';
import { span } from '../../../../../models/diagram-art/src/type';
import { redraw } from './draw';
import { COL, animate, figure, slider, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, blend, heap } from './look';
import { anvil, bolt, dusklight, earth, gust, rainfall } from './storm-art';

// ---- Where a storm keeps its charge -----------------------------------------

export const chargeDiagram: FigureFactory = () => {
  const [W, H, GROUND] = [400, 296, 240];
  const d = LOOK.still(W, H, LOOK.dusk);
  const sign = (x: number, y: number, plus: boolean) => svg('g', {},
    svg('circle', { cx: x, cy: y, r: 7.5, fill: plus ? COL.red : COL.blue, stroke: '#ffffff', 'stroke-width': 1.4 }),
    line(x - 3.6, y, x + 3.6, y, '#ffffff', 2), ...(plus ? [line(x, y - 3.6, x, y + 3.6, '#ffffff', 2)] : []));
  d.svg.append(
    ...dusklight(W, GROUND),
    rainfall(138, 176, 196, GROUND, { color: NIGHT.rain }),
    heap(156, 196, 134, 42, 6), anvil(156, 58, 66, 344, 40, 30),
    earth(W, GROUND, H),
    gust(128, 190, 128, 82, NIGHT.parcel, 6, INK.ink),
    ...[[100, 66], [142, 64], [184, 63], [226, 64], [268, 64], [308, 63]].map(([x, y]) => sign(x, y, true)),
    ...[[150, 128], [178, 122], [156, 154], [184, 148], [166, 176]].map(([x, y]) => sign(x, y, false)),
    ...[[120, 0], [154, 0], [188, 0]].map(([x]) => sign(x, GROUND + 12, true)),
    bolt([[166, 190], [154, 206], [168, 212], [156, GROUND]]),
    bolt([[318, 66], [330, 112], [318, 134], [336, 178], [326, 200], [334, GROUND]], true, 2.6),
    LOOK.cream(12, 24, 'light ice crystals, +, are swept up into the anvil', { color: '#ffc3b5' }),
    ...LOOK.tag([194, 134], [216, 128], 'soft hail, −', ['heavier, stays in', 'the cold middle'], { dusk: true, color: NIGHT.ice }),
    LOOK.pale(12, 122, 'they collide'), LOOK.pale(12, 137, 'and trade'), LOOK.pale(12, 152, 'charge'),
    LOOK.cream(306, 206, 'a bolt from', { anchor: 'end' }), LOOK.cream(306, 221, 'the anvil', { anchor: 'end' }),
    span(156, GROUND + 28, 334, GROUND + 28, INK.cream),
    LOOK.cream(245, GROUND + 46, 'can land 10 to 15 km from the rain', { anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- Flash, then bang -------------------------------------------------------
// What the reader should work out: light arrives at once and sound takes about
// three seconds a kilometer, so the count gives the distance.

export const flashFigure = figure(['strike'], (ctx, t) => {
  const [W, H, GROUND, YOU, KM] = [400, 236, 190, 26, 17];
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  let km = 6;
  let since = -1; // seconds since the flash, in the story; -1 when idle
  let heard = false;
  const SPEED = 4; // the figure runs four times faster than real time
  const SOUND = 0.343; // km a second
  const xOf = (k: number) => YOU + k * KM;
  const sky = svg('g');
  const g = svg('g');
  const id = 'flash-air';
  f.svg.append(...dusklight(W, GROUND), svg('clipPath', { id }, svg('rect', { x: 0, y: 0, width: W, height: GROUND })), sky, earth(W, GROUND, H), g);
  for (let k = 0; k <= 20; k += 1) f.svg.append(line(xOf(k), GROUND, xOf(k), GROUND + (k % 5 ? 4 : 8), INK.pale, 1.2));
  for (const k of [5, 10, 15, 20]) f.svg.append(LOOK.pale(xOf(k), GROUND + 22, `${k} km`, { anchor: k === 20 ? 'end' : 'middle' }));
  f.svg.append(LOOK.cream(12, GROUND + 22, 'you'));
  /** The storm, drawn again only when it moves. */
  const place = () => {
    const x = xOf(km);
    redraw(sky, rainfall(x - 12, x + 12, 126, GROUND, { color: NIGHT.rain, step: 6, opacity: 0.6 }), heap(x, 126, 66, 22, 6), anvil(x, 60, x - 38, x + 58, 18, 15));
  };
  const paint = () => {
    const sx = xOf(km);
    // The count stands on the side the storm is not.
    const [tx, anchor] = sx < 215 ? [388, 'end'] as const : [12, 'start'] as const;
    const parts: SVGElement[] = [];
    const count = since < 0 ? 0 : heard ? Math.round(km / SOUND) : since;
    if (since >= 0 && since < 1.2) parts.push(bolt([[sx, 126], [sx - 8, 146], [sx + 3, 152], [sx - 6, GROUND]], true, 3), svg('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffffff', opacity: Math.max(0, 0.34 - since * 0.28) }));
    if (since >= 0 && !heard) {
      const r = since * SOUND * KM;
      parts.push(svg('g', { 'clip-path': `url(#${id})`, fill: 'none', stroke: INK.cream },
        ...[0, 6, 12, 18].map((back, i) => (r > back ? svg('circle', { cx: sx, cy: GROUND, r: r - back, 'stroke-width': i ? 1.2 : 2.8, opacity: 0.95 / (1 + i) }) : svg('g')))));
    }
    // The watcher, with a ring when the sound arrives.
    parts.push(svg('circle', { cx: YOU, cy: GROUND - 19, r: 4.4, fill: INK.cream }), svg('path', { d: `M${YOU - 5},${GROUND} L${YOU - 4},${GROUND - 13} H${YOU + 4} L${YOU + 5},${GROUND}Z`, fill: INK.cream }));
    if (heard) parts.push(...[12, 19].map((r) => svg('circle', { cx: YOU, cy: GROUND - 16, r, fill: 'none', stroke: NIGHT.sun, 'stroke-width': 2 })));
    parts.push(
      LOOK.cream(tx, 40, `${Math.floor(count)} s`, { as: 'figure', anchor }),
      LOOK.pale(tx, 58, since < 0 ? 'since the flash' : heard ? 'from flash to thunder' : 'counting, 4 times real speed', { anchor }),
      LOOK.cream(Math.min(326, Math.max(76, sx + 6)), 46, `storm ${km} km away`, { anchor: 'middle', edge: LOOK.dusk[0] }),
    );
    redraw(g, ...parts);
  };
  animate(f.node, ctx, (dt) => {
    if (since < 0 || heard) return;
    since += dt * SPEED;
    const arrive = km / SOUND;
    if (since >= arrive) {
      heard = true;
      f.node.classList.add('shake');
      setTimeout(() => f.node.classList.remove('shake'), 400);
      const s = Math.round(arrive);
      f.readout.textContent = `Boom: ${s} seconds. Sound covers a kilometer in about three, so the strike was about ${strikeKm(s).toFixed(1)} km away.` +
        (s <= 30 ? ' Within 30 seconds: get inside, and stay 30 minutes after the last thunder.' : ' Far enough for now, but storms move quickly.');
      if (t.goal === 'strike') t.done();
    } else f.readout.textContent = `Light came at once. The thunder is on its way, and it is ${(km - since * SOUND).toFixed(1)} km from you.`;
    paint();
  });
  const strike = document.createElement('button');
  strike.type = 'button';
  strike.className = 'btn btn-small';
  strike.textContent = 'Strike';
  strike.addEventListener('click', () => { since = 0; heard = false; paint(); });
  const START = 'Set the storm’s distance, then make it strike. Light arrives at once; the thunder takes its time. (Four times real speed.)';
  f.controls.append(slider('Storm distance', 1, 20, 1, km, (v) => `${v} km`, (v) => { km = v; since = -1; heard = false; f.readout.textContent = START; place(); paint(); }, 'ink').node, strike);
  f.readout.textContent = START;
  place();
  paint();
  return f.node;
});

// ---- Mammatus ---------------------------------------------------------------
// What the reader should see: convection upside down. The more cold air sinks
// out of the anvil's flat base, the deeper the pouches hang.

export const mammaFigure = figure(['pouches'], (_ctx, t) => {
  const [W, H, BASE] = [400, 226, 70];
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  // Late light from the right, low under the anvil.
  const glow = blend([0, 0, 0, 1], [[0, '#c97a8c', 0], [1, '#f3a878', 0.75]]);
  const sheet = blend([0, 0, 0, 1], [[0, '#55467f'], [1, '#8a6c9f']]);
  const back = blend([0.72, 0.98, 0.34, 0.02], [[0, '#e0a9a8'], [0.4, '#b186ae'], [1, '#7d6398']]);
  const front = blend([0.72, 0.98, 0.34, 0.02], [[0, '#fff0dc'], [0.24, '#f9cbb4'], [0.55, '#c391b0'], [1, '#8a6c9f']]);
  const g = svg('g');
  f.svg.append(glow.node, sheet.node, back.node, front.node, svg('rect', { x: 0, y: 40, width: W, height: H - 40, fill: glow.fill }), g);
  const row = (n: number, off: number, r: number, drop: number, fill: string) => Array.from({ length: n }, (_, i) => {
    const s = 1 + 0.2 * Math.sin(i * 2.4 + off);
    const x = off + (i * W) / (n - 1.4);
    const deep = 5 + drop * s;
    // A bag: straight-sided where it leaves the sheet, round at the bottom.
    return svg('path', { d: `M${x - r * 1.15},${BASE - 5} C${x - r * 0.86},${BASE} ${x - r * s},${BASE + deep * 0.2} ${x - r * s},${BASE + deep * 0.5} C${x - r * s},${BASE + deep * 1.12} ${x + r * s},${BASE + deep * 1.12} ${x + r * s},${BASE + deep * 0.5} C${x + r * s},${BASE + deep * 0.2} ${x + r * 0.86},${BASE} ${x + r * 1.15},${BASE - 5}Z`, fill });
  });
  const paint = (sink: number) => {
    const drop = sink * 74;
    redraw(g,
      ...row(10, -16, 24, drop * 0.72, back.fill),
      svg('rect', { x: 0, y: 0, width: W, height: BASE, fill: sheet.fill }),
      ...row(8, 8, 25, drop, front.fill),
      ...(sink >= 0.2 ? [0, 2, 4, 6].map((i) => gust(8 + (i * W) / 6.6, BASE - 26, 8 + (i * W) / 6.6, BASE + 2 + drop * 0.7, COL.ice, 3 + sink * 3, INK.cream)) : []),
      LOOK.cream(12, 24, 'the anvil: ice and droplets'),
      LOOK.cream(12, H - 30, sink < 0.3 ? 'a flat base' : 'cold, cloudy air sinks in pouches', { edge: '#5a3a66' }),
      LOOK.cream(12, H - 13, 'dry, clear air below', { as: 'note', edge: '#5a3a66' }),
    );
    f.readout.textContent = sink < 0.3
      ? 'The underside of an anvil, smooth while little is happening.'
      : 'Mammatus: cold, cloudy air sinks into the dry air below. Its ice evaporates and keeps it cold, so it goes on sinking: a cumulus upside down. It looks ominous, but it does not mean a tornado.';
    if (t.goal === 'pouches' && sink >= 0.6) t.done();
  };
  f.controls.append(slider('Sinking air', 0, 1, 0.01, 0.1, (v) => (v < 0.3 ? 'little' : v < 0.6 ? 'some' : 'a lot'), paint, 'ice').node);
  paint(0.1);
  return f.node;
});
