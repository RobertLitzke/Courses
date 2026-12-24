// Panning: swinging the camera with a moving bird while the shutter is open.
// What smears is whatever moves across the sensor: the background by as much
// as the camera turned, the bird by the difference between its speed and the
// camera's. Matched, the bird is sharp and the trees behind it are streaks,
// the picture that says "fast" better than a frozen one does.
//
// The reader should be able to work out that whatever moves across the sensor
// smears, so matching the bird's speed moves the smear from the bird to the
// trees. Drawn, not photographed: a row of trunks and spires, so the streaks
// read at once, and a swallow. Under it, the bird's speed and the camera's
// swing as two arrows, and the difference between them.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, figure, frame, seconds, shutterSlider, slider } from './kit';
import { CARD, LOOK } from './look';
import { print } from './print';
import { rule } from './strips';

const W = 760;
const H = 400;
/** How far the bird crosses the frame in a second, in canvas pixels (a swallow at 30 m, 600 mm). */
const BIRD = 900;
const COPIES = 24;

function drawTrees(): HTMLCanvasElement | null {
  const c = document.createElement('canvas');
  c.width = W * 3;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#b9cbd8');
  sky.addColorStop(0.7, '#e9e6da');
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, H);
  const rng = makeRng(7);
  // Three rows of conifers, nearer ones darker, each on its own ground.
  for (const [n, base, tall, colors] of [
    [120, 0.72, 0.42, ['#a9bcbb', '#9db3b1']],
    [80, 0.8, 0.52, ['#6f8f83', '#7d9a8b', '#648377']],
    [46, 0.9, 0.62, ['#2f4f43', '#3a5c4a', '#294438']],
  ] as const) {
    g.fillStyle = colors[0];
    g.fillRect(0, H * base - 6, c.width, H);
    for (let i = 0; i < n; i++) {
      const x = ((i + rng() * 0.9) / n) * c.width;
      const h = H * tall * (0.55 + rng() * 0.45);
      const y = H * base;
      const half = h * (0.13 + rng() * 0.05);
      g.fillStyle = colors[Math.floor(rng() * colors.length)];
      g.beginPath();
      g.moveTo(x, y - h);
      for (let k = 1; k <= 6; k++) { g.lineTo(x + (half * k) / 6, y - h + (h * k) / 6.6); g.lineTo(x + (half * k) / 9, y - h + (h * k) / 6.6 - 3); }
      for (let k = 6; k >= 1; k--) { g.lineTo(x - (half * k) / 9, y - h + (h * k) / 6.6 - 3); g.lineTo(x - (half * k) / 6, y - h + (h * k) / 6.6); }
      g.fill();
      g.fillStyle = '#5a4636';
      if (base > 0.85) g.fillRect(x - 5, y - h * 0.12, 10, h * 0.14);
    }
  }
  // A few pale birch trunks: the brightest streaks.
  for (let i = 0; i < 26; i++) {
    const x = ((i + rng()) / 26) * c.width;
    const w = 5 + rng() * 6;
    g.fillStyle = '#ece8dc';
    g.fillRect(x, H * (0.2 + rng() * 0.2), w, H * 0.7);
    g.fillStyle = '#4b463f';
    for (let k = 0; k < 7; k++) g.fillRect(x, H * (0.42 + rng() * 0.45), w * (0.4 + rng() * 0.5), 3);
  }
  const grass = g.createLinearGradient(0, H * 0.88, 0, H);
  grass.addColorStop(0, '#8d9a62');
  grass.addColorStop(1, '#6d7a4a');
  g.fillStyle = grass;
  g.fillRect(0, H * 0.89, c.width, H * 0.11);
  return c;
}

/** A barn swallow flying right, some 170 wide, its middle at (x, y). */
function drawBird(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  const fill = (color: string, path: () => void) => { g.fillStyle = color; g.beginPath(); path(); g.fill(); };
  // The far wing, the forked tail, the body, the near wing.
  fill('#16243f', () => { g.moveTo(14, -8); g.quadraticCurveTo(4, -56, -44, -92); g.quadraticCurveTo(-22, -40, -14, -6); });
  fill('#1b2c50', () => { g.moveTo(-28, -4); g.lineTo(-104, -20); g.quadraticCurveTo(-70, -4, -52, 2); g.quadraticCurveTo(-72, 8, -98, 22); g.quadraticCurveTo(-56, 18, -28, 10); });
  fill('#ead7bd', () => { g.moveTo(52, 2); g.quadraticCurveTo(26, 24, -34, 8); g.lineTo(-20, -6); g.quadraticCurveTo(20, -14, 52, 2); });
  fill('#22386a', () => { g.moveTo(58, -4); g.quadraticCurveTo(44, -20, 24, -16); g.quadraticCurveTo(-10, -16, -36, 0); g.quadraticCurveTo(0, 6, 30, 2); g.quadraticCurveTo(48, 4, 58, -4); });
  fill('#a8502c', () => { g.moveTo(58, -3); g.quadraticCurveTo(50, 12, 32, 8); g.quadraticCurveTo(40, -2, 58, -3); });
  fill('#1d1f24', () => { g.moveTo(56, -7); g.lineTo(70, -2); g.lineTo(56, 0); });
  fill('#0d0f13', () => g.arc(47, -8, 2.8, 0, 7));
  fill('#1c2f5a', () => { g.moveTo(22, -8); g.quadraticCurveTo(8, 40, -62, 78); g.quadraticCurveTo(-30, 34, -18, 0); });
  g.strokeStyle = '#4a66a3';
  g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(8 - k * 6, 6); g.quadraticCurveTo(-8 - k * 6, 32, -48 + k * 4, 62 - k * 8); g.stroke(); }
  g.restore();
}

