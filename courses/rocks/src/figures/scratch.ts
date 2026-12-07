// Lesson 2: the scratch test. The reader drags a tool across a stone (or the
// stone across a glass bottle) and gets a groove, nothing, or a powder trail
// of the softer material that wipes off. A harder material scratches a softer
// one; when the two are within half a step of the Mohs scale, both wear
// a little and the result is hard to call, which is why the pocket tests are
// read as bands. Hardnesses are the Mohs values of the reference minerals and
// common pocket values for the tools (fingernail 2.5, steel knife 5.5, bottle
// glass 5.5).
// Goal 'wipe': after the guess, wipe a powder trail away and see a groove stay.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, guessFirst, tint } from './kit';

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
  nail: { label: 'Fingernail on the stone', h: 2.5 },
  steel: { label: 'Steel knife on the stone', h: 5.5 },
  glass: { label: 'Stone on a glass bottle', h: 5.5 },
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
  if (h - t > 0.5) return { mark: tool === 'nail' ? 'none' : 'trail', on: 'stone' };
  return { mark: 'faint', on: 'stone' };
}

const W = 400;
const H = 170;

export const scratchFigure = figure(['wipe'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let stone = 6; // quartz
  let tool: Tool = 'steel';
  let wiped = false;
  let open = false;
  const seen = { trailWiped: false, groove: false };

  const paint = () => {
    const m = MOHS[stone];
    const r = scratchMark(tool, m.h);
    const surface = r.on === 'glass' ? '#cfe3e6' : m.color;
    const parts: SVGElement[] = [
      svg('rect', { x: 40, y: 40, width: 320, height: 90, rx: 10, fill: surface, stroke: COL.ink, 'stroke-width': 1, opacity: r.on === 'glass' ? 0.7 : 1 }),
      label(40, 26, r.on === 'glass' ? `A glass bottle, with ${m.name} (${m.h}) dragged across it` : `${m.name[0].toUpperCase()}${m.name.slice(1)} (Mohs ${m.h}), with a ${tool === 'nail' ? 'fingernail' : 'steel knife'} (about ${TOOLS[tool].h}) dragged across it`, { bold: true }),
    ];
    const y = 85;
    if (r.mark === 'groove') parts.push(line(70, y, 330, y + 6, COL.ink, 1.6), line(70, y + 2, 330, y + 8, tint(COL.paper, 0.8), 1));
    if (r.mark === 'faint') parts.push(line(70, y, 330, y + 6, COL.soft, 0.8, { opacity: 0.6 }));
    if (r.mark === 'trail' && !wiped) {
      const powder = tool === 'steel' ? '#6b6e73' : m.color === '#ece6da' || m.h <= 3 ? '#f7f4ee' : tint(m.color, 0.9);
      parts.push(line(70, y, 330, y + 6, powder, 9, { 'stroke-linecap': 'round', opacity: 0.85 }));
    }
    parts.push(label(W / 2, 156, wiped ? 'wiped with a wet finger' : '', { size: 'small', anchor: 'middle', soft: true }));
    redraw(g, ...parts);
    if (!open) return;
    const words: Record<Mark, string> = {
      groove: r.on === 'glass' ? `A groove in the glass that no wiping removes: ${m.name} is harder than glass.` : `A groove in the ${m.name} that stays when wiped and catches a fingernail: the ${tool === 'nail' ? 'fingernail' : 'steel'} is harder.`,
      trail: wiped
        ? `Wiped away. It was ${tool === 'steel' && r.on === 'stone' ? 'steel worn off the blade' : `${m.name} powder worn off the stone`}, left by the softer of the two on the harder: no scratch at all.`
        : `A line, but wide and soft-edged. Wipe it before deciding.`,
      faint: `A faint mark and a little wear on both: the two are close in hardness, so call it a draw and try another test.`,
      none: `Nothing: the fingernail is softer and leaves no mark of its own.`,
    };
    f.readout.textContent = words[r.mark];
    if (r.mark === 'groove') seen.groove = true;
    if (r.mark === 'trail' && wiped) seen.trailWiped = true;
    if (seen.groove && seen.trailWiped) t.done();
  };

  const stones = choices(MOHS.map((m) => m.name), (i) => { stone = i; wiped = false; paint(); });
  const tools = choices(Object.values(TOOLS).map((x) => x.label), (i) => { tool = (['nail', 'steel', 'glass'] as Tool[])[i]; wiped = false; paint(); });
  const wipe = choices(['Wipe the line'], () => { wiped = true; paint(); });
  f.controls.append(tools.node, stones.node, wipe.node);
  stones.pick(6);
  tools.pick(1);
  paint();
  guessFirst(t, f, {
    ask: 'A steel knife dragged across a quartz pebble leaves a grey line. What is the line?',
    options: ['A scratch in the quartz', 'Steel worn off onto the quartz', 'Quartz powder from the pebble'],
    answer: 1,
    why: ['Steel is softer than quartz, so it cannot cut it.', 'Quartz is harder, so it wears the steel, and the line of metal wipes off.', 'Quartz powder would need the steel to be the harder one.'],
    sliders: [],
    hidden: [tools.node, stones.node, wipe.node],
    after: () => { open = true; paint(); },
  });
  return f.node;
});
