// Lesson 18, a marquee: what happens in a Jacquard head on one pick. The
// reader should be able to follow a hole in the card to the thread it lifts,
// and work out why a blank leaves its thread down. Six hooks stand in for the
// hundreds of a real head, seen from the side: each needle lies across the
// head and holds one hook. The card is pressed against the needles. Where it
// has a hole the needle passes in and its hook stays over a blade of the
// griffe, which rises and takes hook, cord and warp thread with it. Where it
// is blank the needle is pushed back, moves its hook off the blade, and that
// thread stays down. Tap the card to punch it differently, and drag to work
// one pick; it opens with the pick made, so the picture says it all unplayed.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { slider } from './kit';
import { LIT, LOOK, yarn } from './look';

/** Which of the six threads this card lifts, as the figure opens. */
export const CARD = [true, false, true, true, false, true];

const [W, H] = [400, 372];
const N = CARD.length;
const hookX = (i: number) => 116 + i * 39;
const needleY = (i: number) => 126 + i * 19;
const [HEAD, BLADE, FOOT, EYE] = [92, 94, 244, 312];
const [CARD_X, PUSH, LIFT] = [352, 11, 32];
const [STEEL, BRASS] = ['#b7c0d6', '#d6ae62'];

const ease = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
/** Where each part is, `at` 0 to 1 through a pick: the card comes in, then the griffe rises, then the shuttle goes through. */
const parts = (at: number) => ({ press: ease(at / 0.36), rise: ease((at - 0.42) / 0.34), throw: ease((at - 0.76) / 0.24) });

