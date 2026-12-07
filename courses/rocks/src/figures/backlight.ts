// Branch P, lesson 205: hunting agates with the low sun. A patch of beach
// gravel seen from where the reader stands, looking up the beach. The reader
// turns the sun round with a dial; light coming from ahead passes through
// the thin edges of the translucent agates and they glow, while opaque stones
// stay dark. With the sun behind, every stone is lit from the front and the
// agates look as dull as the rest. Tapping a stone picks it up.
//
// Glow is a rule of thumb, not optics: brightness = max(0, cos(sun angle))
// for an agate, where 0° is the sun straight ahead, low in the sky.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, redraw } from 'didactics/draw';
import { COL, dial, figure, frame, guessFirst } from './kit';

/** How strongly an agate glows with the sun at `deg` (0 ahead, 180 behind). */
export const glow = (deg: number): number => Math.max(0, Math.cos((deg * Math.PI) / 180));

const W = 400;
const H = 230;
const OTHER = [
  ['basalt', '#3e3c3a'], ['granodiorite', '#a9a39a'], ['greenstone', '#4e6a4a'], ['chert', '#8a4a3a'],
  ['andesite', '#7d7a78'], ['quartzite', '#d6d0c4'], ['greywacke', '#6a6860'], ['jasper', '#9a3a2a'],
] as const;

interface Stone { x: number; y: number; r: number; agate: boolean; name: string; fill: string; taken: boolean }

export const backlightFigure = figure(['find'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const rng = makeRng(205);
  let sun = 180;
  let found = 0;
  const stones: Stone[] = [];
  for (let i = 0; i < 46; i++) {
    const agate = i % 9 === 4;
    const o = OTHER[i % OTHER.length];
    stones.push({
      x: 24 + (i % 10) * 37 + rng() * 14, y: 52 + Math.floor(i / 10) * 32 + rng() * 10, r: 7 + rng() * 6,
      agate, name: agate ? 'agate' : o[0], fill: agate ? '#c98a4a' : o[1], taken: false,
    });
  }

  const paint = () => {
    const k = glow(sun);
    const parts: SVGElement[] = [label(16, 18, `Agates found: ${found} (find three)`, { bold: true })];
    parts.push(svg('rect', { x: 8, y: 34, width: W - 16, height: 176, rx: 8, fill: '#cdbf9e', opacity: 0.5 }));
    for (const s of stones) {
      if (s.taken) {
        parts.push(svg('circle', { cx: s.x, cy: s.y, r: s.r, fill: 'none', stroke: COL.good, 'stroke-width': 2, 'stroke-dasharray': '3 2' }));
        continue;
      }
      const shine = s.agate ? k : 0;
      if (shine > 0.2) parts.push(svg('circle', { cx: s.x, cy: s.y, r: s.r + 4 * shine, fill: COL.light, opacity: 0.35 * shine }));
      const fill = s.agate ? mix('#6f665c', '#f0b45a', shine) : s.fill;
      const c = svg('circle', { cx: s.x, cy: s.y, r: s.r, fill, stroke: COL.ink, 'stroke-width': 0.6, style: 'cursor:pointer', 'data-stone': s.name });
      c.addEventListener('click', () => pick(s));
      parts.push(c);
    }
    parts.push(label(W / 2, 224, 'you, looking up the beach', { size: 'small', soft: true, anchor: 'middle' }));
    redraw(g, ...parts);
  };

  const say = () => {
    const k = glow(sun);
    f.readout.textContent = k > 0.8
      ? 'With the low sun ahead, light passes through the thin edges of the agates and they glow; opaque stones stay dark.'
      : k > 0.3
        ? 'With the sun partly ahead, the agates glow a little. Turn to face it.'
        : 'Lit from in front or the side, every stone shows only its surface, and the agates look as dull as the rest.';
  };

  const pick = (s: Stone) => {
    if (s.agate) {
      s.taken = true;
      found++;
      f.readout.textContent = found >= 3 ? 'Three agates in the bag. A torch on a thin edge at home confirms each one.' : 'An agate: translucent, waxy and glowing at the edge.';
    } else {
      f.readout.textContent = `That one is ${s.name}: opaque, so no light comes through it.`;
    }
    paint();
    if (found >= 3) t.done();
  };

  const sunDial = dial('Sun, seen from you', {
    value: sun, step: 15, labels: ['ahead', 'right', 'behind', 'left'],
    show: (v) => (v === 0 ? 'straight ahead' : v === 180 ? 'behind you' : v < 180 ? `${v}° to the right` : `${360 - v}° to the left`),
    onInput: (v) => { sun = v; paint(); say(); }, color: 'light',
  });
  f.controls.append(sunDial.node);
  paint();
  say();
  guessFirst(t, f, {
    ask: 'The sun is low over the beach. Where should it be to make agates easy to spot?',
    options: ['Ahead of you, shining towards you', 'Behind you, lighting the stones you look at', 'Off to one side'],
    answer: 0,
    why: [
      'Light coming towards you passes through the thin edges of translucent stones, so agates glow among opaque ones.',
      'Light from behind shows only the surfaces, and a dull, frosted agate looks like any other pebble.',
      'Side light helps a little, but the glow is strongest with the sun ahead.',
    ],
    sliders: [sunDial],
    hidden: [sunDial.node],
    after: () => { sunDial.set(0); sun = 0; paint(); say(); },
  });
  return f.node;
});

/** Mix two hex colours, `k` of the way from a to b. */
function mix(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}
