// Lessons D4 and D5 of the Deep Earth branch: waves traced through a round
// Earth, on the dark ground where the deep Earth is drawn, and the layers they
// found, to scale.

import { svg } from 'didactics/dom';
import { line, polyline, redraw, type P } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { arrivals, fan, R_EARTH, shadow, type EarthModel } from './rays';
import { COL, figure, slider } from './kit';
import { LOOK } from './look';

const W = 400;
const deg = (d: number) => (d * Math.PI) / 180;

/** The inside of the Earth on the dark ground, darkest where it is coolest. */
const INSIDE = { mantle: '#5b3f45', core: '#823a24', inner: '#c2743a', edge: '#dfae86' } as const;
/** What each path and arrival is drawn in. */
const RAY = { mantle: '#8fcbe6', core: '#ffb070', inner: LOOK.lit(COL.rose), s: LOOK.lit(COL.old), arrive: '#9fd99a', none: LOOK.lit(COL.bad) } as const;

// What it is for: working out from a shadow on the far side that the Earth has
// a core, and how large. D5 puts a smaller, faster core inside it and sees
// waves land in the shadow.
function rayFigure(goal: 'shadow' | 'lehmann') {
  return figure([goal], (_ctx, t) => {
    const H = 292;
    const f = LOOK.frame(W, H, 4, LOOK.dusk);
    const g = svg('g');
    f.svg.append(g);
    const inner = goal === 'lehmann';
    f.svg.setAttribute('aria-label', `Paths of earthquake waves from a quake at the top of the Earth, through its right half, bending as they go deeper. Outside the surface an arc shows where waves arrive and a dashed arc where none do.${inner ? ' An inner core you can add sends some of them into the shadow.' : ' A core you can add bends or stops them and leaves a shadow.'}`);
    const m: EarthModel = { core: inner ? 3480 : 0, coreSpeed: 8, inner: 0, innerSpeed: 11.1, wave: 'P' };
    const [cx, cy, R] = [132, 151, 118];
    const k = R / R_EARTH;
    const at = (r: number, th: number): P => [cx + Math.sin(th) * r * k, cy - Math.cos(th) * r * k];
    const arc = (a: number, b: number, out: number): P[] => {
      const n = Math.max(1, Math.round(b - a));
      return Array.from({ length: n + 1 }, (_, i) => at(R_EARTH * out, deg(a + ((b - a) * i) / n)));
    };
    const say = (x: number, y: number, text: string, color?: string, anchor?: 'start' | 'middle' | 'end') => LOOK.cream(x, y, text, { ...(color ? { color } : {}), anchor });
    const paint = () => {
      const rays = fan(m, 240, 20);
      const { bins, fromInner } = arrivals(rays);
      // The last few degrees get too few of these rays to count: S waves never come out there, and P waves do.
      const seen = shadow(bins);
      const sh: [number, number] | null = !seen || seen[1] < 171 ? seen : m.wave === 'S' ? [seen[0], 180] : seen[0] > 150 ? null : seen;
      const dark = (d: number) => !!sh && d >= sh[0] && d < sh[1];
      const innerIn = fromInner.slice(110, 141).reduce((a, b) => a + b, 0);
      const parts: SVGElement[] = [svg('circle', { cx, cy, r: R, fill: INSIDE.mantle, stroke: INSIDE.edge, 'stroke-width': 1.3 })];
      if (m.core > 0) parts.push(svg('circle', { cx, cy, r: m.core * k, fill: INSIDE.core }));
      if (m.inner > 0) parts.push(svg('circle', { cx, cy, r: m.inner * k, fill: INSIDE.inner }));
      // Every sixth ray, colored by where it went.
      rays.forEach((ray, i) => {
        if (i % 6 !== 3) return;
        const color = ray.inner ? RAY.inner : ray.core ? RAY.core : m.wave === 'S' ? RAY.s : RAY.mantle;
        parts.push(polyline(ray.path.map(([r, th]) => at(r, th)), color, ray.inner ? 1.5 : 1.1, { opacity: ray.lands === null ? 0.55 : 0.9 }));
      });
      // The surface from 0° to 180°: where waves arrive.
      for (let d = 0; d < 180; d++) if (bins[d] || (d > 150 && !dark(d) && m.wave === 'P')) parts.push(polyline(arc(d, d + 1, 1.045), fromInner[d] && inner ? RAY.inner : RAY.arrive, 4));
      if (sh) {
        const to = Math.min(180, sh[1]);
        parts.push(polyline(arc(sh[0], to, 1.045), RAY.none, 2, { 'stroke-dasharray': '3 4' }));
        const mid = (sh[0] + to) / 2;
        const side = mid > 150 ? mid : Math.min(mid, 122);
        const [x, y] = at(R_EARTH * 1.13, deg(side));
        // Beside the arc, or under the drawing's side when the shadow is near the far point.
        const [tx, ty] = mid > 150 ? [Math.max(x + 16, 196), 268] : [x + 12, y + 1];
        parts.push(say(tx, ty, 'shadow', RAY.none), LOOK.pale(tx, ty + 14, `${sh[0]}° to ${to}°`));
      }
      for (const d of [45, 90, 135, 180]) {
        if (sh && Math.abs(d - (sh[0] + Math.min(180, sh[1])) / 2) < 16) continue;
        const [x, y] = at(R_EARTH * 1.1, deg(d));
        parts.push(d === 180 ? LOOK.pale(x - 8, y + 3, '180°', { anchor: 'end' }) : LOOK.pale(x + 3, y + 6, `${d}°`));
      }
      parts.push(svg('circle', { cx, cy: cy - R, r: 5, fill: LOOK.color.cream }), say(cx - 9, cy - R - 8, 'quake', undefined, 'end'));
      if (m.core > 0) parts.push(say(cx - (m.core * k) / 2 - 8, cy + (m.core > 1400 ? 4 : m.core * k + 16), m.core > 2300 ? 'core' : '', undefined, 'middle'));
      parts.push(say(cx - 14, cy - (R + Math.max(m.core * k, 30)) / 2 + 12, m.core * k > 88 ? '' : 'mantle', undefined, 'end'));
      parts.push(LOOK.pale(284, 20, `${m.wave} waves`));
      ([
        [m.wave === 'S' ? RAY.s : RAY.mantle, 'mantle only'],
        ...(m.wave === 'S' ? [] : [[RAY.core, inner ? 'liquid core' : 'into the core'] as const]),
        ...(inner ? [[RAY.inner, 'inner core'] as const] : []),
      ] as const).forEach(([color, text], i) => parts.push(line(284, 32 + i * 16, 300, 32 + i * 16, color, 2.6), LOOK.pale(306, 36 + i * 16, text)));
      parts.push(line(284, 266, 300, 266, RAY.arrive, 4), LOOK.pale(306, 270, 'waves arrive'), line(284, 281, 300, 281, RAY.none, 2, { 'stroke-dasharray': '3 4' }), LOOK.pale(306, 285, 'none arrive'));
      redraw(g, ...parts);
      const where = sh ? `No direct ${m.wave} waves arrive from ${sh[0]}° to ${Math.min(180, sh[1])}° away.` : `${m.wave} waves arrive everywhere around the Earth.`;
      if (!inner) {
        const good = m.wave === 'P' && sh && sh[0] >= 98 && sh[0] <= 106 && m.coreSpeed < 13;
        f.readout.textContent = m.core === 0
          ? `No core: speed only rises with depth, so every ray curves gently back up and ${m.wave} waves arrive all around the Earth.`
          : m.wave === 'S'
            ? `S waves can’t travel through liquid. Every S wave that reaches the core stops there. ${where}`
            : `${where} ${good ? 'That is the shadow Gutenberg mapped, from about 104° (here 100°) to 143°.' : m.coreSpeed >= 13.7 ? 'A core faster than the mantle above it bends waves outward instead.' : ''}`;
        if (good && t.goal === 'shadow') t.done();
      } else {
        f.readout.textContent = m.inner === 0
          ? `A liquid core alone leaves the shadow empty. ${where}`
          : `${innerIn ? `${innerIn} of these rays speed up in the inner core and land inside the old shadow, between 110° and 140°, as Lehmann’s faint waves did.` : 'The inner core is too small to bend any waves into the shadow.'} ${where}`;
        if (innerIn > 0 && m.inner >= 900 && t.goal === 'lehmann') t.done();
      }
    };
    const sliders = inner
      ? [slider('Inner core radius', 0, 2500, 20, 0, (v) => `${v.toLocaleString('en-US')} km`, (v) => { m.inner = v; paint(); }, 'rose')]
      : [
        slider('Core radius', 0, 5000, 20, 0, (v) => `${v.toLocaleString('en-US')} km`, (v) => { m.core = v; paint(); }, 'heat'),
        slider('P speed in the core', 5, 16, 0.1, 8, (v) => `${v.toFixed(1)} km/s`, (v) => { m.coreSpeed = v; paint(); }, 'pressure'),
      ];
    f.controls.append(...sliders.map((s) => s.node));
    if (!inner) f.controls.append(segmented([{ value: 'P', label: 'P waves' }, { value: 'S', label: 'S waves' }] as const, 'P', (v) => { m.wave = v; paint(); }));
    paint();
    return f.node;
  });
}

