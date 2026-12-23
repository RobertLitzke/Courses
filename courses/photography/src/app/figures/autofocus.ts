// Figures about autofocus: where the camera looks (the focus area, and its
// habit of taking the nearest thing with detail in it), and when it looks
// (focus once and lock, or keep focusing on a bird that is coming closer).

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { P950, apertureLabel, blurCircle, depthOfField, fromEquivalent, widestAperture } from '../../core/camera';
import { shoot, settingsLine } from '../../core/shot';
import { BRAMBLE, WREN_HEAD, place, standFor, type Placed } from '../../core/stage';
import { stagePictures } from '../stage/pictures';
import { stageRenderer, type Picture } from '../stage/render';
import { COL, choices, distance, figure, frame, slider } from './kit';
import { CARD, LOOK } from './look';
import { print } from './print';
import { rule } from './strips';

const W = 760;
const H = Math.round((W * P950.sensor.h) / P950.sensor.w);

/** A focus area, in frame widths from the frame's middle (y up): centre and half-size. */
interface Box { x: number; y: number; hw: number; hh: number }

const MODES = ['Wide area', 'Centre', 'Spot', 'Manual'] as const;
type Mode = (typeof MODES)[number];

/** What the camera finds in each area when it cannot look at the pictures (no canvas: tests). */
const FALLBACK: Record<Mode, string> = { 'Wide area': 'twigs', Centre: 'twigs', Spot: 'wren', Manual: '' };

/** Each picture's alpha, read once, so the camera can tell where a plane has something in it. */
const alphaCache = new WeakMap<Picture, { w: number; h: number; a: Uint8ClampedArray } | null>();
function alphaOf(pic: Picture): { w: number; h: number; a: Uint8ClampedArray } | null {
  if (alphaCache.has(pic)) return alphaCache.get(pic)!;
  let out: { w: number; h: number; a: Uint8ClampedArray } | null = null;
  try {
    const w = 256;
    const h = Math.max(1, Math.round((w * (pic instanceof HTMLImageElement ? pic.naturalHeight / pic.naturalWidth : pic.height / pic.width))));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (g) {
      g.drawImage(pic, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      const a = new Uint8ClampedArray(w * h);
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
      out = { w, h, a };
    }
  } catch {
    out = null;
  }
  alphaCache.set(pic, out);
  return out;
}

/** The share of `box` where this placed plane has something solid. */
function coverage(p: Placed, pic: Picture | undefined, box: Box): number | null {
  if (p.plane.backdrop) return 1;
  const alpha = pic ? alphaOf(pic) : null;
  if (!alpha) return null;
  let hit = 0;
  const N = 28;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = box.x - box.hw + ((i + 0.5) / N) * 2 * box.hw;
    const y = box.y - box.hh + ((j + 0.5) / N) * 2 * box.hh;
    let u = (x - p.left) / (p.right - p.left);
    const v = (p.top - y) / (p.top - p.bottom);
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    if (p.plane.tile) {
      const k = (u * p.plane.width) / p.plane.tile;
      const whole = Math.floor(k);
      u = k - whole;
      if (whole % 2) u = 1 - u; // mirrored repeat
    }
    const px = Math.min(alpha.w - 1, Math.floor(u * alpha.w));
    const py = Math.min(alpha.h - 1, Math.floor(v * alpha.h));
    if (alpha.a[py * alpha.w + px] > 128) hit++;
  }
  return hit / (N * N);
}

/**
 * The reader should be able to work out why a big focus area takes the canes
 * and what gets past them. Under the picture is the same scene from the side:
 * what stands where, and the thin band that comes out sharp.
 *
 * The wren in the bramble at 2000 mm, wide open. The camera focuses on the
 * nearest thing with detail inside its focus area: in the wide area and the
 * centre box that is the canes in front, so the wren goes soft. A spot on the
 * wren's head finds the wren; manual focus lets the reader do it by hand.
 */
