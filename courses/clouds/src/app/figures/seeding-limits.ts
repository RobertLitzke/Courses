// Two ways to run a fair test of seeding. No lesson uses it now.

import { svg } from 'didactics/dom';
import { arrow, heading, line, note, still } from './draw';
import { COL, type FigureFactory } from './kit';

// ---- A fair test ----

export const fairTestDiagram: FigureFactory = () => {
  const d = still(400, 230);
  const coins = ['H', 'T', 'T', 'H', 'H', 'T', 'H', 'T', 'T', 'H'];
  const row = coins.map((c, i) => {
    const x = 30 + i * 37;
    return svg('g', {},
      svg('path', { d: `M${x - 13},48 Q${x - 14},36 ${x - 4},36 Q${x},28 ${x + 8},34 Q${x + 16},34 ${x + 14},48 Z`, fill: c === 'H' ? '#bcd3f2' : '#ffffff', stroke: COL.cloudShade }),
      svg('circle', { cx: x, cy: 66, r: 8, fill: '#e2c46d', stroke: '#b0894f' }),
      heading(x, 70, c, { fill: '#6b5420' }),
      note(x, 88, c === 'H' ? 'seed' : 'leave', { anchor: 'middle', fill: c === 'H' ? COL.ice : COL.soft }),
    );
  });
  const area = (x: number, name: string, fill: string, says: string) => svg('g', {},
    svg('ellipse', { cx: x, cy: 168, rx: 62, ry: 30, fill, stroke: COL.soft }),
    note(x, 166, name, { bold: true, anchor: 'middle' }),
    note(x, 178, says, { anchor: 'middle' }),
  );
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 230, fill: COL.paper }),
    heading(200, 18, 'Two ways to keep luck out'),
    ...row,
    line(10, 104, 390, 104, COL.grid, 1),
    note(10, 122, 'Toss a coin for each storm before it comes, and compare.', { bold: true }),
    arrow(10, 152, 392, 152, COL.soft, 1.6),
    arrow(10, 186, 392, 186, COL.soft, 1.6),
    note(10, 146, 'storms', { fill: COL.soft }),
    area(150, 'target area', COL.subzero, 'seeded'),
    area(300, 'control area', '#ece8df', 'never seeded'),
    note(8, 214, 'The same storms cross both areas. Compare the target with the control.'),
  );
  return { node: d.node };
};
