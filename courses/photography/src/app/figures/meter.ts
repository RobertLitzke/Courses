// Figures about measuring light: what the camera's meter does with a scene
// (it makes whatever it sees average out to mid-grey), the histogram that
// shows where an exposure put the picture's tones, and the shooting modes,
// which decide which dial the camera turns when the light changes.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { ISO_STEPS, P950, SHUTTER_STEPS, apertureLabel, exposureValue, fromEquivalent, shutterLabel, widestAperture } from '../../core/camera';
import { shoot } from '../../core/shot';
import { lightOf, histogram, METER_GREY, type Light } from '../photo/stats';
import { PHOTOS } from '../picture';
import { COL, apertureSlider, choices, figure, isoSlider, seconds, shutterSlider, slider, type Options } from './kit';
import { CARD, LOOK, tone } from './look';
import { noPhoto, shotFrame } from './shot';
import { gray, pointer, rule } from './strips';

/** The nearest shutter time the camera offers. */
const nearestShutter = (t: number) => SHUTTER_STEPS.reduce((a, b) => (Math.abs(Math.log(b / t)) < Math.abs(Math.log(a / t)) ? b : a));

/** Linear light as a screen shows it, which is how a histogram is laid out. */
const srgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

const stopsLabel = (s: number) => (Math.abs(s) < 0.05 ? '±0' : `${s > 0 ? '+' : '−'}${Math.abs(s).toFixed(1)}`);

/**
 * The meter, on a real photo. The camera measures the scene's average
 * brightness and sets the exposure that makes that average mid-grey: right
 * for a meadow, two stops dark for snow, a silhouette for a bird against the
 * sky. Exposure compensation tells it how far off its grey you want the
 * scene, and the histogram under the picture shows where the tones landed,
 * with anything pushed past white counted as clipped.
 */
export const meterFigure = figure<Options>(['right'], (_ctx, t, options) => {
  const photo = PHOTOS.find((p) => p.id === (options?.photo ?? 'snow-scene-01'));
  if (!photo?.scene) return noPhoto('snow').node;
  const scene = photo.scene;

  const f = shotFrame(photo, 4, 104);
  const g = f.view.strip;
  const { soft } = LOOK;

  let comp = 0;
  let light: Light | null = null;
  let touched = false;

  const paint = () => {
    const base = shoot(scene, { eqFocal: scene.eqFocal ?? 200 });
    // The meter makes the average mid-grey: this many stops from the photo as it was taken.
    const meter = light ? Math.log2(METER_GREY / Math.max(1e-4, light.mean)) : 0;
    const stops = meter + comp;
    const shutter = nearestShutter(base.shutter * 2 ** stops);
    const shot = { ...base, shutter, render: { ...base.render, exposure: 2 ** stops } };

    let clipped = 0;
    if (light) {
      const h = histogram(light, 2 ** stops, 50);
      clipped = h.clipped;
      const top = Math.max(...h.counts) || 1;
      // The strip: how many pixels came out at each gray, over the grays themselves.
      const [x0, w, base] = [14, 372, 58];
      const x = (v: number) => x0 + w * v;
      const mean = x(srgb(Math.min(1, light.mean * 2 ** stops)));
      const mid = x(srgb(METER_GREY));
      redraw(
        g,
        svg('rect', { x: x0, y: 8, width: w, height: base - 8, fill: '#ffffff', opacity: 0.4 }),
        ...h.counts.map((c, i) => svg('rect', {
          x: (x(i / 50) + 0.4).toFixed(1), y: (base - (48 * c) / top).toFixed(1), width: w / 50 - 0.8, height: ((48 * c) / top).toFixed(1),
          fill: i === h.counts.length - 1 && clipped > 0.005 ? COL.time : COL.ink, opacity: i === h.counts.length - 1 && clipped > 0.005 ? 1 : 0.72,
        })),
        ...Array.from({ length: 50 }, (_, i) => svg('rect', { x: x(i / 50).toFixed(1), y: base + 1, width: w / 50 + 0.3, height: 11, fill: gray(((i + 0.5) / 50) ** 2.2) })),
        svg('rect', { x: x0, y: base + 1, width: w, height: 11, fill: 'none', stroke: COL.ink, opacity: 0.4 }),
        rule(mid, 6, mid, base + 12, CARD.light, 1.5, 1, '4 3'),
        soft(mid, 100, 'mid-gray', { anchor: 'middle', color: CARD.light }),
        pointer(mean, base + 13, COL.ink, -1),
        soft(mean < mid - 1 || mean > 296 ? mean - 9 : mean + 9, 84, 'the average', { anchor: mean < mid - 1 || mean > 296 ? 'end' : 'start', color: LOOK.color.ink }),
        soft(x0, 100, 'black'),
        soft(x0 + w, 100, clipped > 0.005 ? `${(clipped * 100).toFixed(0)}% clipped` : 'white', { anchor: 'end', ...(clipped > 0.005 ? { color: CARD.time } : {}) }),
      );
    }

    // The photo as its photographer exposed it is stops = 0.
    const off = stops;
    const say = `The meter makes the scene's average mid-gray: here that is ${stopsLabel(meter)} stops. With ${stopsLabel(comp)} compensation, ` +
      (Math.abs(off) <= 0.5 ? 'right: whites are white, and the histogram reaches the right edge without piling up.'
        : off < 0 ? `${Math.abs(off).toFixed(1)} stops dark: the histogram stops short of the right edge, and white has gone gray.`
          : `${off.toFixed(1)} stops bright: ${(clipped * 100).toFixed(0)}% of the picture is pure white, and its detail is gone.`);
    f.paint(shot, say);
    f.view.caption.textContent += ` · ${stopsLabel(comp)} EV`;
    if (t.goal === 'right' && touched && Math.abs(off) <= 0.5) t.done();
  };

  f.controls.append(
    slider('Exposure compensation', { min: -3, max: 3, step: 1 / 3, value: 0, show: (v) => `${stopsLabel(v)} stops`, onInput: (v) => { comp = v; touched = true; paint(); }, color: 'light' }).node,
  );
  t.waitFor(f.view.ready.then((loaded) => { light = lightOf(loaded); paint(); }));
  paint();
  return f.node;
}, { options: (o) => (o?.photo === undefined || PHOTOS.some((p) => p.id === o.photo && p.scene) ? [] : [`no photo "${String(o?.photo)}"`]) });

