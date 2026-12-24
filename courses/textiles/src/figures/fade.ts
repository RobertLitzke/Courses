// Branch F2: why denim fades. Indigo dyes a yarn from the outside in and
// barely penetrates, so a denim warp yarn is a blue ring around a white core.
// Wear flattens and abrades the top of each yarn; once the abrasion is deeper
// than the ring, the white core shows. A yarn dyed right through (as with
// some other dyes) only lightens a little. The cloth is a 3/1 warp-faced
// twill, so the blue warp covers three quarters of the face. Round,
// illustrative depths: the ring is a fifth of the yarn's radius, and full
// wear grinds away 40 percent of it.
// A marquee and a playground: the reader should be able to work out that the
// white is there from the start, inside the yarn, and shows once wear has gone
// deeper than the dye. Rub the cloth by hand or with the slider; one yarn,
// cut across, shows how deep the wear has got.
// Goal 'fade': ring-dyed yarn worn until the core shows over half the face.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { rnd } from './cloth-art';
import { COL, figure, pills, slider } from './kit';
import { LOOK, stitch, yarn, type Pt } from './look';

export const RING = 0.2;
export const MAX_DEPTH = 0.4;

/** Share of a warp yarn's visible top that has been worn through to the white core. */
export const whiteShare = (wear: number, ring: boolean) => {
  if (!ring) return 0;
  const d = (wear / 100) * MAX_DEPTH;
  if (d <= RING) return 0;
  // The worn flat is a chord at depth d into a yarn of radius 1; the white part is the chord through the core.
  const core = 1 - RING;
  const into = d - RING;
  const flat = Math.sqrt(2 * d - d * d);
  return Math.sqrt(Math.max(0, 2 * core * into - into * into)) / flat;
};

const [W, H] = [400, 330];
const [WHITE, BLUE] = ['#f1ebdc', '#3b5ea8'];
/** The cloth: its corner, the threads across and down, and the space each takes. */
const [CX, CY, COLS, ROWS, P] = [12, 36, 11, 13, 21];
/** The yarn cut across: its middle and radius. */
const [YX, YY, R] = [320, 128, 62];

/** The face of a 3/1 twill: each warp passes over three wefts and under one, a step along in each row. */
function twill(c: Ctx, wear: number, ring: boolean): void {
  c.save();
  c.beginPath();
  c.rect(CX, CY, COLS * P, ROWS * P);
  c.clip();
  c.fillStyle = '#0a0f2c';
  c.fillRect(CX, CY, COLS * P, ROWS * P);
  yarn(c, Array.from({ length: ROWS }, (_, j): Pt[] => [[CX - 6, CY + (j + 0.5) * P], [CX + COLS * P + 6, CY + (j + 0.5) * P]]), 14, WHITE);
  const floats: [number, number][] = [];
  for (let i = 0; i < COLS; i++) for (let j = -4; j < ROWS; j++) if ((((i - j) % 4) + 4) % 4 === 0) floats.push([i, j + 1]);
  const pale = (ring ? 0.15 : 0.12) * (wear / 100);
  const body = blend(BLUE, WHITE, pale);
  yarn(c, floats.map(([i, j]): Pt[] => [[CX + (i + 0.5) * P, CY + j * P + 3], [CX + (i + 0.5) * P, CY + (j + 3) * P - 3]]), 16.5, body, { edge: 3 });
  // Where the top is ground flat: the white core, as wide as it shows, in loose fibers.
  const ws = whiteShare(wear, ring);
  if (ws > 0) {
    const paths = [0, 1].map(() => new Path2D());
    floats.forEach(([i, j], f) => {
      const [x, y0, y1] = [CX + (i + 0.5) * P, CY + j * P + 2, CY + (j + 3) * P - 2];
      for (let k = 0; k < 9; k++) {
        const across = (k / 8 - 0.5) * 16 * ws;
        // Ragged: the middle of the float is worn first, and its ends last.
        const cut = (8 + 14 * (1 - ws)) * (0.3 + Math.abs(k - 4) / 5 + rnd(f * 9 + k) * 0.5);
        paths[k % 2].moveTo(x + across, y0 + cut);
        paths[k % 2].lineTo(x + across + 0.8, y1 - cut * (0.7 + rnd(f + k * 7) * 0.5));
      }
    });
    c.lineCap = 'round';
    c.lineWidth = 0.9 + 1.9 * ws;
    c.strokeStyle = WHITE;
    c.stroke(paths[0]);
    c.strokeStyle = '#d5cfc6';
    c.stroke(paths[1]);
  } else if (wear > 0) {
    // Not yet through: a soft lighter bloom on the top of each float.
    c.strokeStyle = mix(body, WHITE, 0.5, 0.2 + 0.4 * (wear / 100));
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    for (const [i, j] of floats) { c.moveTo(CX + (i + 0.5) * P, CY + j * P + 14); c.lineTo(CX + (i + 0.5) * P, CY + (j + 3) * P - 14); }
    c.stroke();
  }
  c.restore();
}

