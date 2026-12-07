// Lesson 4: one mineral, many colours, as a still. Three host minerals, each
// colourless when pure, with the trace atoms that colour their gem varieties
// (corundum: chromium for ruby, iron and titanium for blue sapphire; beryl:
// chromium or vanadium for emerald, iron for aquamarine, manganese for
// morganite; quartz: iron with natural radiation for amethyst, aluminium with
// radiation for smoky quartz), and below them two minerals coloured by their
// own copper, which keep their colour in every specimen.

import { svg } from 'didactics/dom';
import { label, still } from 'didactics/draw';
import { COL } from './kit';

const ROWS: { host: string; gems: [string, string, string][] }[] = [
  { host: 'corundum', gems: [['pure', '#eceef0', ''], ['ruby', '#b0223a', 'chromium'], ['sapphire', '#1f4aa0', 'iron + titanium']] },
  { host: 'beryl', gems: [['pure', '#eef2ee', ''], ['emerald', '#178a58', 'chromium or vanadium'], ['aquamarine', '#7fc0d0', 'iron'], ['morganite', '#e9b1b8', 'manganese']] },
  { host: 'quartz', gems: [['rock crystal', '#eef0f2', ''], ['amethyst', '#8e5fae', 'iron + radiation'], ['smoky', '#6a5a4a', 'aluminium + radiation']] },
];

const W = 440;
const H = 296;

const gem = (x: number, y: number, fill: string) => svg('path', { d: `M${x - 12},${y - 8} L${x + 12},${y - 8} L${x + 16},${y - 2} L${x},${y + 14} L${x - 16},${y - 2} Z`, fill, stroke: COL.ink, 'stroke-width': 1 });

export function gemColoursStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  s.append(label(12, 16, 'Colour from a trace of another atom', { bold: true }));
  ROWS.forEach((row, i) => {
    const y = 48 + i * 62;
    s.append(label(12, y + 4, row.host, { bold: true }));
    row.gems.forEach(([name, fill, trace], k) => {
      const x = 110 + k * 100;
      s.append(gem(x, y, fill), label(x, y + 28, name, { size: 'small', anchor: 'middle' }));
      if (trace) s.append(label(x, y + 40, trace, { size: 'small', anchor: 'middle', soft: true }));
    });
  });
  const y = 256;
  s.append(label(12, y - 14, 'Colour from the mineral\'s own atoms', { bold: true }),
    gem(112, y + 4, '#2e8a58'), label(112, y + 32, 'malachite', { size: 'small', anchor: 'middle' }),
    gem(210, y + 4, '#2a4a9a'), label(210, y + 32, 'azurite', { size: 'small', anchor: 'middle' }),
    label(250, y + 8, 'both coloured by their own copper', { size: 'small', soft: true }));
  return { node };
}