function paint(c: Ctx, card: readonly boolean[], at: number): void {
  const { press, rise, throw: thrown } = parts(at);
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, 210, 130, 230, '#6f86d6', 0.34, 0.85);
  const cardX = CARD_X + 16 * (1 - press);
  const lift = LIFT * rise;
  const wire = (dye: string, w: number, draw: () => void) => {
    c.lineCap = c.lineJoin = 'round';
    for (const [color, wide, off] of [[fade('#0a0d26', 0.6), w + 1.8, 0], [mix(dye, '#0d1130', 0.35), w, 0], [dye, w * 0.6, -0.5], [mix(dye, '#ffffff', 0.6), w * 0.22, -0.9]] as const) {
      c.save();
      c.translate(off, off);
      c.strokeStyle = color;
      c.lineWidth = wide;
      c.beginPath();
      draw();
      c.stroke();
      c.restore();
    }
  };
  // The lowered and the raised threads' lines, and the shuttle in the shed between them.
  if (thrown > 0) {
    const x = 26 + thrown * 184;
    const y = EYE - LIFT / 2;
    c.fillStyle = ramp(c, 0, y - 6, 0, y + 6, [[0, '#d8b88e'], [0.5, '#a67c53'], [1, '#553c30']]);
    c.beginPath(); c.moveTo(x - 36, y); c.quadraticCurveTo(x - 22, y - 7, x, y - 7); c.quadraticCurveTo(x + 22, y - 7, x + 36, y); c.quadraticCurveTo(x + 22, y + 7, x, y + 7); c.quadraticCurveTo(x - 22, y + 7, x - 36, y); c.fill();
    yarn(c, [[[8, y], [x - 34, y]]], 3, LIT.weft, { edge: 1 });
    c.fillStyle = LIT.weft; c.beginPath(); c.ellipse(x, y, 13, 3, 0, 0, 7); c.fill();
  }
  // Cords from the hooks down to the eye that holds each warp thread, end on.
  card.forEach((up, i) => {
    const raised = up ? lift : 0;
    const off = up ? 0 : -PUSH * press;
    const x = hookX(i);
    yarn(c, [[[x + off, FOOT - raised], [x, EYE - 8 - raised]]], 2.8, '#d9cdb0', { edge: 1.2 });
    wire(STEEL, 1.8, () => { c.moveTo(x + 6, EYE - raised); c.arc(x, EYE - raised, 7.6, 0, 6.3); });
  });
  // The needles, back to front, each with the ring its hook stands in.
  card.forEach((up, i) => {
    const off = up ? 0 : -PUSH * press;
    const y = needleY(i);
    wire(BRASS, 3, () => { c.moveTo(94 + off, y); c.lineTo(CARD_X - 2 + (up ? 13 * press : -PUSH * press), y); });
  });
  // The griffe: a blade under the bend of every hook, all fixed to one frame.
  const by = BLADE - lift;
  c.fillStyle = ramp(c, 0, by - 34, 0, by - 26, [[0, mix(STEEL, '#ffffff', 0.3)], [1, mix(STEEL, '#0d1130', 0.5)]]);
  c.beginPath(); c.roundRect(98, by - 28, 246, 7, 3); c.fill();
  card.forEach((_, i) => {
    const x = hookX(i) + 9;
    c.fillStyle = mix(STEEL, '#0d1130', 0.55);
    c.fillRect(x + 6, by - 22, 2.6, 24);
    c.fillStyle = ramp(c, 0, by, 0, by + 9, [[0, mix(STEEL, '#ffffff', 0.45)], [1, mix(STEEL, '#0d1130', 0.45)]]);
    c.fillRect(x - 4, by, 12.6, 6);
  });
  // The hooks, over their needles' rings.
  card.forEach((up, i) => {
    const raised = up ? lift : 0;
    const off = up ? 0 : -PUSH * press;
    const x = hookX(i) + off;
    const y = HEAD - raised;
    wire(up ? LIT.warp : '#8b93ad', 4.2, () => { c.moveTo(x, FOOT - raised); c.lineTo(x, y + 2); c.arc(x + 5, y + 2, 5, Math.PI, 0); c.lineTo(x + 10, y + 5); });
    wire(BRASS, 2.4, () => { c.moveTo(x + 5, needleY(i)); c.ellipse(x, needleY(i), 5.4, 3.6, 0, 0, 6.3); });
  });
  card.forEach((up, i) => {
    const y = EYE - (up ? lift : 0);
    const dye = up ? LIT.warp : '#8b93ad';
    const body = c.createRadialGradient(hookX(i) - 1.6, y - 2, 0.5, hookX(i), y, 5.4);
    body.addColorStop(0, mix(dye, '#ffffff', 0.6)); body.addColorStop(0.5, dye); body.addColorStop(1, mix(dye, '#0d1130', 0.5));
    c.fillStyle = body;
    c.beginPath(); c.arc(hookX(i), y, 5.4, 0, 7); c.fill();
  });
  // The card, turned a little so its holes can be seen, with the needles that go in cut off by its face.
  const [top, tall] = [needleY(0) - 15, (N - 1) * 19 + 30];
  c.fillStyle = fade('#070a20', 0.4); c.fillRect(cardX + 4, top + 4, 33, tall);
  c.fillStyle = ramp(c, cardX, 0, cardX + 33, 0, [[0, '#c9b07c'], [0.12, '#f6e9c9'], [1, '#e0cc9f']]);
  c.beginPath(); c.roundRect(cardX, top, 33, tall, 2.5); c.fill();
  card.forEach((up, i) => {
    const y = needleY(i);
    c.beginPath(); c.arc(cardX + 16, y, 6.4, 0, 7);
    if (up) {
      c.fillStyle = '#141a44'; c.fill();
      if (press > 0.6) { c.fillStyle = BRASS; c.beginPath(); c.arc(cardX + 16, y, 2.6, 0, 7); c.fill(); }
    } else { c.strokeStyle = fade('#8f7a4c', 0.75); c.lineWidth = 1; c.setLineDash([2.5, 2.5]); c.stroke(); c.setLineDash([]); }
  });
}