export const afAreaFigure = figure(['wren'], (ctx, t) => {
  const units = ctx.save.units;
  const stage = BRAMBLE;
  const canvas = el('canvas.shot', { width: W, height: H, role: 'img', 'aria-label': 'A wren in a bramble behind bare canes' }) as HTMLCanvasElement;
  const overlay = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'af-overlay', 'aria-hidden': 'true' }) as SVGSVGElement;
  overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const og = svg('g');
  overlay.append(og);
  const holder = el('div.af-holder', {}, canvas, overlay);
  holder.style.position = 'relative';
  const { node, caption, strip } = print(holder, { strip: 88 });
  const f = frame({ drawing: node, lines: 3 });
  const { ink, soft } = LOOK;
  f.node.classList.add('shot-body');
  const renderer = stageRenderer(canvas);
  let pictures: ReadonlyMap<string, Picture> = new Map();
  let planes = stage.planes;

  const eqFocal = 2000;
  const focal = fromEquivalent(P950, eqFocal);
  const n = widestAperture(P950, focal);
  const stand = standFor(stage, focal);
  const fw = (stand * P950.sensor.w) / focal; // the frame's width at the wren, metres
  const head = { x: WREN_HEAD.x / fw, y: WREN_HEAD.y / fw };
  const BOXES: Record<Exclude<Mode, 'Manual'>, Box> = {
    'Wide area': { x: 0, y: 0, hw: 0.42, hh: 0.3 },
    Centre: { x: 0, y: 0, hw: 0.2, hh: 0.16 },
    Spot: { x: head.x, y: head.y, hw: 0.03, hh: 0.03 },
  };

  let mode: Mode = 'Wide area';
  let manual = stand - 1.5;
  let frameId = 0;
  let latest: Placed[] = [];

  const paint = () => {
    const probe = place({ ...stage, planes }, { focal, n, stand, focusAt: stand });
    let found = '';
    let focusAt = manual;
    if (mode !== 'Manual') {
      const box = BOXES[mode];
      const nearestFirst = [...probe].reverse();
      for (const p of nearestFirst) {
        const c = coverage(p, pictures.get(p.plane.id), box);
        if (c === null) { found = FALLBACK[mode]; break; }
        if (c > 0.01) { found = p.plane.id; break; }
      }
      const hit = probe.find((p) => p.plane.id === found);
      focusAt = hit ? hit.distance : stand;
    }
    const placed = place({ ...stage, planes }, { focal, n, stand, focusAt });
    latest = placed;
    if (!frameId) frameId = requestAnimationFrame(() => { frameId = 0; renderer.draw(latest, pictures); });
    const blurOf = (id: string) => placed.find((p) => p.plane.id === id)?.blur ?? 0;
    const wrenSharp = blurOf('wren') < 0.004;
    const twigsSoft = blurOf('twigs') > 0.01;

    // The focus area, as the camera's screen draws it.
    const toPx = (b: Box) => ({ x: W / 2 + (b.x - b.hw) * W, y: H / 2 - (b.y + b.hh) * W, w: 2 * b.hw * W, h: 2 * b.hh * W });
    const box = mode === 'Manual' ? null : toPx(BOXES[mode]);
    redraw(og, ...(box ? [['rgba(16,20,28,0.6)', 7], [found === 'wren' ? '#93d6a0' : '#ffffff', 4]].map(([stroke, w]) => svg('rect', { x: box.x, y: box.y, width: box.w, height: box.h, fill: 'none', stroke, 'stroke-width': w, rx: 4 })) : []));

    const dof = depthOfField(P950, focal, n, focusAt);
    // From the side: 62 units to a meter, three meters either way of the wren.
    const x = (m: number) => Math.min(392, Math.max(8, 200 + (m - stand) * 62));
    const [x1, x2] = [x(dof.near), x(dof.far)];
    const lx = Math.min(330, Math.max(70, (x1 + x2) / 2));
    redraw(
      strip,
      rule(8, 62, 392, 62, COL.ink, 1, 0.5),
      svg('rect', { x: x1, y: 20, width: Math.max(3, x2 - x1), height: 42, fill: COL.focus, opacity: 0.34 }),
      rule(x1, 20, x1, 62, CARD.focus, 1.4), rule(x2, 20, x2, 62, CARD.focus, 1.4),
      ink(lx, 14, `sharp: ${distance(dof.far - dof.near, units)} deep`, { anchor: 'middle', color: CARD.focus }),
      svg('path', { d: 'M99 62C104 50 101 38 110 26M106 62C111 52 113 44 121 36M102 48l-6 -5M107 34l6 -3', fill: 'none', stroke: '#7a4f45', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      svg('path', { d: 'M193 56c-6 -1 -9 -5 -8 -10l-5 -1l5 -3c2 -4 8 -4 9 1c4 0 8 0 11 -8l3 1c0 9 -5 18 -15 20Z', fill: '#7c5a3e' }), rule(193, 55, 192, 62, '#7c5a3e', 1.4), rule(197, 55, 197, 62, '#7c5a3e', 1.4),
      svg('path', { d: 'M276 62c-3 -14 4 -26 9 -24c2 -8 12 -8 14 0c8 0 9 14 6 24Z', fill: '#4f7046' }),
      soft(106, 80, 'canes', { anchor: 'middle' }), soft(196, 80, `wren, ${distance(stand, units)}`, { anchor: 'middle', color: LOOK.color.ink }), soft(291, 80, 'bramble', { anchor: 'middle' }),
      soft(8, 80, '← you'),
    );
    caption.textContent = `${settingsLine(shoot({ subjectAt: stand, near: stand, far: null, ev: 10 }, { eqFocal, aperture: n, focusAt }))} · focused at ${distance(focusAt, units)}`;
    const what = mode === 'Manual' ? `Focused by hand at ${distance(focusAt, units)}` : `The camera found ${found === 'wren' ? 'the wren' : found === 'twigs' ? 'the canes in front' : found === 'bramble' ? 'the bramble behind' : 'the woods'} and focused there`;
    f.readout.textContent = `${what}, ${distance(stand - focusAt, units).replace('-', '')} ${focusAt < stand ? 'in front of' : 'behind'} the wren; the sharp band is ${distance(dof.far - dof.near, units)} deep at ${apertureLabel(n)}. ` +
      (wrenSharp ? 'The wren is sharp.' : 'The wren is soft.');
    if (Math.abs(focusAt - stand) < 0.02) f.readout.textContent = `${what}. The sharp band is ${distance(dof.far - dof.near, units)} deep at ${apertureLabel(n)}: the wren is sharp${twigsSoft ? ' and the canes in front go soft' : ''}.`;
    if (t.goal === 'wren' && wrenSharp && twigsSoft) t.done();
  };

  const focusSlider = slider('Focus', { min: stand - 3, max: stand + 3, step: 0.01, value: manual, show: (v) => distance(v, units), onInput: (v) => { manual = v; paint(); }, color: 'focus' });
  const pick = choices(MODES.map((m) => m), (i) => {
    mode = MODES[i];
    focusSlider.node.style.display = mode === 'Manual' ? '' : 'none';
    paint();
  });
  f.controls.append(el('div.fig-row', {}, pick.node), focusSlider.node);
  pick.pick(0);
  t.waitFor(stagePictures(stage).then((got) => { pictures = got.pictures; planes = got.planes; paint(); }));
  paint();
  return f.node;
});

