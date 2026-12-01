// Lesson 4, Halos, sundogs and arcs: the whole sky with the halos that
// tumbling crystals and flat plates make at a chosen Sun height, worked out
// from the crystal geometry in light.ts; one flat plate and its three light
// paths; and a corona against a 22° halo round the Moon.

import { svg } from 'didactics/dom';
import { label, line, polyline, redraw, small, still } from 'didactics/draw';
import type { P } from 'didactics/draw';
import { COL, figure, frame, slider, toggles } from './kit';
import { chaAltitude, czaAltitude, iceIndex, prismMin, sundogAzimuth, waveColour } from './light';

const rad = Math.PI / 180;
const deg = 180 / Math.PI;
const N = iceIndex(550);
const NR = iceIndex(650);
const NB = iceIndex(450);

/** Ice's critical angle: light inside meeting a face more steeply than this, from straight on, cannot leave. */
export const CRITICAL = Math.asin(1 / N) * deg;

/** Where light entering a plate's top face meets a side face, in degrees from straight on (circumzenithal arc), and the same for side in, bottom out (circumhorizontal arc). */
export const czaInside = (h: number) => Math.acos(Math.cos(h * rad) / N) * deg;
export const chaInside = (h: number) => Math.acos(Math.sin(h * rad) / N) * deg;

type V = [number, number, number];
/** A direction in the sky from its height above the horizon and its angle round from the Sun's direction, both in degrees. */
const dir = (alt: number, az: number): V => [Math.cos(alt * rad) * Math.sin(az * rad), Math.cos(alt * rad) * Math.cos(az * rad), Math.sin(alt * rad)];

/** The halos and arcs a sky shows, by name, for the crystals in it and the Sun's height. */
export function halosShown(h: number, tumbling: boolean, plates: boolean): string[] {
  const out: string[] = [];
  if (tumbling) out.push('22° halo', '46° halo');
  if (plates) {
    if (!Number.isNaN(sundogAzimuth(h, N))) out.push('sundogs');
    out.push('parhelic circle');
    if (!Number.isNaN(czaAltitude(h, N))) out.push('circumzenithal arc');
    if (!Number.isNaN(chaAltitude(h, N))) out.push('circumhorizontal arc');
    if (h < 20) out.push('sun pillar');
  }
  return out;
}

