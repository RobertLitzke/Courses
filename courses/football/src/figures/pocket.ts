// What the reader should be able to work out: the coverage is settled by the
// safeties' first steps after the snap, and it decides which receiver will
// have grass around him when the ball gets there.
//
// So the reader stands where the quarterback stands, with the line in the way
// and some receivers out of sight to the sides. All four coverages start from
// one look. They turn the head, throw at a man, and are judged by how far the
// nearest defender is from the ball when it arrives (pocket-sim.ts). Then the
// eye lifts off the field, and the same play runs below with the open grass
// lit: from there it is plain. The slider that lifts the eye is theirs to
// drag at any time, and a play can be run again against the same defense.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, reducedMotion, type Slider } from 'didactics/figure';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, slider } from './kit';
import { bodies } from './pocket-body';
import { PATCH, stadium } from './pocket-gl';
import { discs, flight, plain, sky, towers, tracks, vignette } from './pocket-paint';
import { COVERAGES, RECEIVERS, ROUTE, type Coverage, type Receiver } from './pocket-plays';
import { DT, N, STRIDE, TO_GAIN, ballAt, frameAt, openNear, run, who, type Run } from './pocket-sim';
import { heightAt, viewOf, type View } from './pocket-view';

const W = 400;
const H = 380;
/** Slow motion: a second of play takes this many. */
const SLOW = 2.5;
/** How far the head turns, radians: far enough to look along the line. */
const NECK = 1.15;
const GOAL = 3;
/** The drop takes this long, seconds: no throw before it, so that the safeties' first steps come first. (Thrown at the snap, a pass finds everyone open and nothing has to be read.) */
const SET = 1.5;
const QB = who('QB');

const yards = (n: number) => `${n.toFixed(1)} ${n.toFixed(1) === '1.0' ? 'yard' : 'yards'}`;

/** What happened, in words, once a play is over. */
export function tell(r: Run): string {
  const c = r.cover;
  const best = `${ROUTE[c.answer.to].name} had ${c.answer.room} yards of room at ${c.answer.t.toFixed(1)} s`;
  const read = `${c.name}. ${c.tell}.`;
  if (!r.thrown) return `${read} You held the ball for ${r.duration.toFixed(1)} s and were sacked. ${best[0].toUpperCase()}${best.slice(1)}.`;
  const to = `You threw to ${ROUTE[r.thrown.to].name} at ${r.thrown.t.toFixed(1)} s`;
  if (r.end !== 'caught') return `${read} ${to} with a defender ${yards(r.gap!)} away: ${r.end}. ${best[0].toUpperCase()}${best.slice(1)}.`;
  const got = Math.round(r.gain);
  const made = got >= TO_GAIN ? 'First down.' : c.answer.to === r.thrown.to ? `Short of the first down${c.id === 'quarters' ? ', which is the trade Quarters makes' : ''}.` : `Short: ${best}.`;
  return `${read} ${to}, ${yards(r.gap!)} clear of the nearest defender. ${got > 0 ? `Gain of ${got}` : got < 0 ? `Loss of ${-got}` : 'No gain'}. ${made}`;
}

