// Lesson 16, kafka: a still of a partition on disk. The log with its consumer
// group is in kafka-log.ts, and its model in kafka-model.ts.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { COL, tint } from './kit';
import { card, code, deep, LOOK, TONE } from './look';

export { groupText, LogSim } from './kafka-model';
export { logFigureForTest } from './kafka-log';

/** A partition on disk: segment files named by their first offset, each with a sparse index from offset to byte position. */
function segmentsStill() {
  const s = LOOK.still(400, 402);
  const p: SVGElement[] = [LOOK.ink(12, 22, 'Directory clicks-2/', { as: 'title', color: deep('data') }), LOOK.soft(170, 22, 'partition 2 of topic "clicks"')];
  const files = [
    ['00000000000000000000.log', 'offsets 0 to 1,041,203', 'closed, 1 GB'],
    ['00000000000001041204.log', 'offsets 1,041,204 to 2,079,880', 'closed, 1 GB'],
    ['00000000000002079881.log', 'offsets 2,079,881 on', 'open: appends go here'],
  ];
  files.forEach(([name, range, state], i) => {
    const y = 34 + i * 38;
    const open = i === 2;
    p.push(svg('rect', { x: 12, y, width: 190, height: 30, fill: '#f7fafc', 'fill-opacity': 0.8, stroke: open ? COL.write : COL.data, 'stroke-width': open ? 2.4 : 1.3 }),
      code(20, y + 19.5, name), LOOK.soft(210, y + 12, range), LOOK.soft(210, y + 27, state, open ? { color: deep('write'), as: 'name' } : {}));
  });
  // The open segment, opened up under its file.
  p.push(svg('path', { d: 'M12,140 V170 M202,140 L388,170', stroke: tint(COL.write, 0.6), 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }),
    LOOK.ink(18, 162, 'Inside the open segment'));
  let x = 12;
  [48, 36, 60, 40, 44, 38, 54].forEach((w, i) => {
    p.push(svg('rect', { x, y: 170, width: w, height: 30, fill: tint(COL.data, 0.2), stroke: COL.data, 'stroke-width': 1.3 }), code(x + 5, 189, String(881 + i)));
    if (i === 0 || i === 4) p.push(line(x, 232, x, 202, COL.clock, 2.4), svg('path', { d: `M${x - 5},209 L${x},201 L${x + 5},209`, fill: 'none', stroke: COL.clock, 'stroke-width': 2.4 }));
    x += w;
  });
  p.push(svg('path', { d: `M${x + 4},185 h14 l-6,-5 m6,5 l-6,5`, fill: 'none', stroke: COL.write, 'stroke-width': 2.4 }), LOOK.ink(388, 214, 'appends', { anchor: 'end', color: deep('write') }),
    LOOK.soft(24, 216, 'byte 0'), LOOK.soft(204, 216, 'byte 4,182'),
    // The index, with a line to each place it points at.
    svg('path', { d: 'M12,232 V282 M196,232 H378 V303 H350', fill: 'none', stroke: COL.clock, 'stroke-width': 1.3 }),
    card(12, 244, 338, 74, 'clock'), code(22, 262, '00000000000002079881.index', { bold: true, color: deep('clock') }), LOOK.soft(222, 262, 'an entry every 4 KB'),
    code(22, 284, 'offset 2,079,881  →  byte 0'), code(22, 306, 'offset 2,079,885  →  byte 4,182'),
    LOOK.ink(12, 344, 'To read from an offset'), LOOK.soft(12, 361, 'Find the segment by its name, look up the nearest index'), LOOK.soft(12, 376, 'entry below the offset, and scan forward from there.'),
    LOOK.soft(12, 394, 'Messages are about 1 KB, each with its offset and length.', { color: TONE.soft }));
  s.svg.append(...p);
  return { node: s.node };
}

export const FIGS = { 'kafka-segments': segmentsStill };
