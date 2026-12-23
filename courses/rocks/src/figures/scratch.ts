// Lesson 2: the scratch test. The reader drags a tool across a stone (or the
// stone across a glass bottle) and gets a groove, nothing, or a powder trail
// of the softer material that wipes off. A harder material scratches a softer
// one; when the two are within half a step of the Mohs scale, both wear
// a little and the result is hard to call, which is why the pocket tests are
// read as bands. Hardnesses are the Mohs values of the reference minerals and
// common pocket values for the tools (fingernail 2.5, steel knife 5.5, bottle
// glass 5.5).
// Under the slab a ruler shows where the two stand on Mohs's scale, so the
// reader can see the harder one win.
// Goal 'wipe': after the guess, wipe a powder trail away and see a groove stay.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { DUSK, glide, sheet } from '../../../../models/diagram-art/src/sheet';
import { mix } from '../../../../models/diagram-art/src/paint';
import { CREAM, words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, pills, slider } from './kit';

export const MOHS: readonly { name: string; h: number; color: string }[] = [
  { name: 'talc', h: 1, color: '#d9dccf' },
  { name: 'gypsum', h: 2, color: '#ece6da' },
  { name: 'calcite', h: 3, color: COL.calcite },
  { name: 'fluorite', h: 4, color: '#8b6fb3' },
  { name: 'apatite', h: 5, color: '#6aa68a' },
  { name: 'feldspar', h: 6, color: COL.feldspar },
  { name: 'quartz', h: 7, color: COL.quartz },
  { name: 'topaz', h: 8, color: '#e9c46a' },
  { name: 'corundum', h: 9, color: '#5b6fa8' },
];

export type Tool = 'nail' | 'steel' | 'glass';
export const TOOLS: Record<Tool, { label: string; h: number }> = {
  nail: { label: 'Fingernail', h: 2.5 },
  steel: { label: 'Steel knife', h: 5.5 },
  glass: { label: 'Stone on glass', h: 5.5 },
};

export type Mark = 'groove' | 'trail' | 'faint' | 'none';

/** What dragging `tool` against a stone of hardness `h` leaves, and on which surface. */
export function scratchMark(tool: Tool, h: number): { mark: Mark; on: 'stone' | 'glass' } {
  const t = TOOLS[tool].h;
  if (tool === 'glass') {
    // The stone is the point; the glass is the surface.
    if (h - t > 0.5) return { mark: 'groove', on: 'glass' };
    if (t - h > 0.5) return { mark: 'trail', on: 'glass' };
    return { mark: 'faint', on: 'glass' };
  }
  // A fingernail scratches gypsum (2) even though the gap is only 0.5.
  if (t - h > 0.5 || (tool === 'nail' && h <= 2)) return { mark: 'groove', on: 'stone' };
  // Half a step is enough the other way: a nail leaves calcite (3) alone, and feldspar (6) wears steel.
  if (h - t >= 0.5) return { mark: tool === 'nail' ? 'none' : 'trail', on: 'stone' };
  return { mark: 'faint', on: 'stone' };
}

const W = 400;
const H = 266;
/** Where a hardness stands on the ruler. */
const RX = (h: number) => 28 + ((h - 1) / 9) * 344;
/** The mark's start and end on the slab. */
const FROM = [92, 118] as const;
const TO = [270, 96] as const;

/** A tool with its point at the origin, reaching up and to the right. */
function toolShape(kind: Tool, stone: string): SVGElement[] {
  if (kind === 'nail') return [
    svg('path', { d: 'M4,-3 C16,-26 46,-52 84,-74 L108,-38 C78,-22 46,-4 20,4 C10,7 2,4 4,-3 Z', fill: '#d9a07c', stroke: '#8a5540', 'stroke-width': 1.2 }),
    svg('path', { d: 'M-1,0 C6,-18 18,-30 32,-36 C38,-28 34,-16 24,-6 C14,2 4,4 -1,0 Z', fill: '#f6dccb', stroke: '#8a5540', 'stroke-width': 1 }),
    svg('path', { d: 'M62,-48 q8,6 10,14 M70,-53 q8,6 10,14', fill: 'none', stroke: '#a96d52', 'stroke-width': 1 }),
  ];
  if (kind === 'steel') return [
    svg('path', { d: 'M0,0 C10,-20 34,-40 66,-60 L76,-46 C50,-26 22,-6 0,0 Z', fill: '#c3cad4', stroke: '#4f5665', 'stroke-width': 1.2 }),
    svg('path', { d: 'M3,-3 C24,-14 50,-32 73,-50 L76,-46 C50,-26 22,-6 0,0 Z', fill: '#f2f5f8' }),
    svg('path', { d: 'M63,-62 L104,-88 q10,-4 15,4 q4,9 -4,14 L76,-43 Z', fill: '#6d3f2c', stroke: '#3a2018', 'stroke-width': 1.2 }),
  ];
  return [
    svg('path', { d: 'M0,0 L10,-34 L42,-62 L80,-56 L88,-26 L58,-4 L22,2 Z', fill: stone, stroke: '#2b2433', 'stroke-width': 1.2 }),
    svg('path', { d: 'M0,0 L10,-34 L42,-62 L46,-30 Z', fill: mix(stone, '#ffffff', 0.45) }),
    svg('path', { d: 'M46,-30 L88,-26 L58,-4 L22,2 L0,0 Z', fill: mix(stone, '#1c1730', 0.28) }),
  ];
}