export function jacquardStill(): { node: HTMLElement } {
  const card = [...CARD];
  let at = 1;
  const art = stage(W, H, (c) => paint(c, card, at), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  const draw = () => {
    const { press, rise, throw: thrown } = parts(at);
    const ups = card.flatMap((up, i) => (up ? [i + 1] : []));
    redraw(g,
      LOOK.cream(12, 22, at < 0.05 ? 'Between picks' : rise < 0.02 ? 'The card presses in' : thrown < 0.02 ? 'The griffe rises' : 'The shuttle goes through', { as: 'title' }),
      LOOK.cream(388, 254, 'The card,', { anchor: 'end' }), LOOK.pale(388, 268, 'tap to', { anchor: 'end' }), LOOK.pale(388, 282, 'punch', { anchor: 'end' }),
      LOOK.cream(12, 74, 'The griffe,'), LOOK.pale(12, 88, 'a set of bars'), LOOK.pale(12, 102, 'that rises'),
      LOOK.cream(12, 148, 'Needles,'), LOOK.pale(12, 162, 'one to'), LOOK.pale(12, 176, 'a hook'),
      LOOK.cream(12, 222, 'Hooks'),
      LOOK.pale(12, 258, 'cords'),
      LOOK.cream(12, 343, 'Warp threads, end on'), LOOK.pale(12, 358, rise > 0.02 ? `${ups.length} raised, ${N - ups.length} down` : 'all level'),
      ...card.map((up, i) => LOOK.cream(hookX(i) + 14, EYE + 5 - (up ? LIFT * rise : 0), String(i + 1), { color: up ? LOOK.color.cream : LOOK.color.pale })),
      ...(rise > 0.95 ? [LOOK.pale(388, 343, 'the gap between them', { anchor: 'end' }), LOOK.pale(388, 358, 'is the shed', { anchor: 'end' })] : []),
    );
    art.paint();
    const list = (v: number[]) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} and ${v.at(-1)}`);
    const downs = card.flatMap((up, i) => (up ? [] : [i + 1]));
    f.readout.textContent = at < 0.05
      ? 'Every hook stands with its bend over a bar of the griffe. Nothing yet says which threads will rise. That is up to the card.'
      : rise < 0.02
        ? `${ups.length ? `At a hole (${list(ups)}) the needle goes in and its hook stays put.` : 'There are no holes.'} ${downs.length ? `At a blank (${list(downs)}) the card pushes the needle back${press > 0.6 ? ', and the needle has pushed its hook off the bar' : ''}.` : 'There are no blanks.'}`
        : `The griffe rises and takes the hooks still over it. ${ups.length ? `Threads ${list(ups)} go up` : 'No thread goes up'}${downs.length ? `; the bars pass hooks ${list(downs)} by, and their threads stay down.` : ', and none stays down.'} ${ups.length && downs.length ? 'The shuttle goes between them.' : 'With no gap between them, the weft cannot be woven in.'}`;
  };

  card.forEach((_, i) => {
    const hit = svg('rect', { x: CARD_X - 10, y: needleY(i) - 9.5, width: W - CARD_X + 10, height: 19, fill: 'transparent', role: 'button', tabindex: 0, style: 'cursor:pointer', 'aria-label': `Hole ${i + 1}` });
    const punch = () => { card[i] = !card[i]; hit.setAttribute('aria-pressed', String(card[i])); draw(); };
    hit.setAttribute('aria-pressed', String(card[i]));
    hit.addEventListener('click', punch);
    hit.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); punch(); } });
    art.svg.append(hit);
  });
  const s = slider('One pick', { min: 0, max: 100, step: 1, value: 100, show: (v) => (v < 5 ? 'waiting' : v < 42 ? 'card in' : v < 77 ? 'griffe up' : 'shuttle through'), color: 'you', onInput: (v) => { at = v / 100; draw(); } });
  f.controls.append(s.node);
  draw();
  return { node: f.node };
}
