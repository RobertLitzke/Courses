// Celilo Falls in three states, cut open along the river: at low water, in the
// June flood, and under the lake since 1957. What it is for: see that the step
// is the height of the ledge less the height of the water below it, so a flood
// or a dam drowns the falls without touching the rock.

import { svg } from 'didactics/dom';
import { arrow } from 'didactics/draw';
import { hachures, INK, LOOK, NIGHT, type Pt } from './look';
import { patch, rule, run } from './pieces';

const W = 400;

export const fallsStill = () => {
  const s = LOOK.still(W, 292, LOOK.dusk);
  const { cream, pale } = LOOK;
  // Water levels in drawing units, above the ledge and below it.
  const panels = [
    { title: 'Low water', when: 'autumn', note: ['a drop of', 'several meters'], above: 130, below: 178 },
    { title: 'June flood', when: 'snowmelt', note: ['the narrows below', 'back the river up'], above: 104, below: 112 },
    { title: 'Since 1957', when: 'The Dalles Dam', note: ['the ledge is still', 'there, under a lake'], above: 72, below: 72 },
  ];
  const [pw, gap, foot, ledge] = [130, 5, 236, 62];
  const [upper, middle, lower] = ['#5aa6c6', '#4792b5', '#357c9f'];
  panels.forEach((p, i) => {
    const x0 = i * (pw + gap);
    const X = (x: number) => x0 + x;
    const flat = p.above === p.below;
    const rock: Pt[] = [[X(0), 212], [X(20), 215], [X(ledge - 12), 213], [X(ledge - 6), 190], [X(ledge - 4), 160], [X(ledge), 146], [X(ledge + 12), 141], [X(pw), 137]];
    const water: Pt[] = flat ? [[X(0), p.below], [X(pw), p.below]] : [[X(0), p.below], [X(ledge - 13), p.below], [X(ledge - 9), p.below - (p.below - p.above) * 0.45], [X(ledge - 3), p.above + 3], [X(ledge + 5), p.above], [X(pw), p.above]];
    const under = (d: number) => [...water.map(([x, y]): Pt => [x, Math.min(foot, y + d)]), [X(pw), foot] as Pt, [X(0), foot] as Pt];
    const top = (x: number) => { for (let k = 1; k < rock.length; k++) if (x <= rock[k][0]) { const [a, b] = [rock[k - 1], rock[k]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return 137; };
    s.svg.append(
      patch(under(0), upper), ...(p.below < 150 || flat ? [patch(under(36), middle)] : []), ...(flat ? [patch(under(72), lower)] : []),
      patch([...rock, [X(pw), 292], [X(0), 292]], '#2f4c53'), hachures(top, X(3), X(pw - 3), { color: INK.pale, every: 6, long: 10 }), run(rock, INK.cream, 1.4),
      run(water, '#eefaf7', 2.2),
      cream(X(pw / 2), 20, p.title, { as: 'title', anchor: 'middle' }), pale(X(pw / 2), 36, p.when, { anchor: 'middle' }),
      ...p.note.map((t, k) => cream(X(pw / 2), 258 + k * 15, t, { anchor: 'middle' })),
      arrow(X(pw - 6), p.above - 11, X(pw - (flat ? 26 : 42)), p.above - 11, NIGHT.flow, flat ? 1.6 : 2.4), 
    );
    if (i) s.svg.append(rule(x0 - gap / 2, 0, x0 - gap / 2, 292, '#072632', gap));
    if (i < 2) {
      // The step, measured from one level to the other.
      s.svg.append(rule(X(12), p.above, X(ledge - 2), p.above, NIGHT.flow, 1, { 'stroke-dasharray': '3 3' }), run([[X(12), p.above], [X(20), p.above], [X(16), p.above], [X(16), p.below], [X(12), p.below], [X(20), p.below]], NIGHT.flow, 1.8), cream(X(8), p.above - (i ? 8 : 32), i ? 'a small step' : 'the step', { color: NIGHT.flow }));
    }
    if (i === 0) {
      // A fishing platform out over the eddy, a fisher, and a dip net on its long pole.
      s.svg.append(
        rule(X(ledge + 14), 125, X(ledge - 28), 125, '#d9c08a', 3.2), rule(X(ledge + 10), 126, X(ledge + 10), 141, '#d9c08a', 2), rule(X(ledge - 8), 126, X(ledge + 1), 145, '#d9c08a', 1.6),
        svg('circle', { cx: X(ledge - 14), cy: 107, r: 3, fill: INK.cream }), rule(X(ledge - 14), 110, X(ledge - 14), 124, INK.cream, 3.4),
        rule(X(ledge - 16), 113, X(ledge - 32), 184, INK.cream, 1.4), svg('path', { d: `M${X(ledge - 39)},184h13l-3,11h-7z`, fill: 'none', stroke: INK.cream, 'stroke-width': 1.3 }),
      );
    }
  });
  s.svg.append(pale(394, 91, 'Lake Celilo', { anchor: 'end', color: '#062732' }));
  return { node: s.node };
};
