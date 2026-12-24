// Lesson 10, The way home: big brown bats whose compass is set by the sunset
// (the other figures of the lesson are in home.ts).

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { animate, button, COL, figure, guessFirst, named, pick, slider } from './kit';
import { LOOK } from './look';
import { batAbove, redrawInPlace, tick } from './parts';

const W = 400;

// ---- A compass set by the sunset ------------------------------------------------------------------

/**
 * The direction (degrees clockwise from north) a big brown bat flies to get
 * home, 20 km due south, after the magnetic field around it was turned
 * `shift` degrees clockwise (negative: anticlockwise), either for the 45
 * minutes each side of sunset or only after dark. At sunset the bat notes
 * where the sun went down against the field it feels; later, in the true
 * field, it steers by that setting, so every heading is off by the shift
 * (Holland et al. 2006). Turned after dark, the field changes nothing
 * (Holland, Borissov and Siemers 2010, in mouse-eared bats).
 */
export function homeHeading(shift: number, atSunset: boolean): number {
  const h = atSunset ? 180 - shift : 180;
  return ((h % 360) + 360) % 360;
}

let sunsets = 0;
const compassWord = (deg: number) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(deg / 45) % 8];

// What the reader should be able to work out: the bat checks its magnetic
// sense against the sunset once a day and steers by that all night. So a
// field turned at sunset sends it off by the same angle, and a field turned
// after dark does nothing.
export const sunsetFigure = figure(['both'], (ctx, t) => {
  const f = LOOK.frame(W, 272, 5);
  const g = svg('g');
  const flyer = svg('g');
  f.svg.append(g, flyer);
  let shift = 90;
  let sunset = true;
  let progress = 1;
  let tracks: { heading: number; sunset: boolean; shift: number }[] = [];
  let sawSunset = false;
  let sawDark = false;
  // The map: release point in the middle, home 20 km south, 7.4 units a kilometer.
  const [RX, RY, K] = [290, 58, 7.4];
  const EDGE = LOOK.paper[0];
  const reach = (h: number) => (Math.abs(Math.sin((h * Math.PI) / 180)) > 0.8 ? 12.2 : 18);
  const end = (h: number, p: number): P => [RX + Math.sin((h * Math.PI) / 180) * reach(h) * K * p, RY - Math.cos((h * Math.PI) / 180) * reach(h) * K * p];
  const id = `sunset-${++sunsets}`;
  const paint = () => {
    // The box where the bat waited: a horizon, the sun, the needle as the bat felt it.
    const [cx, cy, r] = [84, 134, 58];
    const turned = Math.abs(shift);
    const way = shift >= 0 ? 'clockwise' : 'counterclockwise';
    const a = ((sunset ? shift : 0) * Math.PI) / 180;
    const [nx, ny] = [Math.sin(a), -Math.cos(a)];
    const bad = LOOK.deep(COL.bad);
    const [sky, land] = sunset ? ['#f1c98f', '#a78a7d'] : ['#544a86', '#332a55'];
    const done = sawSunset && sawDark;
    redraw(g,
      svg('defs', {}, svg('clipPath', { id }, svg('circle', { cx, cy, r }))),
      svg('g', { 'clip-path': `url(#${id})` },
        svg('rect', { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, fill: sky }),
        sunset ? svg('circle', { cx: cx - 37, cy: cy + 32, r: 22, fill: '#ffe9b8', opacity: 0.7 }) : svg('g'),
        sunset ? svg('circle', { cx: cx - 37, cy: cy + 32, r: 11, fill: '#f08a3c' }) : svg('g'),
        svg('rect', { x: cx - r, y: cy + 33, width: 2 * r, height: r, fill: land })),
      svg('circle', { cx, cy, r, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      // The needle in the true field, and as the bat felt it.
      sunset && shift ? svg('path', { d: `M${cx},${cy + 14} V${cy - 42}`, stroke: LOOK.color.ink, 'stroke-width': 1.8, 'stroke-dasharray': '4 4' }) : svg('g'),
      svg('path', { d: `M${cx - nx * 15},${cy - ny * 15} L${cx + nx * 40},${cy + ny * 40}`, stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${cx - nx * 15},${cy - ny * 15} L${cx + nx * 36},${cy + ny * 36}`, stroke: COL.bad, 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
      svg('path', { d: 'M0,-46 L6,-34 L-6,-34 Z', transform: `translate(${cx} ${cy}) rotate(${sunset ? shift : 0})`, fill: COL.bad }),
      LOOK.ink(cx + nx * 71, cy + ny * 69 + 4, 'N', { anchor: 'middle', color: bad }),
      ...(sunset ? [LOOK.ink(12, 24, 'In the box at sunset,'), LOOK.ink(12, 39, shift ? `field turned ${turned}°` : 'field not turned'), ...(shift ? [LOOK.ink(12, 54, way)] : [])]
        : [LOOK.ink(12, 24, 'In the box at sunset,'), LOOK.ink(12, 39, 'the true field;'), LOOK.ink(12, 54, `turned ${turned}° after dark`)]),
      LOOK.soft(cx, 214, 'magnetic north, as', { anchor: 'middle' }), LOOK.soft(cx, 228, 'the bat felt it at sunset', { anchor: 'middle' }),
      LOOK.soft(cx, 242, 'sunset is in the west', { anchor: 'middle' }),
      // The release map, on the true field.
      svg('rect', { x: 188, y: 12, width: 204, height: 222, rx: 6, fill: '#ffffff', opacity: 0.4 }),
      LOOK.ink(198, 32, 'released here', { edge: EDGE }), svg('path', { d: `M272,38 L${RX - 7},${RY - 6}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      svg('path', { d: `M376,224 V202 m-4.5,6 l4.5,-7 l4.5,7`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.8 }), LOOK.ink(364, 218, 'N', { anchor: 'middle' }),
      svg('path', { d: `M${RX},${RY} V${RY + 20 * K - 9}`, stroke: LOOK.color.soft, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }),
      LOOK.soft(RX - 8, RY + 10 * K + 16, '20 km', { edge: EDGE, anchor: 'end' }),
      svg('path', { d: `M${RX - 11},${RY + 20 * K + 7} v-9 l11,-9 l11,9 v9 Z`, fill: LOOK.color.ink }),
      LOOK.ink(RX + 17, RY + 20 * K + 4, 'roost'),
      ...tracks.slice(0, -1).map((tr) => svg('path', { d: pathOf([[RX, RY], end(tr.heading, 1)]), stroke: COL.bat, 'stroke-width': 2, opacity: 0.35 })),
      svg('circle', { cx: RX, cy: RY, r: 5.5, fill: '#ffffff', stroke: COL.bat, 'stroke-width': 2.2 }),
      ...(open() ? [
        LOOK.soft(12, 264, 'A 90° turn:'),
        LOOK.ink(104, 264, `${tick(sawSunset)} at sunset`, { color: done ? LOOK.deep(COL.good) : LOOK.color.ink }),
        LOOK.ink(206, 264, `${tick(sawDark)} after dark`, { color: done ? LOOK.deep(COL.good) : LOOK.color.ink }),
      ] : []),
    );
    const last = tracks.at(-1);
    const [ex, ey] = last ? end(last.heading, progress) : [0, 0];
    redrawInPlace(flyer, ...(last ? [
      svg('path', { d: pathOf([[RX, RY], [ex, ey]]), stroke: COL.bat, 'stroke-width': 3 }),
      batAbove(ex, ey, 0.85, ((last.heading - 90) * Math.PI) / 180, false),
    ] : []));
    if (!open()) return;
    if (!last) {
      f.readout.textContent = 'Set how far the field was turned and when, then tap Let it go. The real field is back to normal when it flies. Try a 90° turn at sunset and one after dark.';
      return;
    }
    f.readout.textContent = !last.sunset || last.shift === 0
      ? `It flies ${compassWord(last.heading)}, straight home. ${last.shift !== 0 ? 'A field turned only after dark changes nothing: the setting was made at sunset, in the true field.' : 'This is the control: an untouched bat.'}`
      : `It flies ${compassWord(last.heading)}, ${Math.abs(last.shift)}° off course. At sunset the field told it north lay ${Math.abs(last.shift)}° ${last.shift > 0 ? 'clockwise' : 'counterclockwise'} of true north, and it set its compass against the setting sun by that. In the true field later, every heading it chose came out turned the other way.`;
  };
  const turn = slider('Field turned', -90, 90, 15, shift, (v) => (v === 0 ? 'not turned' : `${Math.abs(v)}° ${v > 0 ? 'clockwise' : 'counterclockwise'}`), (v) => { shift = v; paint(); }, 'bad');
  const when = named(pick(['At sunset', 'After dark'], 0, (i) => { sunset = i === 0; paint(); }), 'Turned:');
  const go = button('Let it go', () => {
    tracks = [...tracks.slice(-3), { heading: homeHeading(shift, sunset), sunset, shift }];
    progress = 0;
    if (sunset && Math.abs(shift) >= 90) sawSunset = true;
    if (!sunset && Math.abs(shift) >= 90) sawDark = true;
    paint();
    if (sawSunset && sawDark) t.done();
  }, false);
  animate(f.node, ctx, (dt) => {
    if (progress >= 1) return;
    progress = Math.min(1, progress + dt / 1.8);
    paint();
  });
  f.controls.append(when.node, turn.node, go);
  const open = guessFirst(t, f, {
    ask: 'A big brown bat sits in a box where the magnetic field is turned 90° clockwise for the 45 minutes either side of sunset. Let go that night 20 km north of home, in the normal field, which way does it fly?',
    options: ['South, straight home', 'East', 'West'],
    answer: 1,
    sliders: [turn],
    buttons: [...when.buttons, go],
    hidden: [when.node, go],
    after: () => paint(),
  });
  paint();
  return f.node;
});