export const crystalSkyFigure = figure(['no-arcs', 'no-sundogs'], (_ctx, t) => {
  const f = frame(400, 400, 4);
  const g = svg('g');
  f.svg.append(g);
  let h = 15;
  let wobble = 2;
  let tumbling = true;
  let plates = true;
  const cx = 200;
  const cy = 200;
  const Rp = 180;
  /** The fisheye: the zenith in the middle, the horizon round the edge, the Sun's direction straight down. */
  const proj = (v: V): P | null => {
    const alt = Math.asin(Math.max(-1, Math.min(1, v[2]))) * deg;
    if (alt < 0) return null;
    const az = Math.atan2(v[0], v[1]);
    const r = ((90 - alt) / 90) * Rp;
    return [cx + r * Math.sin(az), cy + r * Math.cos(az)];
  };
  /** A circle of angular radius `a` round the Sun, in pieces above the horizon. */
  const ring = (a: number): P[][] => {
    const s = dir(h, 0);
    const u: V = [1, 0, 0];
    const w: V = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]];
    const runs: P[][] = [[]];
    for (let k = 0; k <= 180; k++) {
      const phi = (k / 180) * 2 * Math.PI;
      const v: V = [0, 1, 2].map((i) => Math.cos(a * rad) * s[i] + Math.sin(a * rad) * (Math.cos(phi) * u[i] + Math.sin(phi) * w[i])) as V;
      const p = proj(v);
      if (p) runs[runs.length - 1].push(p);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    return runs.filter((r) => r.length > 1);
  };
  /** A circle of constant height above the horizon, from azimuth `a0` to `a1` round from the Sun. */
  const level = (alt: number, a0: number, a1: number): P[] => Array.from({ length: 61 }, (_, k) => proj(dir(alt, a0 + ((a1 - a0) * k) / 60))!).filter(Boolean);
  const paint = () => {
    const shown = halosShown(h, tumbling, plates);
    const has = (n: string) => shown.includes(n);
    const sun = proj(dir(h, 0))!;
    const parts: (SVGElement | null)[] = [];
    if (has('46° halo')) for (const r of ring(prismMin(N, 90))) parts.push(polyline(r, '#ffffff', 2.5, { opacity: 0.35 }));
    if (has('22° halo')) {
      for (const r of ring(prismMin(NR))) parts.push(polyline(r, waveColour(640), 2.5, { opacity: 0.7 }));
      for (const r of ring(prismMin(N) + 0.6)) parts.push(polyline(r, '#ffffff', 3, { opacity: 0.75 }));
    }
    if (has('parhelic circle')) parts.push(polyline(level(h, -180, 180), '#ffffff', 1.5, { opacity: 0.5 }));
    if (has('sundogs')) {
      for (const sgn of [-1, 1]) {
        const az = sundogAzimuth(h, N);
        const [pr, pw] = [proj(dir(h, sgn * sundogAzimuth(h, NR)))!, proj(dir(h, sgn * (az + 1.2)))!];
        parts.push(svg('ellipse', { cx: pr[0], cy: pr[1], rx: 4, ry: 4 + wobble * 1.4, fill: waveColour(640), opacity: 0.85 }));
        parts.push(svg('ellipse', { cx: pw[0], cy: pw[1], rx: 5, ry: 4 + wobble * 1.4, fill: '#ffffff', opacity: 0.85 }));
      }
    }
    if (has('circumzenithal arc')) for (const [nm, n] of [[650, NR], [550, N], [450, NB]] as const) parts.push(polyline(level(czaAltitude(h, n), -45, 45), waveColour(nm), 3.2, { opacity: 0.9 }));
    if (has('circumhorizontal arc')) for (const [nm, n] of [[650, NR], [550, N], [450, NB]] as const) parts.push(polyline(level(chaAltitude(h, n), -55, 55), waveColour(nm), 3.2, { opacity: 0.9 }));
    if (has('sun pillar') && wobble > 0.5) {
      const top = proj(dir(Math.min(89, h + wobble * 2), 0))!;
      parts.push(line(sun[0], sun[1], top[0], top[1], '#ffe9c2', 5, { opacity: 0.6, 'stroke-linecap': 'round' }));
    }
    redraw(
      g,
      svg('circle', { cx, cy, r: Rp, fill: '#5b8fcf' }),
      svg('circle', { cx, cy, r: Rp, fill: 'none', stroke: COL.land, 'stroke-width': 6 }),
      ...parts.filter((p): p is SVGElement => !!p),
      svg('circle', { cx: sun[0], cy: sun[1], r: 6, fill: '#fffbe8' }),
      svg('circle', { cx, cy, r: 2, fill: COL.paper }),
      small(cx + 5, cy - 4, 'zenith', { fill: COL.paper }),
      label(cx, 396, 'horizon, toward the Sun', { anchor: 'middle', size: 'small' }),
    );
    const missing: string[] = [];
    if (plates && !has('circumzenithal arc')) missing.push(`No circumzenithal arc: light entering a plate's top meets the side face ${czaInside(h).toFixed(0)}° from straight on, past ice's ${CRITICAL.toFixed(0)}°, and is reflected back inside.`);
    if (plates && !has('circumhorizontal arc') && h > 32) missing.push(`No circumhorizontal arc: light entering a side meets the bottom face ${chaInside(h).toFixed(0)}° from straight on, past ${CRITICAL.toFixed(0)}°.`);
    if (plates && !has('sundogs')) missing.push('No sundogs: with the Sun this high, light cannot leave the far side face.');
    f.readout.textContent = `Sun ${h}° up. ${shown.length ? `Showing: ${shown.join(', ')}.` : 'No crystals, no halos.'} ${missing.join(' ')}`;
    if (t.goal === 'no-arcs' && plates && !has('circumzenithal arc') && !has('circumhorizontal arc')) t.done();
    if (t.goal === 'no-sundogs' && plates && !has('sundogs')) t.done();
  };
  const sw = toggles(['Tumbling crystals', 'Flat plates'], [tumbling, plates], (on) => { [tumbling, plates] = on; paint(); });
  f.controls.append(
    sw.node,
    slider('Sun height', { min: 0, max: 70, step: 1, value: h, show: (v) => `${v}°`, onInput: (v) => { h = v; paint(); }, color: 'sun' }).node,
    slider('Plates rocking', { min: 0, max: 10, step: 0.5, value: wobble, show: (v) => `${v}°`, onInput: (v) => { wobble = v; paint(); }, color: 'ice' }).node,
  );
  paint();
  return f.node;
});

