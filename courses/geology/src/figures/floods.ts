// The ice age floods branch, F4: icebergs stranding Montana rocks in the
// Willamette Valley. F1 is in spill.ts, F2 in icedam.ts and missoula.ts, F3 in beds.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { heightRamp, hillshade, loadRelief, mapKey, mapLabels, mapView, reliefFor, rgb, type Relief } from 'didactics/maps';
import { asset } from '../asset';
import { figure, frame, guessFirst, player, slider } from './kit';
import { cellOf, fillLevels } from './mapkit';

const WATER = rgb('#4f8fc0');

// ---- F4: icebergs in the Willamette Valley ------------------------------------------------------

/** The point a share `u` of the way along a path. */
function along(path: [number, number][], u: number): [number, number] {
  const seg = path.slice(1).map((p, k) => Math.hypot(p[0] - path[k][0], (p[1] - path[k][1]) * 1.4));
  let d = u * seg.reduce((a, b) => a + b, 0);
  for (let k = 0; k < seg.length; k++) {
    if (d <= seg[k]) {
      const f = seg[k] ? d / seg[k] : 0;
      return [path[k][0] + (path[k + 1][0] - path[k][0]) * f, path[k][1] + (path[k + 1][1] - path[k][1]) * f];
    }
    d -= seg[k];
  }
  return path[path.length - 1];
}
interface Berg { from: [number, number]; to: [number, number]; draft: number }
/** Bergs afloat along the middle of the valley, each drifting toward somewhere else in it, each with its own draft (m). */
const BERGS: Berg[] = Array.from({ length: 24 }, (_, k) => {
  const a = (k * 0.618) % 1;
  const b = (k * 0.381 + 0.17) % 1;
  // Most drift out toward the valley's sides, west and east in turn; every sixth stays over the middle.
  const to: [number, number] = k % 6 === 5 ? [-123.1 + a * 0.2, 44.95 + b * 0.3] : k % 2 ? [-123.5 + a * 0.12, 44.86 + b * 0.5] : [-122.62 - a * 0.14, 44.86 + b * 0.42];
  return { from: along([[-122.78, 45.3], [-123.02, 44.95]], (k % 8) / 8), to, draft: 15 + ((k * 7) % 30) };
});
/** The map's place names, large enough to read on a phone. */
const bigger = (names: SVGElement[]) => {
  for (const n of names) if (n.tagName === 'text') n.style.fontSize = '13px';
  return names;
};
/** Highest water at Portland during the largest floods, metres above today's sea level. */
export const FLOOD_TOP = 120;

