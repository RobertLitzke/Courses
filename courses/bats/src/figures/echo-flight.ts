// Lesson 1's showpiece: fly a pitch-dark cellar on echoes alone. What comes
// back from each call, and when, is worked out in echo-room.ts and drawn for
// every pixel in echo-room-shader.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { shade } from '../../../../models/diagram-art/src/gl';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { flyOn, HALF, ROWS, setOut, touches, type Bat, type Flight } from './echo-room';
import { H, paintBat, paintLines, paintPlan, tally, W } from './echo-room-art';
import { CELLAR, LENS, MOST, VIEW } from './echo-room-shader';
import { figure, frame, pills, slider } from './kit';
import { NIGHT } from './look';

/** How many times slower than life it plays. */
const SLOW = 10;
const BATS: readonly Bat[] = ['as it is', 'ears plugged', 'mouth shut'];
const PALE = '#cdbfe8';

// What the reader should be able to work out: all a bat knows of a dark room
// is what its own calls bring back, for a moment each, so it needs voice and
// ears, and has to call often enough that the next look comes before the last
// has faded and before it reaches the wires. So: one view with nothing in it
// but echoes, a wing's width to steer through, how often it calls, and what
// was done to it. Why a bat does not call fast all the time is lesson 4's.
export const echoFlightFigure = figure(['through'], (ctx, t) => {
  let rate = 5;
  let bat: Bat = 'as it is';
  let room = 1;
  let f: Flight = setOut(room, bat, rate);
  let cam = 0;
  let on = false;
  /** The slowest and fastest it has called on this flight, a second. */
  let used: [number, number] = [rate, rate];

  const glass = shade(CELLAR);
  /** How finely the view is worked out while it moves: coarser on a phone that falls behind. Standing still it is always fine. */
  let fine = 0.9;
  let slowly = 0;
  const art: Stage = stage(W, H, (c) => {
    if (glass) {
      const k = Math.min(2, c.getTransform().a) * (on ? fine : 0.95);
      const calls = Array.from({ length: MOST }, (_, i) => f.calls[f.calls.length - 1 - i]);
      const values: Record<string, number | number[]> = { eye: [f.x, f.z, f.vx * 0.13], cam, 'gaps[0]': [...f.gaps] };
      calls.forEach((q, i) => { values[`calls[${i}]`] = q ? [q.x, q.z, f.t - q.at, bat === 'as it is' ? 1 : 0] : [0, -99, 9, 0]; });
      ROWS.forEach((_, i) => { const w = f.touched[i]; values[`hits[${i}]`] = typeof w === 'number' ? [w, Math.exp(-(f.t - f.when[i]) / 0.12)] : [9, 0]; });
      c.imageSmoothingQuality = 'high';
      c.drawImage(glass.draw(Math.round(W * k), Math.round(VIEW * k), values), 0, 0, W, VIEW);
    } else paintLines(c, f, cam);
    // A touch: the whole view jolts red for an instant.
    const i = f.touched.length - 1;
    const jolt = typeof f.touched[i] === 'number' ? Math.exp(-(f.t - f.when[i]) / 0.03) : 0;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, VIEW);
    c.clip();
    if (jolt > 0.02) {
      const g = c.createRadialGradient(W / 2, 150, 60, W / 2, 150, 260);
      g.addColorStop(0, 'rgba(255,154,125,0)');
      g.addColorStop(1, `rgba(255,122,92,${(0.6 * jolt).toFixed(3)})`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, VIEW);
    }
    paintBat(c, f, cam, bat);
    c.restore();
    paintPlan(c, f);
  }, 0.35);
  const names = art.svg;
  names.setAttribute('aria-label', 'A dark cellar seen from just behind a flying bat. Stone ribs, casks and hanging wires glow where the bat’s echoes have come back from them. Under it, the same flight from above.');
  const box = frame({ drawing: art.node, lines: 4 });
  const word = svg('g');
  names.append(word);

  const often = () => (used[1] - used[0] < 2 ? `calling ${Math.round(rate)} times a second` : `calling ${Math.round(used[0])} to ${Math.round(used[1])} times a second`);
  const say = (): string => {
    const n = touches(f);
    const count = `${n === 0 ? 'No wires' : n === 1 ? '1 wire' : `${n} wires`} touched`;
    if (!f.over && !on && f.t === 0) {
      return {
        'as it is': 'Everything you see is an echo that has come back to the bat, and it is already fading. Fly, and drag sideways to steer for the gap in each of four rows of wires.',
        'ears plugged': 'The calls still go out (violet) and echoes still come back, but the bat cannot hear them. Fly, and see how it does.',
        'mouth shut': 'The bat’s ears are open, but it makes no call, so nothing comes back. Fly, and see how it does.',
      }[bat];
    }
    if (!f.over) {
      const k = f.touched.length;
      const where = k ? `${count} in ${k} of 4 rows` : 'The first row is still ahead';
      if (bat !== 'as it is') return `${where}. ${bat === 'mouth shut' ? 'With no call there is no echo, and no sign of the wires until one is struck.' : 'The echoes reach the bat and it hears none of them.'}`;
      return `${where}, ${often()}. ${rate < 14 ? 'Each look fades before the next call goes out, and the bat flies on blind.' : rate < 35 ? 'The room flickers: one look has not quite gone when the next arrives.' : 'The next echo is home before the last has faded, and the room holds still.'}`;
    }
    if (bat !== 'as it is') return `${count} in four rows, and the plan shows wires the bat never knew were there. ${bat === 'mouth shut' ? 'Its ears were open and told it nothing, because it made no sound to listen for.' : 'It called all the way down the room and heard nothing come back.'}`;
    if (n) return `${count} in four rows, ${often()}. ${used[1] < 30 ? 'A thin wire answers only from about 2 meters, less than half a second’s flight. Try more calls a second.' : 'A thin wire answers only from about 2 meters, so turn as soon as the row shows.'}`;
    return `Through all four rows without a touch, ${often()}. Now shut the bat’s mouth or plug its ears, and fly the next room.`;
  };
  const write = () => {
    redraw(word,
      words(14, 27, f.over && !touches(f) ? 'Clean through' : tally(f), { as: 'title', color: touches(f) ? NIGHT.hit : undefined }),
      words(W - 12, 26, `${SLOW} times slower than life`, { as: 'note', anchor: 'end', color: PALE }),
      words(14, 304, 'The flight from above', { as: 'note', color: PALE }),
      f.over ? words(W - 12, 304, bat === 'as it is' ? 'teal: wires it heard' : 'rings: wires it never heard', { as: 'note', anchor: 'end', color: bat === 'as it is' ? NIGHT.echo : PALE }) : null,
    );
    box.readout.textContent = say();
  };
  const paint = () => { art.paint(); write(); };

  const go = el('button.btn', { type: 'button' }) as HTMLButtonElement;
  const label = () => { go.textContent = on ? 'Pause' : f.over ? 'Fly again' : f.t ? 'Fly on' : 'Fly'; };
  /** Back to the near end; a room already flown is hung afresh, so that no one can fly it from memory. */
  const back = (fresh: boolean) => {
    if (fresh) room += 1;
    f = setOut(room, bat, rate);
    cam = 0;
    used = [rate, rate];
    label();
    paint();
  };
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const start = () => {
    if (on) return;
    on = true;
    label();
    let last = performance.now();
    let told = -1e9;
    const step = (now: number) => {
      if (!on || ctx.closed.aborted) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      slowly = slowly * 0.9 + (now - last > 24 ? 0.1 : 0);
      if (slowly > 0.6 && fine > 0.5) { fine -= 0.13; slowly = 0; }
      last = now;
      if (visible()) {
        if (keys) f.aim = Math.max(-HALF + 0.35, Math.min(HALF - 0.35, f.aim + keys * dt * 0.6));
        flyOn(f, dt / SLOW, rate);
        cam += (f.x - cam) * Math.min(1, dt * 3.2);
        if (f.over) on = false;
        art.paint();
        if (f.over) {
          label();
          write();
          if (t.goal === 'through' && !touches(f)) t.done();
          return;
        }
        if (now - told > 200) { told = now; write(); }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  go.addEventListener('click', () => {
    if (on) { on = false; label(); paint(); return; }
    if (f.over) back(true);
    start();
  });

  // ---- Steering: a drag sideways, as far as the bat should move at the next row; up and down still scrolls the page ----
  let keys = 0;
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'ew-resize';
  art.node.tabIndex = 0;
  art.node.setAttribute('aria-label', 'The bat. Left and right arrows steer it.');
  let grip: [number, number] | null = null;
  art.node.addEventListener('pointerdown', (e) => { grip = [e.clientX, f.aim]; art.node.setPointerCapture?.(e.pointerId); });
  art.node.addEventListener('pointermove', (e) => {
    if (!grip || f.over) return;
    const unit = (art.node.clientWidth || W) / W;
    f.aim = Math.max(-HALF + 0.35, Math.min(HALF - 0.35, grip[1] + (e.clientX - grip[0]) / unit / (LENS / 2.2)));
  });
  for (const end of ['pointerup', 'pointercancel']) art.node.addEventListener(end, () => { grip = null; });
  art.node.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { keys = d; e.preventDefault(); } });
  for (const end of ['keyup', 'blur']) art.node.addEventListener(end, () => { keys = 0; });

  const calls = slider('Calls a second', { value: rate, min: 3, max: 100, scale: 'log', show: (v: number) => String(Math.round(v)), color: 'call', onInput: (v: number) => {
    rate = v;
    if (!f.t) { back(false); return; }
    used = [Math.min(used[0], v), Math.max(used[1], v)];
    if (!on) write();
  } });
  const done = pills('Block', { options: ['nothing', 'ears', 'mouth'], value: 0, color: 'call', onInput: (i: number) => {
    bat = BATS[i];
    on = false;
    back(f.t > 0);
  } });
  done.node.style.gridTemplateColumns = 'auto 1fr'; // its short name leaves room for all three on one line
  for (const p of done.node.querySelectorAll<HTMLElement>('.fig-pill')) p.style.paddingInline = 'clamp(7px, 2.4vw, 13px)'; // one row on a phone 360 px wide too
  box.controls.append(el('div.fig-row', {}, go), calls.node, done.node);
  label();
  paint();
  ctx.closed.addEventListener('abort', () => { on = false; glass?.close(); }, { once: true });
  return box.node;
});