export const raysFigure = rayFigure('shadow');
export const innerFigure = rayFigure('lehmann');

/** The layers, to scale, with the depth of each boundary on a ruler and what each is made of. */
export const earthStill = () => {
  const { node, svg: s } = LOOK.still(W, 292, LOOK.dusk);
  const [cx, cy, R] = [14, 142, 128];
  const k = R / R_EARTH;
  const half = (r: number, fill: string) => svg('path', { d: `M${cx},${cy - r * k}A${r * k},${r * k} 0 0 1 ${cx},${cy + r * k}Z`, fill });
  const on = (r: number, a: number): [number, number] => [cx + r * k * Math.cos(deg(a)), cy + r * k * Math.sin(deg(a))];
  s.append(
    half(6371, INSIDE.mantle), half(3480, INSIDE.core), half(1220, INSIDE.inner),
    svg('path', { d: `M${cx},${cy - R}A${R},${R} 0 0 1 ${cx},${cy + R}`, fill: 'none', stroke: INSIDE.edge, 'stroke-width': 2 }),
    // The ruler: straight down from the surface to the center.
    line(cx, cy, cx + R, cy, LOOK.color.cream, 1.3),
    ...[[6371, ''], [3480, '2,890'], [1220, '5,150']].flatMap(([r, text]) => {
      const x = cx + (r as number) * k;
      return [line(x, cy - 5, x, cy + 5, LOOK.color.cream, 1.6), ...(text ? [LOOK.cream(x + 4, cy + 17, text as string, { edge: LOOK.dusk[0] })] : [])];
    }),
    LOOK.pale(cx, cy + R + 16, 'depths in km; center at 6,371'),
    ...LOOK.tag(on(6371, -58), [196, 32], 'Crust', ['solid rock, 5 to 70 km thick'], { dusk: true }),
    ...LOOK.tag(on(4900, -28), [196, 88], 'Mantle', ['to 2,890 km', 'solid rock, creeping slowly'], { dusk: true }),
    ...LOOK.tag(on(2500, 40), [196, 166], 'Outer core', ['to 5,150 km', 'liquid iron and nickel'], { dusk: true }),
    ...LOOK.tag(on(700, 60), [196, 236], 'Inner core', ['to the center, over 5,000 °C', 'solid iron and nickel'], { dusk: true }),
  );
  s.setAttribute('aria-label', 'A half section of the Earth to scale: a thin crust, a mantle to 2,890 km, a liquid outer core to 5,150 km and a solid inner core at the center.');
  return { node };
};