export const bergsFigure = figure(['stranded'], (ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 4 });
  let open = false; // the question stays in the readout until the guess is in
  let pos = 0; // 0..100: water rising to 50, falling after
  let relief: Relief | null = null;
  let view: ReturnType<typeof mapView> | null = null;
  let need: Float32Array | null = null;
  let shade: Float32Array | null = null;
  let ramp: ReturnType<typeof heightRamp> | null = null;
  const marks = svg('g');
  const levelAt = (p: number) => (p <= 50 ? FLOOD_TOP * Math.sin((p / 50) * (Math.PI / 2)) : FLOOD_TOP * Math.cos(((p - 50) / 50) * (Math.PI / 2)));
  /** Where each berg is at `p`, and whether it has run aground; run forward from the start each time, which is cheap. */
  const track = (p: number) => BERGS.map((b, k) => {
    let at: [number, number] = b.from;
    let stuck = false;
    const start = 26 + k * 0.6; // bergs arrive one after another while the water is high
    const depthAt = (q: [number, number], lvl: number) => (relief ? lvl - relief.z[cellOf(relief, q[0], q[1])] : lvl);
    let u = 0;
    for (let s = start; s <= p; s += 1) {
      const lvl = levelAt(s);
      // Ground where it floats if the water has fallen under its keel; otherwise drift on where the water is deep enough.
      if (depthAt(at, lvl) < b.draft) { stuck = true; break; }
      const nu = Math.min(1, u + 1 / 30);
      const next = along([b.from, b.to], nu);
      if (depthAt(next, lvl) >= b.draft) { at = next; u = nu; }
    }
    return { at, stuck, afloat: p >= start, z: relief ? relief.z[cellOf(relief, at[0], at[1])] : 0 };
  });
  const paint = () => {
    const level = levelAt(pos);
    const where = track(pos);
    const aground = where.filter((w) => w.stuck);
    const top = aground.length ? Math.max(...aground.map((w) => w.z)) : 0;
    if (open) f.readout.textContent = pos === 0
      ? 'The Willamette Valley before the flood. Water backing up the Columbia from the narrow gorge at Kalama will flood it. Play the flood.'
      : `${pos >= 100 ? 'The flood has drained away.' : `${pos <= 50 ? 'The water is rising' : 'The water is draining away'}: ${Math.round(level)} m above today’s sea level at Portland.`} ${aground.length} of the ${BERGS.length} icebergs have run aground${aground.length ? `, the highest at about ${Math.round(top)} m, where the water was shallower than the ice was deep` : ''}.`;
    if (pos >= 100 && t.goal === 'stranded') t.done();
    if (!relief || !view || !need || !shade || !ramp) return;
    view.paint({ shade, relief: 0.85, ground: ramp, colorAt: (i) => (need![i] <= level ? WATER : null) });
    redraw(marks, ...where.filter((w) => w.afloat).flatMap((w) => {
      const [x, y] = view!.xy(w.at[0], w.at[1]);
      return [w.stuck
        ? svg('path', { d: `M${x - 6},${y + 4} L${x - 4.5},${y - 3} L${x + 1},${y - 5.5} L${x + 6},${y - 1} L${x + 5},${y + 4}Z`, fill: '#4b3238', stroke: '#fff4dc', 'stroke-width': 1.4, 'stroke-linejoin': 'round' })
        : svg('path', { d: `M${x - 8},${y + 4} L${x - 3},${y - 7} L${x + 1},${y - 2} L${x + 4},${y - 5} L${x + 8},${y + 4}Z`, fill: '#ffffff', stroke: '#2d5a78', 'stroke-width': 1.4, 'stroke-linejoin': 'round' })];
    }), ...bigger(mapLabels(view, [
      { lon: -122.68, lat: 45.52, text: 'Portland', side: 'right' },
      { lon: -123.03, lat: 44.94, text: 'Salem', side: 'right' },
      { lon: -123.36, lat: 45.11, text: 'Erratic Rock', side: 'right' },
    ])));
  };
  const ts = slider('Flood', 0, 100, 1, 0, (v) => (v === 0 ? 'before' : v <= 50 ? 'rising' : v < 100 ? 'draining' : 'over'), (v) => { pos = v; paint(); }, 'water');
  guessFirst(t, f, {
    ask: 'Icebergs from the broken ice dam, some carrying boulders from Montana, float into the flooded valley. Where will most of their boulders end up? Guess first.',
    options: ['On the valley floor, under the deepest water', 'Around the edges and up the sides, where the water was shallow', 'All in one pile at the valley’s entrance'],
    answer: 1, reveal: 'done',
    sliders: [ts],
    after: () => { open = true; paint(); },
  });
  f.controls.append(player(ts, ctx, { seconds: 14 }).node, ts.node);
  paint();
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), 'maps/willamette').then((r) => {
      relief = r;
      need = fillLevels(r, r.z, cellOf(r, -122.76, 45.9));
      shade = hillshade(r, undefined, 3);
      ramp = heightRamp(r);
      view = mapView(r, { alt: 'A shaded relief map of the northern Willamette Valley from Portland to south of Salem, between the Coast Range and the Cascades. Floodwater fills the valley floor and then drains; icebergs drift in from Portland and run aground around the valley edges.' });
      view.svg.append(marks);
      // The far north and south of the map are cut away, so that it and its controls fit one screen.
      const cut = el('div', {}, view.node);
      cut.style.cssText = 'overflow: hidden; aspect-ratio: 390 / 372;';
      view.node.style.cssText += '; margin-top: -29%;';
      holder.replaceChildren(cut, mapKey([{ text: 'Iceberg afloat', color: '#c3dcea' }, { text: 'Aground, with its rocks', color: '#4b3238' }, { text: 'Flood', color: '#4f8fc0' }]), el('p.map-credit', {}, `Heights: ${r.meta.credit}. Water level and icebergs simplified.`));
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});
