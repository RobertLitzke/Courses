// Lesson 3: double refraction, live. A clear calcite rhomb lies on a page.
// Light from the page splits in two inside it: one ray goes straight up, so
// its image stays where the print is; the other slants off by about 6.2° in
// the plane that halves the blunt corner of the rhomb, so its image is set to
// one side by about a ninth of the crystal's thickness. Turning the crystal
// turns that plane, and the second image goes round the first. This is what
// Bartholin saw in 1669.
// Goal 'turn': take the crystal through most of a full turn.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { PAPER, sheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, dial, figure, frame, slider, tint } from './kit';

const W = 400;
const H = 270;
/** Drawing units to a millimeter on the page. */
const MM = 6;
const CX = 200;
const CY = 128;

/** How far apart the two images are, in mm, through `cm` of calcite looked at face on. */
export const apart = (cm: number): number => cm * 10 * Math.tan((6.2 * Math.PI) / 180);

let ids = 0;

export const doubleFigure = figure(['turn'], (_ctx, t) => {
  const art = sheet(W, H, ...PAPER);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const id = `spar${++ids}`;
  let turn = 20;
  let cm = 3;
  const been = new Set<number>();

  const paint = () => {
    const a = (turn * Math.PI) / 180;
    const d = apart(cm) * MM;
    const [dx, dy] = [Math.sin(a) * d, -Math.cos(a) * d];
    // The face: a rhombus with corners of 102° and 78°, its short diagonal along the turn.
    const side = 138;
    const [short, long] = [side * Math.sin((39 * Math.PI) / 180), side * Math.cos((39 * Math.PI) / 180)];
    const place = (across: number, up: number): [number, number] => [CX + across * Math.cos(a) + up * Math.sin(a), CY + across * Math.sin(a) - up * Math.cos(a)];
    const face = [place(0, short), place(long, 0), place(0, -short), place(-long, 0)];
    const points = (ps: [number, number][]) => ps.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    // The bottom face leans out from under the top one.
    const lean = cm * 7;
    const foot = face.map(([x, y]): [number, number] => [x - Math.sin(a) * lean, y + Math.cos(a) * lean]);
    const print = (ox: number, oy: number, color: string, clip: boolean) => {
      const w = svg('g', { transform: `translate(${ox.toFixed(2)} ${oy.toFixed(2)})`, fill: color },
        (() => {
          const e = svg('text', { x: CX, y: CY + 26, 'text-anchor': 'middle' });
          e.style.cssText = 'font:500 58px Georgia,serif';
          e.textContent = 'Iceland spar';
          return e;
        })(), svg('circle', { cx: CX, cy: CY - 34, r: 4 }));
      return clip ? svg('g', { 'clip-path': `url(#${id})` }, w) : w;
    };
    redraw(g,
      svg('clipPath', { id }, svg('polygon', { points: points(face) })),
      print(0, 0, '#3a322c', false),
      svg('polygon', { points: points(foot), fill: '#2b2340', opacity: 0.14 }),
      ...face.map((p, i) => {
        const j = (i + 1) % 4;
        return svg('polygon', { points: points([p, face[j], foot[j], foot[i]]), fill: '#e9dcb8', opacity: 0.55, stroke: '#7a6a4a', 'stroke-width': 0.8 });
      }),
      svg('polygon', { points: points(face), fill: '#fdf6e6' }),
      print(0, 0, 'rgba(58, 50, 44, 0.78)', true),
      print(dx, dy, tint(COL.you, 0.82), true),
      svg('polygon', { points: points(face), fill: '#ffffff', 'fill-opacity': 0.08, stroke: '#5d4f38', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      svg('path', { d: `M${face[3].join(',')} L${face[0].join(',')}`, stroke: '#ffffff', 'stroke-width': 3, opacity: 0.8, 'stroke-linecap': 'round' }),
      // The second image of the dot, on its way round the first.
      svg('circle', { cx: CX, cy: CY - 34, r: d, fill: 'none', stroke: COL.you, 'stroke-width': 1.4, 'stroke-dasharray': '2 3.5' }),
      svg('circle', { cx: 18, cy: 256, r: 4.5, fill: '#3a322c' }), words(27, 260, 'stays still', { as: 'note', edge: 'none', color: COL.ink }),
      svg('circle', { cx: 116, cy: 256, r: 4.5, fill: COL.you }), words(125, 260, 'goes round', { as: 'note', edge: 'none', color: COL.ink }),
      words(W - 12, 260, `${apart(cm).toFixed(1)} mm apart`, { as: 'title', anchor: 'end', edge: 'none', color: COL.ink }),
    );
    been.add(Math.floor(turn / 45));
    f.readout.textContent = been.size >= 7
      ? 'One image has not moved. The other has gone all the way round it with the crystal, so the split follows a direction built into the crystal itself.'
      : 'A crystal of Iceland spar on a printed page. Outside it the letters are single; through it there are two of each. Turn it, and watch which image moves.';
    if (been.size >= 7) t.done();
  };

  const ds = dial('Turn the crystal', { value: turn, step: 5, show: (v) => `${v}°`, onInput: (v) => { turn = v; paint(); }, color: 'you' });
  const cs = slider('Thickness', { min: 1, max: 4, step: 0.5, value: cm, show: (v) => `${v} cm`, onInput: (v) => { cm = v; paint(); } });
  f.controls.append(ds.node, cs.node);
  paint();
  return f.node;
});