const MODES = ['P', 'A', 'S', 'M'] as const;
type Mode = (typeof MODES)[number];
const MODE_SAYS: Record<Mode, string> = {
  P: 'Program: the camera picks aperture and shutter both.',
  A: 'Aperture priority: you pick the aperture, the camera picks the shutter.',
  S: 'Shutter priority: you pick the shutter, the camera picks the aperture.',
  M: 'Manual: you pick both, and the ISO; the camera only tells you if it agrees.',
};

/** What a mode settles on for a light, with auto ISO from 100 to 1600 where the camera sets it. */
function settle(mode: Mode, ev: number, set: { n: number; shutter: number; iso: number }, widest: number) {
  const needT = (N: number, iso: number) => (N * N) / 2 ** (ev + Math.log2(iso / 100));
  let { n: N, shutter: T } = set;
  let iso = 100;
  if (mode === 'P') {
    N = widest;
    T = 1 / 500;
    iso = Math.min(1600, Math.max(100, 100 * 2 ** (Math.log2((N * N) / T) - ev)));
    T = needT(N, iso);
  } else if (mode === 'A') {
    T = needT(N, iso);
    if (T > 1 / 125) { iso = Math.min(1600, 100 * (T * 125)); T = needT(N, iso); }
  } else if (mode === 'S') {
    N = Math.min(8, Math.max(widest, Math.sqrt(T * 2 ** ev)));
    const need = Math.log2((N * N) / T) - ev; // stops the aperture could not make up
    if (need > 0.05) iso = Math.min(1600, 100 * 2 ** need);
  } else {
    iso = set.iso;
  }
  return { N, T: nearestShutter(T), iso: ISO_STEPS.reduce((a, b) => (Math.abs(Math.log(b / iso)) < Math.abs(Math.log(a / iso)) ? b : a)), exact: iso };
}

/** Turns of a dial, −130° to 130°, for a setting between its two ends, a stop taking the same turn everywhere. */
const turn = (v: number, lo: number, hi: number) => -130 + (260 * Math.log(v / lo)) / Math.log(hi / lo);

/** The light each mode's dials start from: thin cloud. */
const START = 13;

/**
 * The reader should be able to work out who turns which dial when the light
 * changes. A cloud comes over (the light slider): in A the camera lengthens
 * the shutter, in S it opens the aperture (until it can open no wider, and
 * then the ISO climbs), in M nothing moves and the picture goes dark. A
 * shaded sweep shows how far each dial has turned since thin cloud, and the
 * card at the foot is how a mid-gray would come out.
 */