/**
 * The reader should be able to work out why focus set once is good for one
 * frame of a burst. A heron flies straight in, from 60 m to about 20 m in three
 * seconds, shot at 1000 mm wide open. In single autofocus the sharp band stays
 * where it was at the first half-press and the heron leaves it; in continuous
 * the band follows, a little behind. Under the chart is the burst itself, each
 * frame as full and as soft as it would be (a wingspan of 1.8 m).
 */
export const trackingFigure = figure(['continuous'], (ctx, t) => {
  const units = ctx.save.units;
  const f = LOOK.frame(400, 312, 3);
  const { ink, soft } = LOOK;
  const eqFocal = 1000;
  const focal = fromEquivalent(P950, eqFocal);
  const n = widestAperture(P950, focal);
  const START = 60;
  const SPEED = 13; // m/s, a heron's flight
  const SECONDS = 3;
  const FRAMES = 10;
  const LAG = 0.04; // seconds continuous AF runs behind
  let mode = 0; // 0 single, 1 continuous
  let touched = false;

  const a = axes(LOOK, {
    x: 52, y: 32, w: 334, h: 148,
    across: { from: 0, to: SECONDS, marks: [[0, '0 s'], [1, '1 s'], [2, '2 s'], [3, '3 s']] },
    up: { from: 14, to: 66, marks: [20, 40, 60].map((m) => [m, distance(m, units)] as const), name: 'how far off the heron is' },
  });
  const g = svg('g');
  f.svg.append(...a.ground, svg('defs', {}, ...Array.from({ length: FRAMES }, (_, i) => svg('filter', { id: `af-soft-${i}`, x: '-60%', y: '-60%', width: '220%', height: '220%' }, svg('feGaussianBlur', { stdDeviation: 0 })))), g);
  const blurs = [...f.svg.querySelectorAll('feGaussianBlur')];
  const bird = (s: number) => START - SPEED * s;
  const focusAt = (s: number) => (mode === 0 ? START : bird(Math.max(0, s - LAG)));

  const paint = () => {
    const shots = Array.from({ length: FRAMES }, (_, i) => {
      const s = (i / (FRAMES - 1)) * SECONDS;
      const d = depthOfField(P950, focal, n, focusAt(s));
      return { s, sharp: bird(s) >= d.near && bird(s) <= d.far };
    });
    const band = Array.from({ length: 31 }, (_, i) => {
      const s = (i / 30) * SECONDS;
      return { s, ...depthOfField(P950, focal, n, focusAt(s)) };
    });
    const sharp = shots.filter((q) => q.sharp).length;
    const wide = 33.4;
    shots.forEach((q, i) => {
      // The blur disc in the frame, at the thumbnail's size; a disc's Gaussian is a quarter of its width.
      const disc = blurCircle(focal, n, focusAt(q.s), bird(q.s)) / P950.sensor.w;
      blurs[i].setAttribute('stdDeviation', ((disc * wide) / 4).toFixed(2));
    });
    redraw(
      g,
      a.between(band.map((b) => [b.s, Math.min(66, b.far)]), band.map((b) => [b.s, b.near]), COL.focus, 0.32),
      a.curve(band.map((b) => [b.s, focusAt(b.s)]), CARD.focus, 1.4, '4 3'),
      a.curve([[0, bird(0)], [SECONDS, bird(SECONDS)]], COL.subject, 2.4),
      ...shots.map((q) => (q.sharp ? a.dot(q.s, bird(q.s), COL.focus, 5.6)
        : svg('circle', { cx: a.X(q.s), cy: a.Y(bird(q.s)), r: 4.6, fill: LOOK.paper[0], stroke: COL.time, 'stroke-width': 2.4 }))),
      ink(382, mode === 0 ? a.Y(60) + 24 : 48, mode === 0 ? 'the sharp band stays here' : 'the sharp band follows', { anchor: 'end', color: CARD.focus }),
      ink(a.X(1.35), a.Y(bird(1.5)) + 26, 'the heron', { anchor: 'end' }),
      ink(52, 222, 'the ten frames'), soft(386, 222, `${sharp} sharp`, { anchor: 'end', color: sharp >= 8 ? CARD.focus : CARD.time }),
      ...shots.flatMap((q, i) => {
        const x = 52 + i * wide;
        return [
          svg('svg', { x: x + 0.7, y: 230, width: wide - 1.4, height: 46, viewBox: `${-wide / 2 + 0.7} -23 ${wide - 1.4} 46` },
            svg('rect', { x: -30, y: -30, width: 60, height: 60, fill: '#a9bccb' }),
            svg('g', { filter: `url(#af-soft-${i})` }, incoming(14 * (START / bird(q.s))))),
          svg('rect', { x: x + 0.7, y: 230, width: wide - 1.4, height: 46, fill: 'none', stroke: '#fafaf9', 'stroke-width': 1.6 }),
          q.sharp ? svg('path', { d: `M${x + wide / 2 - 5} 287l4 4l7 -8`, fill: 'none', stroke: CARD.focus, 'stroke-width': 2.4 })
            : svg('path', { d: `M${x + wide / 2 - 4} 284l8 8m0 -8l-8 8`, fill: 'none', stroke: CARD.time, 'stroke-width': 2 }),
        ];
      }),
      soft(52, 306, 'left to right, as it comes in'),
    );
    f.readout.textContent = (mode === 0
      ? `Single autofocus focused once, at ${distance(START, units)}, and stayed there. `
      : 'Continuous autofocus keeps refocusing as the heron comes, a moment behind it. ') +
      `Sharp frames: ${sharp} of ${FRAMES}.`;
    if (t.goal === 'continuous' && touched && sharp >= 8) t.done();
  };

  const pick = choices(['Single (AF-S)', 'Continuous (AF-C)'], (i) => { mode = i; touched = touched || i === 1; paint(); });
  f.controls.append(el('div.fig-row', {}, pick.node));
  pick.pick(0);
  paint();
  return f.node;
});

/** A heron flying straight at you, its wings `half` either side. */
const incoming = (half: number): SVGElement => svg('path', {
  d: 'M0 -2C-3 -5 -6 -8 -10 -7C-15 -6 -19 -2 -24 3C-18 1 -14 1 -11 3C-7 5 -4 5 -2.5 4L-1 9H1L2.5 4C4 5 7 5 11 3C14 1 18 1 24 3C19 -2 15 -6 10 -7C6 -8 3 -5 0 -2Z',
  transform: `scale(${(half / 24).toFixed(3)})`, fill: '#2b3542',
});