export const pocketFigure = figure(['chains'], (ctx, task) => {
  const calm = reducedMotion();
  const beaten = new Set<string>((task.kept as string[] | undefined) ?? []);
  let cover: Coverage = COVERAGES[1];
  let play: Run = run(cover);
  let phase: 'set' | 'live' | 'lift' | 'replay' | 'over' = 'set';
  let t = 0;
  let k = 0; // how far up the eye is
  let turn = 0;
  let slow = true;
  let wait = 0;
  let snaps = 0;
  const now = new Float32Array(N * STRIDE);
  const room = new Float32Array(PATCH.w * PATCH.h);
  let roomAt = '';

  const lit = stadium(ctx);
  let v: View = viewOf(W, H, [0, -5], 0, 0);
  const art: Stage = stage(W, H, draw, 0.3);
  art.svg.setAttribute('aria-label', 'A football field at night, seen from the quarterback’s eyes five yards behind the center. Five blockers and four linemen stand in front, linebackers behind them, and two safeties deep.');
  const f = frame({ drawing: art.node, lines: 5 });

  // ---- The picture ----
  const reviewing = () => phase === 'lift' || phase === 'replay' || phase === 'over';
  /** The moment the open grass is worked out for: now, or the throw once the ball is away. */
  const asked = () => Math.min(t, play.thrown?.t ?? 99, play.duration);
  function light(): void {
    const key = `${cover.id} ${asked().toFixed(2)} ${snaps}`;
    if (key === roomAt) return;
    roomAt = key;
    const at = play.frames[Math.min(play.frames.length - 1, Math.round(asked() / DT))];
    const near = openNear(at, asked());
    for (let j = 0; j < PATCH.h; j++) for (let i = 0; i < PATCH.w; i++) room[j * PATCH.w + i] = near(PATCH.x0 + ((i + 0.5) / PATCH.w) * (PATCH.x1 - PATCH.x0), PATCH.y0 + ((j + 0.5) / PATCH.h) * (PATCH.y1 - PATCH.y0));
    lit?.room(room);
  }
  const holder = (): number => {
    if (t < 0.3) return -1;
    if (!play.thrown || t < play.thrown.t) return QB;
    return play.end === 'caught' && t >= play.thrown.t + play.thrown.air ? who(play.thrown.to) : play.end === 'picked off' && t >= play.thrown.t + play.thrown.air ? play.near! : -1;
  };
  const air = (from: number, to: number) => {
    const pts: [number, number, number][] = [];
    for (let s = from; s < to; s += 0.03) { const p = ballAt(play, s); if (p) pts.push(p); }
    const p = ballAt(play, to);
    if (p) pts.push(p);
    return pts;
  };
  function look(): void {
    frameAt(play, t, now);
    v = viewOf(W, H, [now[QB * STRIDE], now[QB * STRIDE + 1]], turn, k);
  }
  function draw(c: Ctx): void {
    look();
    sky(c, v);
    const up = Math.max(0, Math.min(1, (k - 0.62) / 0.26));
    const flying = play.thrown && t > play.thrown.t - 0.05;
    const lands = play.thrown ? play.thrown.t + play.thrown.air : 0;
    const { data, count } = up >= 1 ? { data: new Float32Array(0), count: 0 } : bodies({
      now, t, holder: holder(), ball: holder() < 0 && !(play.end === 'picked off' && t > lands) ? ballAt(play, t) : null, headless: k < 0.12,
      reaching: flying ? { who: who(play.thrown!.to), near: Math.max(0, Math.min(1, 1 - (lands - t) / 0.3)) * (t < lands + 0.05 ? 1 : Math.max(0, 1 - (t - lands) / 0.25)) } : undefined,
    });
    const open = Math.max(0, Math.min(1, (k - 0.3) / 0.35)) * Math.min(1, t / 0.4);
    if (open > 0) light();
    if (lit) {
      const s = c.getTransform().a;
      c.drawImage(lit.draw(Math.round(W * s), Math.round(H * s), v, data, count, open), 0, 0, W, H);
    } else plain(c, v, data, count);
    if (k < 0.5) towers(c, v);
    if (up > 0 && t > 0.1) tracks(c, v, play, Math.min(t, play.duration), up);
    if (flying) flight(c, v, k < 0.12 ? air(Math.max(play.thrown!.t + 0.02, t - 0.4), Math.min(t, lands)) : air(play.thrown!.t, Math.min(t, lands)));
    if (up > 0) discs(c, v, now, holder(), up);
    const heat = phase === 'live' && !play.thrown ? Math.max(0, (t - 2.3) / 1.1) : 0;
    vignette(c, v, k < 0.3 ? Math.min(1, heat) : 0);
  }

  // ---- Names over the receivers' heads, kept from frame to frame ----
  const over = svg('g');
  const chips = RECEIVERS.map((id) => {
    const arrow = svg('path', { d: 'M0,0', fill: '#ffffff' });
    const letter = svg('text', { x: 0, y: 4.6, 'text-anchor': 'middle', fill: '#ffffff' });
    letter.style.cssText = 'font:700 calc(13px * var(--type, 1)) var(--font)';
    letter.textContent = ROUTE[id].letter;
    const node = svg('g', {}, svg('circle', { r: 10, fill: COL.offense, stroke: '#ffffff', 'stroke-width': 1.5 }), arrow, letter);
    return { id, node, arrow, x: 0, y: 0, side: 0 };
  });
  const signs = svg('g');
  art.svg.append(signs, over);
  over.append(...chips.map((c) => c.node));
  function tags(): void {
    const show = k < 0.62 && t < (play.thrown ? play.thrown.t + play.thrown.air : 99);
    over.style.display = show ? '' : 'none';
    const used: number[][] = [];
    for (const c of chips) {
      const i = who(c.id) * STRIDE;
      const s = v.see(now[i], now[i + 1], 2.05);
      const bearing = Math.atan2(now[i] - v.eye[0], now[i + 1] - v.eye[1]) - turn;
      c.side = !s || s[0] < 8 || s[0] > W - 8 ? Math.sign(bearing) : 0;
      c.x = c.side ? (c.side < 0 ? 17 : W - 17) : s![0];
      c.y = c.side ? 150 : s![1] - 15;
      for (const [x, y] of used) if (Math.abs(x - c.x) < 21 && Math.abs(y - c.y) < 23) c.y = y - 23;
      used.push([c.x, c.y]);
      c.node.setAttribute('transform', `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)})`);
      c.arrow.setAttribute('d', c.side ? `M${c.side * 11.5},-5 L${c.side * 16.5},0 L${c.side * 11.5},5Z` : 'M-4,11 L0,15 L4,11Z');
    }
  }
  function write(): void {
    look();
    tags();
    const parts: (SVGElement | null)[] = [];
    if (phase === 'live' || reviewing()) parts.push(words(14, 36, `${t.toFixed(1)} s`, { as: 'figure' }));
    if (reviewing()) parts.push(words(15, 55, cover.name, { as: 'title' }));
    if (k > 0.55 && t > 0.3) parts.push(words(W - 12, 28, 'yellow: open grass', { as: 'note', anchor: 'end' }));
    if (phase === 'set') {
      parts.push(words(14, 30, 'First and ten', { as: 'title' }));
    }
    // The two men to watch are named until the reader may throw: the linemen hide them, and at the snap they start to look like everyone else.
    if ((phase === 'set' || (phase === 'live' && t < SET)) && k < 0.3) for (const id of ['SL', 'SR']) {
      const s = v.see(now[who(id) * STRIDE], now[who(id) * STRIDE + 1], 2.3);
      if (s && s[0] > 30 && s[0] < W - 30) parts.push(words(s[0], s[1] - 4, 'safety', { anchor: 'middle' }));
    }
    if ((phase === 'set' || phase === 'over') && (k < 0.3 || k > 0.9)) {
      // The four coverages, and which have given up a first down.
      parts.push(words(14, H - 32, 'First downs against', { as: 'note' }));
      [...COVERAGES].sort((a, b) => a.name.localeCompare(b.name)).forEach((c, i) => parts.push(words(14 + i * 74, H - 14, `${beaten.has(c.id) ? '✓ ' : ''}${c.name}`, { as: beaten.has(c.id) ? 'name' : 'note', color: beaten.has(c.id) ? '#ffe14a' : '#d5dbe6' })));
    }
    if (play.thrown && reviewing() && k > 0.6 && t >= play.thrown.t + play.thrown.air) {
      // The room he had: from the ball to the nearest defender, as it arrived.
      const then = play.frames[Math.round((play.thrown.t + play.thrown.air) / DT)];
      const s = v.see(...play.thrown.spot, 0);
      const d = v.see(then[play.near! * STRIDE], then[play.near! * STRIDE + 1], 0);
      if (s && d) {
        const [mx, my] = [(s[0] + d[0]) / 2, (s[1] + d[1]) / 2];
        parts.push(svg('path', { d: `M${s[0]},${s[1]} L${d[0]},${d[1]}`, stroke: '#ffffff', 'stroke-width': 2.4 }), svg('circle', { cx: d[0], cy: d[1], r: 3.4, fill: '#ffffff' }), svg('circle', { cx: s[0], cy: s[1], r: 4.4, fill: COL.ball, stroke: '#ffffff', 'stroke-width': 1.4 }));
        // Beside the line, on the side away from the middle of the picture.
        const left = mx < W / 2;
        parts.push(words(Math.max(8, Math.min(W - 8, mx + (left ? -1 : 1) * (Math.abs(d[1] - s[1]) > Math.abs(d[0] - s[0]) ? 9 : 0))), my - (Math.abs(d[1] - s[1]) > Math.abs(d[0] - s[0]) ? -4 : 12), `${play.gap!.toFixed(1)} yd`, { anchor: Math.abs(d[1] - s[1]) > Math.abs(d[0] - s[0]) ? (left ? 'end' : 'start') : 'middle' }));
      }
    }
    redraw(signs, ...parts.filter((p): p is SVGElement => Boolean(p)));
    f.readout.textContent = phase === 'set'
      ? `First and ten, in the shotgun. Two safeties are deep. Snap it, watch which way they go as you drop back, then tap the receiver who will be open. Drag to turn your head. Get a first down against ${GOAL} coverages.`
      : phase === 'live'
        ? play.thrown ? `Away to ${ROUTE[play.thrown.to].name}.` : `${t < SET ? `You drop back for ${SET} s before you can throw. Watch the two safeties: which way did each one go?` : 'Your feet are set. Tap the receiver who will be open.'} ${k > 0.3 ? 'From up here you can see the open grass, so this one will not count.' : ''}`
        : `${tell(play)}${lifted && play.end === 'caught' && play.gain >= TO_GAIN ? ' You saw this one from above, so it does not count.' : ''}`;
  }
  const paint = () => { art.paint(); write(); };

  // ---- Running ----
  const snap = el('button.btn', { type: 'button' }, 'Snap') as HTMLButtonElement;
  const same = el('button.btn.btn-ghost', { type: 'button', disabled: true }, 'Same again') as HTMLButtonElement;
  const pace = el('button.chip.on', { type: 'button', 'aria-pressed': 'true' }, 'Slow') as HTMLButtonElement;
  const eye = slider('Your eye', { value: 0, min: 0, max: 1000, show: (n) => `${Math.round(heightAt(n / 1000) * 3)} feet up`, color: 'offense', onInput: (n) => { if (moving) return; k = n / 1000; if (phase === 'lift') { phase = 'replay'; t = 0; } if (k > 0.3 && phase === 'live') lifted = true; paint(); } });
  const time = slider('Time', { value: 0, min: 0, max: 5, step: 0.02, show: (n) => `${n.toFixed(1)} s`, color: 'ball', onInput: (n) => { if (moving || !reviewing()) return; phase = 'over'; t = Math.min(n, play.duration); paint(); } });
  let lifted = false;
  /** Set while the figure moves its own sliders, so that they do not answer as if the reader had. */
  let moving = false;
  const put = (s: Slider, n: number) => { moving = true; s.set(n); moving = false; };
  let running = false;
  let last = 0;
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const seat = () => {
    snap.textContent = phase === 'set' ? 'Snap' : 'Next';
    snap.disabled = phase === 'live';
    same.disabled = phase === 'live' || phase === 'set';
    time.input.disabled = !reviewing();
  };
  function finish(): void {
    phase = 'lift';
    wait = 0.55;
    if (!lifted && play.end === 'caught' && play.gain >= TO_GAIN) {
      beaten.add(cover.id);
      task.keep([...beaten]);
      if (task.goal === 'chains' && beaten.size >= GOAL) task.done();
    }
    time.input.max = String(play.duration);
    seat();
    if (calm) { phase = 'over'; k = 1; put(eye, 1000); t = play.duration; put(time, t); }
  }
  const step = (at: number) => {
    if (ctx.closed.aborted || phase === 'set' || phase === 'over') { running = false; return; }
    const dt = Math.max(0, Math.min(0.05, (at - last) / 1000));
    last = at;
    if (visible()) {
      if (phase === 'live') {
        if (k > 0 && !lifted) k = Math.max(0, k - dt * 2.5);
        t = Math.min(play.duration, t + dt / (slow ? SLOW : 1));
        if (t >= play.duration) finish();
      } else if (phase === 'lift') {
        // Up off the field while the play runs backward to the snap.
        wait -= dt;
        if (wait <= 0) {
          k = Math.min(1, k + dt / 1.5);
          t = Math.max(0, t - (dt / 1.3) * play.duration);
          put(eye, k * 1000);
          if (k >= 1 && t <= 0) { phase = 'replay'; wait = 0.3; }
        }
      } else {
        wait -= dt;
        if (wait <= 0) t = Math.min(play.duration, t + dt / 1.6);
        put(time, t);
        if (t >= play.duration) phase = 'over';
      }
      paint();
    }
    requestAnimationFrame(step);
  };
  const go = () => { seat(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); } };
  function begin(next: Coverage): void {
    cover = next;
    play = run(cover);
    snaps++;
    t = 0;
    if (k > 0.05 && !calm) k = Math.min(k, 0.5); else k = 0;
    put(eye, 0);
    put(time, 0);
    lifted = false;
    phase = 'live';
    paint();
    go();
  }
  snap.addEventListener('click', () => {
    // The first four snaps go through all four; after that, one the reader has still to beat.
    const left = COVERAGES.filter((c) => c !== cover && !beaten.has(c.id));
    const from = left.length ? left : COVERAGES.filter((c) => c !== cover);
    begin(snaps < 4 ? [COVERAGES[1], COVERAGES[2], COVERAGES[0], COVERAGES[3]][snaps] : from[Math.floor(Math.random() * from.length)]);
  });
  same.addEventListener('click', () => begin(cover));
  pace.addEventListener('click', () => { slow = !slow; pace.classList.toggle('on', slow); pace.setAttribute('aria-pressed', String(slow)); });

  function throwTo(to: Receiver): void {
    if (phase !== 'live' || play.thrown || t < SET) return;
    play = run(cover, { to, t: Math.round(t / DT) * DT }, play);
    paint();
  }

  // ---- Turning the head, and throwing with a tap ----
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  let grip: { x: number; y: number; moved: number } | null = null;
  const face = (to: number) => { turn = Math.max(-NECK, Math.min(NECK, to)); if (!running) paint(); };
  art.node.addEventListener('pointerdown', (e) => { grip = { x: e.clientX, y: e.clientY, moved: 0 }; art.node.setPointerCapture?.(e.pointerId); });
  art.node.addEventListener('pointermove', (e) => {
    if (!grip) return;
    const dx = e.clientX - grip.x;
    grip.moved += Math.abs(dx);
    grip.x = e.clientX;
    if (grip.moved > 6) face(turn - (dx / (art.node.clientWidth || W)) * 1.75);
  });
  art.node.addEventListener('pointerup', (e) => {
    const tap = grip && grip.moved <= 6;
    grip = null;
    if (!tap) return;
    const box = art.node.getBoundingClientRect();
    const [x, y] = [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
    let [best, far] = [null as (typeof chips)[0] | null, 44];
    for (const c of chips) {
      const i = who(c.id) * STRIDE;
      const s = v.see(now[i], now[i + 1], 1.2);
      const d = Math.min(k < 0.62 ? Math.hypot(c.x - x, c.y - y) : 99, s && !c.side ? Math.hypot(s[0] - x, s[1] - y) : 99);
      if (d < far) [best, far] = [c, d];
    }
    if (!best) return;
    // A man out of sight has to be looked at first.
    if (best.side && k < 0.62) { const i = who(best.id) * STRIDE; face(Math.atan2(now[i] - v.eye[0], now[i + 1] - v.eye[1])); } else throwTo(best.id);
  });
  art.node.addEventListener('pointercancel', () => { grip = null; });
  art.node.tabIndex = 0;
  art.node.setAttribute('role', 'application');
  art.node.setAttribute('aria-label', 'The field. Left and right arrows turn your head; X, H, Y, Z and B throw to that receiver.');
  art.node.addEventListener('keydown', (e) => {
    const to = RECEIVERS.find((id) => ROUTE[id].letter === e.key.toUpperCase());
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { face(turn + (e.key === 'ArrowLeft' ? -0.12 : 0.12)); e.preventDefault(); } else if (to) throwTo(to);
  });

  f.controls.append(el('div.fig-row', {}, snap, same, pace), eye.node, time.node);
  seat();
  paint();
  return f.node;
});