export const scratchFigure = figure(['wipe'], (_ctx, t) => {
  const art = sheet(W, H, ...DUSK);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  let stone = 6; // quartz
  let tool: Tool = 'steel';
  let wiped = false;
  let open = false;
  let along = 1;
  const seen = { trailWiped: false, groove: false };
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

  const draw = () => {
    const m = MOHS[stone];
    const r = scratchMark(tool, m.h);
    const surface = r.on === 'glass' ? '#9cc4bd' : m.color;
    const [x1, y1] = [FROM[0] + (TO[0] - FROM[0]) * along, FROM[1] + (TO[1] - FROM[1]) * along];
    const path = `M${FROM[0]},${FROM[1]} L${x1.toFixed(1)},${y1.toFixed(1)}`;
    const stroke = (color: string, width: number, o: Record<string, string | number> = {}) => svg('path', { d: path, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', ...o });
    const parts: SVGElement[] = [
      // The slab, lit from the upper left, with its shadow.
      svg('ellipse', { cx: 196, cy: 172, rx: 172, ry: 14, fill: '#181426', opacity: 0.45 }),
      svg('path', { d: 'M34,132 L38,158 Q120,176 214,174 Q300,172 350,152 L352,124 Z', fill: mix(surface, '#221b35', 0.55) }),
      svg('path', { d: 'M34,132 Q30,122 60,96 Q80,78 104,72 Q200,58 306,66 Q330,70 344,92 Q360,116 350,126 Q290,148 200,150 Q80,150 34,132 Z', fill: surface }),
      svg('path', { d: 'M60,96 Q80,78 104,72 Q200,58 306,66 Q250,72 170,84 Q110,92 60,96 Z', fill: '#ffffff', opacity: r.on === 'glass' ? 0.4 : 0.26 }),
    ];
    if (r.mark === 'groove') parts.push(stroke(mix(surface, '#1c1730', 0.72), 3.4), svg('path', { d: path, transform: 'translate(0.6 2.3)', fill: 'none', stroke: mix(surface, '#ffffff', 0.7), 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
    if (r.mark === 'faint') parts.push(stroke(mix(surface, '#1c1730', 0.5), 1.3, { 'stroke-dasharray': '9 5' }));
    if (r.mark === 'trail' && !wiped) {
      const powder = tool === 'steel' ? '#666b78' : mix(m.color, '#ffffff', 0.6);
      parts.push(stroke(powder, 10, { opacity: 0.45 }), stroke(powder, 6, { opacity: 0.8, 'stroke-dasharray': '1 6' }), stroke(powder, 4.5, { opacity: 0.75 }));
    }
    if (wiped) parts.push(svg('path', { d: 'M88,124 Q180,98 278,92', fill: 'none', stroke: '#d8ecf5', 'stroke-width': 20, 'stroke-linecap': 'round', opacity: 0.22 }));
    if (!wiped) parts.push(svg('g', { transform: `translate(${x1.toFixed(1)} ${y1.toFixed(1)})` }, ...toolShape(tool, m.color)));
    const [title, sub] = tool === 'glass' ? [`${cap(m.name)} dragged across glass`, ''] : [`${tool === 'nail' ? 'A fingernail' : 'A steel knife'} dragged across ${m.name}`, ''];
    parts.push(words(16, 24, title + sub, { as: 'title', edge: 'none' }));
    if (wiped) parts.push(words(16, 42, 'wiped with a wet finger', { as: 'note', edge: 'none', color: '#d8ecf5' }));

    // Mohs's ruler: the harder of the two stands farther right.
    const y = 222;
    parts.push(svg('path', { d: `M${RX(1)},${y} H${RX(10)}`, stroke: '#b9a9c4', 'stroke-width': 2, 'stroke-linecap': 'round' }));
    for (let h = 1; h <= 10; h++) parts.push(svg('path', { d: `M${RX(h)},${y - 3} v6`, stroke: '#b9a9c4', 'stroke-width': 1.4 }));
    // All nine stones, each in its own color, so the one on the slab is seen among the others.
    for (const s of MOHS) if (s !== m || !open) parts.push(svg('circle', { cx: RX(s.h), cy: y, r: 4.2, fill: s.color, stroke: '#2b2340', 'stroke-width': 0.8 }));
    parts.push(words(RX(1) - 6, y + 37, 'softer', { as: 'note', edge: 'none', color: '#cdbfd6' }), words(RX(10) + 6, y + 37, 'harder', { as: 'note', anchor: 'end', edge: 'none', color: '#cdbfd6' }));
    if (open) {
      const th = TOOLS[tool].h;
      const [tx, sx] = [RX(th), RX(m.h)];
      parts.push(svg('path', { d: `M${tx},${y - 4} l-6,-10 h12 z`, fill: '#dfe5ec' }), words(tx, y - 18, `${tool === 'nail' ? 'fingernail' : tool} ${th}`, { anchor: 'middle', edge: 'none', color: '#eef2f6' }),
        svg('circle', { cx: sx, cy: y, r: 7, fill: m.color, stroke: CREAM, 'stroke-width': 1.8 }), words(Math.max(RX(1) + 10, sx), y + 21, `${m.name} ${m.h}`, { anchor: 'middle', edge: 'none' }));
    }
    redraw(g, ...parts);
  };
  const drag = glide((k) => { along = k; draw(); }, 0.6);

  const paint = (move = false) => {
    if (move) drag();
    else draw();
    const m = MOHS[stone];
    const r = scratchMark(tool, m.h);
    wipe.disabled = wiped || r.mark === 'none';
    if (!open) return;
    const says: Record<Mark, string> = {
      groove: wiped
        ? `The mark is still there after a wipe, so it is a real scratch: ${r.on === 'glass' ? `${m.name} is harder than glass` : `the ${tool === 'nail' ? 'fingernail' : 'steel'} is harder than ${m.name}`}.`
        : `A groove cut into the ${r.on === 'glass' ? 'glass' : m.name}. Try wiping it.`,
      trail: wiped
        ? `It wiped off. The line was ${tool === 'steel' ? 'steel worn off the blade' : `${m.name} powder worn off the stone`}: the softer of the two leaves itself behind on the harder.`
        : 'A line, but wide and soft at the edges. Wipe it before deciding.',
      faint: 'A faint mark and a little wear on both. The two are close in hardness, so call it a draw and try another test.',
      none: `No mark: the fingernail is softer than ${m.name}, and too soft to leave a line of its own.`,
    };
    f.readout.textContent = says[r.mark];
    if (r.mark === 'groove') seen.groove = true;
    if (r.mark === 'trail' && wiped) seen.trailWiped = true;
    if (seen.groove && seen.trailWiped) t.done();
  };

  const wipe = el('button.chip', { type: 'button', onclick: () => { wiped = true; paint(); } }, 'Wipe the line') as HTMLButtonElement;
  const ss = slider('Stone', { min: 1, max: 9, step: 1, value: stone + 1, show: (v) => `${MOHS[v - 1].name}, ${v}`, onInput: (v) => { stone = v - 1; wiped = false; paint(true); } });
  const tools = pills('Tool', { options: Object.values(TOOLS).map((x) => x.label), value: 1, onInput: (i) => { tool = (['nail', 'steel', 'glass'] as Tool[])[i]; wiped = false; paint(true); }, color: COL.you });
  f.controls.append(ss.node, tools.node, wipe);
  paint();
  guessFirst(t, f, {
    ask: 'A steel knife dragged across a quartz pebble leaves a grey line. What is the line?',
    options: ['A scratch in the quartz', 'Steel worn off onto the quartz', 'Quartz powder from the pebble'],
    answer: 1,
    why: ['Steel is softer than quartz, so it cannot cut it.', 'Quartz is harder, so it wears the steel, and the line of metal wipes off.', 'Quartz powder would need the steel to be the harder one.'],
    sliders: [ss],
    hidden: [tools.node, wipe],
    after: () => { open = true; paint(); },
  });
  return f.node;
});