/** One flat plate seen from above and from the side, with its three light paths. */
export function plateStill() {
  const st = still(400, 250);
  const hex = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 3), y + r * Math.sin((k * Math.PI) / 3)].join(',')).join(' ');
  const ice = { fill: COL.ice, 'fill-opacity': 0.35, stroke: COL.water, 'stroke-width': 1.5 };
  st.svg.append(
    small(100, 18, 'From above: a 60° prism', { anchor: 'middle', bold: true }),
    svg('polygon', { points: hex(100, 115, 70), ...ice }),
    polyline([[10, 95], [62, 85], [138, 110], [190, 140]], waveColour(620), 2),
    small(100, 210, 'side faces → sundogs', { anchor: 'middle' }),
    small(300, 18, 'From the side: 90° prisms', { anchor: 'middle', bold: true }),
    svg('rect', { x: 220, y: 95, width: 160, height: 34, ...ice }),
    polyline([[240, 50], [262, 95], [380, 118], [398, 108]], waveColour(470), 2),
    small(300, 80, 'top → side: circumzenithal arc', { anchor: 'middle' }),
    polyline([[398, 150], [380, 112], [310, 129], [290, 175]], waveColour(560), 2),
    small(300, 190, 'side → bottom: circumhorizontal arc', { anchor: 'middle' }),
    small(300, 230, 'Each plate falls flat, so every plate turns the light the same way.', { anchor: 'middle', soft: true }),
  );
  return { node: st.node };
}

/** A corona and a 22° halo round the Moon, at the same scale. */
export function ringsStill() {
  const st = still(400, 260);
  const S = 4.6;
  const moon = (x: number) => svg('circle', { cx: x, cy: 120, r: 0.26 * S * 2, fill: '#fffbe8' });
  const corona = [[3.2, 470], [3.8, 560], [4.4, 650]].map(([a, nm]) => svg('circle', { cx: 100, cy: 120, r: a * S, fill: 'none', stroke: waveColour(nm), 'stroke-width': 2, opacity: 0.8 }));
  st.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 260, fill: COL.night }),
    svg('circle', { cx: 100, cy: 120, r: 3 * S, fill: '#e8ecf5', opacity: 0.35 }),
    ...corona,
    moon(100),
    svg('circle', { cx: 290, cy: 120, r: 21.6 * S, fill: 'none', stroke: waveColour(650), 'stroke-width': 2, opacity: 0.7 }),
    svg('circle', { cx: 290, cy: 120, r: 22.4 * S, fill: 'none', stroke: '#e8ecf5', 'stroke-width': 3, opacity: 0.6 }),
    moon(290),
    small(100, 236, 'corona: a few degrees, red outside', { anchor: 'middle', fill: '#e8ecf5' }),
    small(100, 250, 'water droplets', { anchor: 'middle', fill: '#e8ecf5', bold: true }),
    small(290, 236, '22° halo: a spread hand, red inside', { anchor: 'middle', fill: '#e8ecf5' }),
    small(290, 250, 'ice crystals', { anchor: 'middle', fill: '#e8ecf5', bold: true }),
    line(20, 20, 20 + 2 * S, 20, '#e8ecf5', 3),
    small(20 + 2 * S + 6, 24, 'a thumb at arm\'s length, 2°', { fill: '#e8ecf5' }),
  );
  return { node: st.node };
}