/** One warp yarn cut across, as the fibers in it, ground flat to `depth` of its radius. */
function section(c: Ctx, depth: number, ring: boolean): void {
  const flat = YY - R + depth * R;
  c.save();
  c.beginPath();
  c.rect(YX - R - 4, flat, 2 * R + 8, 2 * R + 8);
  c.clip();
  c.fillStyle = '#1b2247';
  c.beginPath(); c.arc(YX, YY, R, 0, 7); c.fill();
  if (ring) { c.fillStyle = '#8f8a88'; c.beginPath(); c.arc(YX, YY, R * (1 - RING), 0, 7); c.fill(); }
  const s = 9.4;
  for (let row = -9; row <= 9; row++) for (let col = -9; col <= 9; col++) {
    const [x, y] = [(col + (row % 2 ? 0.5 : 0)) * s, row * s * 0.88];
    const far = Math.hypot(x, y) / R;
    if (far > 0.95) continue;
    const dye = ring && far < 1 - RING ? WHITE : BLUE;
    c.fillStyle = ramp(c, YX + x - 4, YY + y - 4, YX + x + 4, YY + y + 5, [[0, mix(dye, '#ffffff', 0.5)], [0.45, dye], [1, mix(dye, '#0d1130', 0.45)]]);
    c.beginPath(); c.arc(YX + x, YY + y, 4.5, 0, 7); c.fill();
  }
  c.restore();
}

export const fadeFigure = figure(['fade'], (_ctx, t) => {
  let wear = 0;
  let ring = true;
  const art = stage(W, H, (c) => {
    art.still(c, 'ground', (d) => {
      d.fillStyle = ramp(d, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
      d.fillRect(0, 0, W, H);
      glow(d, YX, YY - 20, 150, '#7088d8', 0.4);
      d.fillStyle = fade('#000000', 0.3);
      d.fillRect(CX + 3, CY + 4, COLS * P, ROWS * P);
    });
    twill(c, wear, ring);
    section(c, (wear / 100) * MAX_DEPTH, ring);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  const paint = () => {
    const ws = whiteShare(wear, ring);
    const d = (wear / 100) * MAX_DEPTH * R;
    const flat = YY - R + d;
    const rim = Array.from({ length: 33 }, (_, i): Pt => { const a = Math.PI + (i / 32) * Math.PI; return [YX + R * Math.cos(a), YY + R * Math.sin(a)]; }).filter(([, y]) => y < flat);
    redraw(g,
      LOOK.cream(12, 23, wear === 0 ? 'New cloth' : ws ? 'White shows' : 'Worn', { as: 'title' }), LOOK.pale(CX + COLS * P, 23, 'its face, magnified', { anchor: 'end' }),
      LOOK.cream(YX, 23, 'One warp yarn,', { anchor: 'middle' }), LOOK.pale(YX, 38, 'cut across', { anchor: 'middle' }),
      ...(d > 1 ? [stitch(rim.map(([x, y]): Pt => [Number(x.toFixed(1)), Number(y.toFixed(1))]), LOOK.color.cream, { wide: 1.4, opacity: 0.8 }), LOOK.cream(YX, flat - 5, 'worn flat', { anchor: 'middle', edge: '#1b2454' })] : []),
      LOOK.cream(YX, YY + R + 21, ring ? 'indigo ring, white core' : 'dyed right through', { anchor: 'middle' }),
      LOOK.cream(YX, 262, `${Math.round(ws * 100)}%`, { as: 'figure', anchor: 'middle' }),
      LOOK.pale(YX, 281, 'of each worn yarn', { anchor: 'middle' }), LOOK.pale(YX, 296, 'shows white', { anchor: 'middle' }));
    art.paint();
    f.readout.textContent = !ring
      ? 'Dyed right through, the yarn stays dark however much is worn away. Only the surface roughens a little.'
      : ws === 0
        ? (wear === 0 ? 'New denim: only the blue outside of each warp yarn shows on the face. Rub the cloth to wear it.' : 'The wear is still inside the blue ring, so the cloth only softens and lightens slightly.')
        : `The wear has cut through the ring into the white core, which now shows across ${Math.round(ws * 100)}% of each worn yarn. This is how knees and creases fade first.`;
    if (ring && ws >= 0.5) t.done();
  };

  const s = slider('Wear', { min: 0, max: 100, step: 1, value: wear, show: (v) => `${v}%`, onInput: (v) => { wear = v; paint(); }, color: 'you' });
  const c = pills('Dye', { options: ['Indigo, ring-dyed', 'Dyed right through'], value: 0, color: COL.indigo, onInput: (i) => { ring = i === 0; paint(); } });
  // Rubbing the cloth itself wears it: about 14 units of rubbing to a percent.
  let grip: { x: number; y: number; far: number } | null = null;
  const at = (e: PointerEvent) => { const r = art.svg.getBoundingClientRect(); const k = W / (r.width || 1); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k] as const; };
  art.svg.style.touchAction = 'pan-y';
  art.svg.addEventListener('pointerdown', (e) => { const [x, y] = at(e); if (x < CX + COLS * P && !s.input.disabled) { grip = { x, y, far: 0 }; art.svg.setPointerCapture?.(e.pointerId); } });
  art.svg.addEventListener('pointermove', (e) => {
    if (!grip) return;
    const [x, y] = at(e);
    grip.far += Math.hypot(x - grip.x, y - grip.y);
    [grip.x, grip.y] = [x, y];
    if (grip.far >= 14 && wear < 100) { s.set(Math.min(100, wear + Math.floor(grip.far / 14))); grip.far %= 14; }
  });
  for (const end of ['pointerup', 'pointercancel']) art.svg.addEventListener(end, () => { grip = null; });
  f.controls.append(s.node, c.node);
  paint();
  return f.node;
});
