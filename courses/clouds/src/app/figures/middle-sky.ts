// Warm air gliding up over cold, for the middle sky.

import { svg } from 'didactics/dom';
import { arrow, heading, small, still } from './draw';
import { COL, type FigureFactory } from './kit';

// ---- Warm air gliding up over cold ------------------------------------------

export const glideDiagram: FigureFactory = () => {
  const d = still(400, 210);
  const ground = 180;
  // The cold wedge: its top slopes gently up from the front (right) to the left.
  const wedge = `M0,${ground} L0,96 L330,${ground} Z`;
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: ground, fill: COL.warmSide }),
    svg('path', { d: wedge, fill: COL.cold, opacity: 0.45 }),
    svg('rect', { x: 0, y: ground, width: 400, height: 30, fill: COL.ground }),
    // Sheets of cloud along the slope, highest and thinnest far ahead.
    svg('rect', { x: 20, y: 40, width: 120, height: 8, rx: 4, fill: '#ffffff', stroke: COL.cloudShade }),
    svg('rect', { x: 110, y: 76, width: 140, height: 16, rx: 6, fill: '#ece9f2', stroke: COL.cloudShade }),
    svg('rect', { x: 210, y: 112, width: 120, height: 30, rx: 8, fill: '#d6d2e2', stroke: COL.cloudShade }),
    arrow(390, 168, 300, 126, COL.parcel, 2.5),
    arrow(290, 120, 170, 66, COL.parcel, 2.5),
    arrow(160, 60, 60, 30, COL.parcel, 2),
    small(396, 98, 'warm, moist air', { anchor: 'end', fill: COL.parcel }),
    small(6, 160, 'cold, heavy air', { fill: COL.coldInk }),
    small(330, ground + 18, 'the front, on the ground', { anchor: 'middle', fill: '#fff' }),
    small(80, 62, 'high, thin', { soft: true, anchor: 'middle' }),
    small(180, 106, 'middle sheets', { soft: true, anchor: 'middle' }),
    small(270, 156, 'thick, low', { soft: true, anchor: 'middle' }),
    heading(200, 18, 'Seen from far ahead, the cloud comes first'),
    small(6, ground + 18, '← hundreds of km ahead', { fill: '#fff' }),
  );
  return { node: d.node };
};