export const modesFigure = figure(['follow'], (_ctx, t) => {
  const f = LOOK.frame(400, 212, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const widest = widestAperture(P950, fromEquivalent(P950, 1000));

  let mode: Mode = 'A';
  let ev = START;
  let n = 6.3;
  let shutterSet = 1 / 500;
  let isoSet = 400;
  const seen = new Set<number>();

  const dial = (x: number, key: 'aperture' | 'time' | 'sensor', name: string, value: string, mine: boolean, at: number, was: number) => {
    const y = 62;
    const p = (deg: number, r: number) => [x + r * Math.sin((deg * Math.PI) / 180), y - r * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ');
    const moved = Math.abs(at - was) > 1.5;
    const [a, b] = at < was ? [at, was] : [was, at];
    return [
      svg('circle', { cx: x, cy: y, r: 46, fill: '#ffffff', opacity: mine ? 0.75 : 0.35 }),
      ...Array.from({ length: 21 }, (_, i) => svg('path', { d: `M${p(-130 + i * 13, 46)}L${p(-130 + i * 13, i % 5 ? 41 : 38)}`, stroke: COL.ink, 'stroke-width': 1, opacity: 0.45 })),
      moved && svg('path', { d: `M${x} ${y}L${p(a, 37)}A37 37 0 ${b - a > 180 ? 1 : 0} 1 ${p(b, 37)}Z`, fill: COL[key], opacity: 0.22 }),
      moved && svg('path', { d: `M${p(was, 27)}L${p(was, 45)}`, stroke: CARD[key], 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }),
      svg('circle', { cx: x, cy: y, r: 27, fill: mine ? COL[key] : LOOK.paper[1], stroke: CARD[key], 'stroke-width': 1.5 }),
      svg('path', { d: `M${p(at - 9, 28)}L${p(at, 44)}L${p(at + 9, 28)}Z`, fill: CARD[key] }),
      ink(x, y + 4.5, value, { anchor: 'middle', color: mine ? '#ffffff' : CARD[key] }),
      ink(x, 127, name, { anchor: 'middle', color: CARD[key] }),
      soft(x, 143, mine ? 'you set it' : moved ? 'camera turned it' : 'camera sets it', { anchor: 'middle' }),
    ];
  };

  const paint = () => {
    const now = settle(mode, ev, { n, shutter: shutterSet, iso: isoSet }, widest);
    const was = settle(mode, START, { n, shutter: shutterSet, iso: isoSet }, widest);
    const off = ev - exposureValue(now.N, now.T, now.exact); // + bright
    const right = Math.abs(off) < 0.4;
    redraw(
      g,
      ...dial(74, 'aperture', 'aperture', apertureLabel(now.N), mode === 'A' || mode === 'M', turn(now.N, 2.8, 8), turn(was.N, 2.8, 8)),
      ...dial(200, 'time', 'shutter', shutterLabel(now.T), mode === 'S' || mode === 'M', turn(now.T, 1 / 4000, 1 / 15), turn(was.T, 1 / 4000, 1 / 15)),
      ...dial(326, 'sensor', 'ISO', String(now.iso), mode === 'M', turn(now.iso, 100, 6400), turn(was.iso, 100, 6400)),
      svg('rect', { x: 28, y: 158, width: 344, height: 42, rx: 3, fill: tone(off), stroke: '#fafaf9', 'stroke-width': 3 }),
      LOOK.ink(200, 184, right ? 'exposed right' : `${Math.abs(off).toFixed(1)} stops ${off > 0 ? 'bright' : 'dark'}`, { anchor: 'middle', as: 'title', color: off > 0.9 ? COL.ink : '#ffffff', edge: off > 0.9 ? 'rgba(255,255,255,0.5)' : 'rgba(20,20,22,0.6)' }),
    );
    f.svg.setAttribute('aria-label', `Mode ${mode}: ${apertureLabel(now.N)}, ${seconds(now.T)}, ISO ${now.iso}; ${right ? 'exposed right' : `${Math.abs(off).toFixed(1)} stops ${off > 0 ? 'bright' : 'dark'}`}.`);
    f.readout.textContent = `${MODE_SAYS[mode]} ${ev >= 14 ? 'Full sun.' : ev >= 12 ? 'Thin cloud.' : ev >= 10 ? 'Heavy cloud.' : 'Dusk.'} ` +
      (mode === 'M' && !right ? 'In manual the light changed and nothing followed it.' : '');
    seen.add(Math.round(ev));
    if (t.goal === 'follow' && mode !== 'P' && seen.size >= 3) t.done();
  };

  const aSlider = apertureSlider(n, (v) => { n = v; paint(); });
  const sSlider = shutterSlider(shutterSet, (v) => { shutterSet = v; paint(); });
  const iSlider = isoSlider(isoSet, (v) => { isoSet = v; paint(); });
  const show = () => {
    aSlider.node.style.display = mode === 'A' || mode === 'M' ? '' : 'none';
    sSlider.node.style.display = mode === 'S' || mode === 'M' ? '' : 'none';
    iSlider.node.style.display = mode === 'M' ? '' : 'none';
  };
  const pick = choices(MODES.map((m) => `${m}`), (i) => { mode = MODES[i]; show(); paint(); });
  f.controls.append(
    el('div.fig-row', {}, pick.node),
    slider('The light', { min: 9, max: 15, step: 0.5, value: ev, show: (v) => (v >= 14 ? 'full sun' : v >= 12 ? 'thin cloud' : v >= 10 ? 'heavy cloud' : 'dusk'), onInput: (v) => { ev = v; paint(); }, color: 'light' }).node,
    aSlider.node, sSlider.node, iSlider.node,
  );
  pick.pick(1);
  show();
  paint();
  return f.node;
});