export const panFigure = figure(['pan'], (_ctx, t) => {
  const canvas = el('canvas.shot', { width: W, height: H, role: 'img', 'aria-label': 'A bird flying past a line of trees' }) as HTMLCanvasElement;
  const { node, caption, strip } = print(canvas, { strip: 76 });
  const f = frame({ drawing: node, lines: 3 });
  const { ink, soft } = LOOK;
  f.node.classList.add('shot-body');
  const trees = drawTrees();
  const g = canvas.getContext?.('2d') ?? null;

  let shutter = 1 / 1000;
  let pan = 0; // the camera's swing, as a share of the bird's speed

  const paint = () => {
    const travel = BIRD * shutter; // the bird's path while the shutter is open, px
    const bg = pan * travel; // how far the trees slide across the sensor
    const bird = Math.abs(1 - pan) * travel; // how far the bird does
    caption.textContent = `600 mm · ${seconds(shutter)} · ${pan === 0 ? 'camera still' : `panning at ${Math.round(pan * 100)}% of the bird's speed`}`;
    if (g && trees) {
      g.globalAlpha = 1;
      g.clearRect(0, 0, W, H);
      const steps = bg > 1 ? COPIES : 1;
      for (let i = 0; i < steps; i++) {
        g.globalAlpha = 1 / (i + 1); // running average: each copy weighs the same
        g.drawImage(trees, -W + (steps > 1 ? (i / (steps - 1) - 0.5) * bg : 0), 0);
      }
      const bsteps = bird > 1 ? COPIES : 1;
      const layer = document.createElement('canvas');
      layer.width = W;
      layer.height = H;
      const lg = layer.getContext('2d')!;
      drawBird(lg, W / 2, H * 0.45);
      // The smeared bird is the average of its copies, transparent around them
      // (source-over at 1/(i+1) on a clear canvas is a running average).
      const sum = document.createElement('canvas');
      sum.width = W;
      sum.height = H;
      const sg = sum.getContext('2d')!;
      for (let i = 0; i < bsteps; i++) {
        sg.globalAlpha = 1 / (i + 1);
        sg.drawImage(layer, bsteps > 1 ? (i / (bsteps - 1) - 0.5) * bird : 0, 0);
      }
      g.globalAlpha = 1;
      g.drawImage(sum, 0, 0);
    }
    // The bird's speed and the camera's, as arrows on one scale; what is left over smears the bird.
    const [x0, full] = [98, 200];
    const arrow = (y: number, share: number, color: string) => (share < 0.02
      ? svg('circle', { cx: x0 + 3, cy: y, r: 3.5, fill: color })
      : svg('path', { d: `M${x0} ${y - 5}H${(x0 + share * full - 12).toFixed(1)}v-4l12 9l-12 9v-4H${x0}Z`, fill: color }));
    const end = x0 + full;
    const cam = x0 + pan * full;
    redraw(
      strip,
      Math.abs(cam - end) > 3 && svg('rect', { x: Math.min(cam, end), y: 6, width: Math.abs(cam - end), height: 50, fill: COL.time, opacity: 0.2 }),
      rule(end, 6, end, 56, COL.ink, 1.2, 0.7, '3 3'),
      ink(x0 - 8, 22, 'the bird', { anchor: 'end' }), arrow(18, 1, COL.subject),
      ink(x0 - 8, 48, 'your swing', { anchor: 'end', color: CARD.time }), arrow(44, pan, COL.time),
      soft(x0, 71, bird < 3 && bg > 30 ? 'matched: the bird stays put on the sensor' : bird < 3 && pan > 0.95 && pan < 1.05 ? 'matched, but the shutter is too fast to streak the trees' : bird < 3 ? 'too short a time for the gap to show' : 'the gap between them smears the bird', { color: bird < 3 && bg > 30 ? CARD.focus : LOOK.color.ink }),
    );
    f.readout.textContent = `The bird smears ${bird.toFixed(0)} pixel${bird.toFixed(0) === '1' ? '' : 's'} and the trees ${bg.toFixed(0)}. ` +
      (bird < 3 && bg > 30 ? 'A sharp bird on streaked trees: that is a pan.'
        : bird < 3 ? 'Frozen, bird and trees alike.'
          : pan > 0.05 ? 'The camera is swinging, but not with the bird.' : 'The bird smears across sharp trees.');
    if (t.goal === 'pan' && bird < 4 && bg > 30) t.done();
  };

  f.controls.append(
    shutterSlider(shutter, (v) => { shutter = v; paint(); }).node,
    slider('Pan', { min: 0, max: 1.4, step: 0.05, value: 0, show: (v) => (v === 0 ? 'still' : `${Math.round(v * 100)}% of the bird`), onInput: (v) => { pan = v; paint(); }, color: 'time' }).node,
  );
  paint();
  return f.node;
});
