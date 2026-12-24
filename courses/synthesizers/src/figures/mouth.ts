// Lesson 2's showpiece: a singing mouth shaped by hand.
//
// For: working out that a vowel is the shape of a tube. The tongue and lips
// change how wide the way through is from place to place, that shape alone
// sets the pitches at which its air resonates, and one unchanging buzz comes
// out as "ee", "ah" or "oo".
// The peaks are worked out from the drawn widths (tract.ts, tract-sound.ts),
// and each harmonic sounds as loud as that tube passes it. No guess.
// Goal 'three-vowels': say ee, ah and oo. It opens on an even tube, "uh".

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { glow, ramp, fade } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { sounder } from '../audio/tone';
import { figure, hz, slider } from './kit';
import { LIT, LOOK, TONE } from './look';
import { heard, reach, REST, tract, type Pose, type Tract } from './tract';
import { harmonics, painter, px, straight, VIEW } from './tract-art';
import { along, passes, peaks, type Peak } from './tract-sound';

const { w: W, h: H } = VIEW;
const X0 = 14;
const X1 = 386;
const FMAX = 3500;
const BASE = 402;
const TOP = 312;
/** The curve's height: from 30 dB down to 30 dB up on what the folds put in. */
const [QUIET, LOUD] = [-30, 30];
const xOf = (f: number) => X0 + ((X1 - X0) * f) / FMAX;
const yOf = (gain: number) => BASE - (BASE - TOP) * Math.max(0, Math.min(1.12, (20 * Math.log10(gain) - QUIET) / (LOUD - QUIET)));
/** How many times slower than life the pressure is shown, and how far a peak pair may be from a vowel and still say it. */
const SLOW = 440;
const NEAR = 0.24;
/** Harmonics in the sound, and the pitch above which they are left out (the waves are no longer flat across the mouth there). */
const VOICES = 56;
const TOP_HZ = 5000;
const WANTED = ['ee', 'ah', 'oo'] as const;

const ARROWS = [0, 1, 2, 3].map((k) => { const [x, y] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; return `M${x * 16 - y * 3.5},${y * 16 - x * 3.5}L${x * 19.5},${y * 19.5}L${x * 16 + y * 3.5},${y * 16 + x * 3.5}`; }).join('');

/** What the tongue and lips are doing, and what that does, in words. */
export function say(p: Pose, t: Tract, f: readonly Peak[], word: { name: string; off: number }, pitch: number): string {
  const { area } = t.tube;
  let tight = 6;
  for (let i = 6; i < 34; i++) if (area[i] < area[tight]) tight = i;
  const lips = area[area.length - 1];
  const even = Math.max(...area.slice(6, 34)) < 3 * area[tight];
  const where = area[tight] > 1.9 ? (p.open > 1.6 ? 'The mouth is wide open, with no narrow place behind it' : even ? 'The tube is nearly one width all the way' : 'The tongue lies low, so the throat and mouth make one wide space')
    : tight < 15 ? 'The tongue is back in the throat: narrow behind, wide in front'
    : tight < 25 ? 'The tongue is up at the soft palate, with a space on each side of it'
    : 'The tongue is up at the front: wide behind, narrow in front';
  return `${where}${lips < 1 ? ', and the lips nearly shut' : ''}. The lowest peaks move to ${hz(f[0].f)} and ${hz(f[1].f)}, and the same ${Math.round(pitch)} Hz buzz ${word.off < NEAR ? 'says' : 'is nearest to'} “${word.name}”.`;
}

export const mouthFigure = figure(['three-vowels'], (ctx, t) => {
  let pose: Pose = { ...REST };
  let way = tract(pose);
  let found: Peak[] = peaks(way.tube);
  let pitch = 110;
  let clock = 0.3;
  let touched = false;
  let moved = -1e9;
  let settle = 0;
  const said = new Set<string>();
  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  const head = painter();

  // ---- What the air does ----
  let curve: [number, number][] = [];
  let lines: { n: number; gain: number }[] = [];
  /** Each harmonic's pressure along the tube, and the greatest they add up to. */
  let field: (readonly (readonly [number, number])[])[] = [];
  let most = 1;
  const pressure = (at: number): number[] => {
    const out = new Array<number>(way.wall.length).fill(0);
    field.forEach((h, i) => {
      const n = i + 1;
      const [cos, sin] = [Math.cos(2 * Math.PI * n * at) / n ** 2, Math.sin(2 * Math.PI * n * at) / n ** 2];
      for (let k = 0; k < out.length; k++) out[k] += h[k][0] * cos - h[k][1] * sin;
    });
    return out;
  };
  const work = () => {
    way = tract(pose);
    found = peaks(way.tube);
    curve = Array.from({ length: 125 }, (_, i) => { const fr = 20 + ((FMAX - 20) * i) / 124; return [xOf(fr), yOf(passes(way.tube, fr))]; });
    lines = Array.from({ length: Math.floor(FMAX / pitch) }, (_, i) => ({ n: i + 1, gain: passes(way.tube, (i + 1) * pitch) }));
    field = Array.from({ length: Math.min(24, lines.length) }, (_, i) => along(way.tube, (i + 1) * pitch));
    most = 1e-9;
    for (let k = 0; k < 40; k++) for (const v of pressure(k / 40)) most = Math.max(most, Math.abs(v));
  };

  function draw(c: Ctx): void {
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.6, '#17142a'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 300, 110, 210, '#5b45a8', 0.34);
      s.strokeStyle = fade(TONE.pale, 0.12);
      s.lineWidth = 0.8;
      s.beginPath();
      for (const v of [500, 1000, 1500, 2000, 2500, 3000]) { s.moveTo(xOf(v), TOP); s.lineTo(xOf(v), BASE); }
      s.stroke();
    });
    const press = pressure(clock).map((v) => 0.5 + (0.5 * v) / most);
    const [lx, ly] = px([9.4 + pose.round * 0.75, 1.87 + pose.open / 2]);
    glow(c, lx + 14, ly, 60 + 16 * pose.open, LIT.wave, 0.3);
    head.paint(c, pose, way, press, performance.now() - moved < 140);
    straight(c, way, press, 204, 260, 9.7);
    harmonics(c, lines.map((l) => ({ x: xOf(l.n * pitch), y: yOf(l.gain), on: Math.max(0.12, Math.min(1, (20 * Math.log10(l.gain) + 16) / 32)) })), curve, BASE, TOP);
    c.beginPath(); c.moveTo(X0, BASE); c.lineTo(X1, BASE);
    c.strokeStyle = fade(TONE.pale, 0.7); c.lineWidth = 1; c.stroke();
  }

  // ---- The sound: the harmonics of a saw, one sine each, as loud as the drawn tube passes it. (A row of filters set to the peaks loses
  // 10 to 30 dB above the second one, since a real tube has more resonances above those, and the picture would not be what is heard.) ----
  const sound = sounder(ctx, (ac, out) => {
    const sway = ac.createOscillator();
    const depth = ac.createGain();
    sway.frequency.value = 5.2;
    depth.gain.value = 0;
    depth.gain.setTargetAtTime(9, ac.currentTime + 0.5, 0.4); // cents: enough to sound sung, not enough to hear as another note
    const level = ac.createGain();
    level.gain.value = 0;
    const row = Array.from({ length: VOICES }, (_, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.value = pitch * (i + 1);
      gain.gain.value = 0;
      sway.connect(depth).connect(osc.detune);
      osc.connect(gain).connect(level);
      return { osc, gain };
    });
    const set = () => {
      const now = ac.currentTime;
      const loud = row.map((_, i) => { const hz = pitch * (i + 1); return hz > TOP_HZ ? 0 : passes(way.tube, hz) / (i + 1); });
      row.forEach(({ osc, gain }, i) => {
        gain.gain.setTargetAtTime(loud[i], now, 0.025);
        osc.frequency.setTargetAtTime(pitch * (i + 1), now, 0.03);
      });
      // Vowels are evened out for loudness, most of the way.
      const power = Math.sqrt(loud.reduce((s, l) => s + l * l, 0));
      level.gain.setTargetAtTime(0.7 / Math.max(0.6, power) ** 0.85, now, 0.03);
    };
    set();
    level.connect(out);
    const all = [sway, ...row.map((r) => r.osc)];
    const at = ac.currentTime + 0.01;
    for (const o of all) o.start(at);
    return { update: set, stop: () => { for (const o of all) o.stop(); level.disconnect(); } };
  }, 'Sing');

  const flow = stir(art.node, ctx, (dt) => {
    clock = (clock + (Math.max(0, dt) * pitch) / SLOW) % 1;
    art.flow();
    if (sound.playing) flow.wake();
  }, 1.6);
  sound.button.addEventListener('click', () => flow.wake());

  // ---- Words and handles ----
  const { cream, pale } = LOOK;
  const handle = (name: string) => {
    const node = svg('g', { tabindex: '0', role: 'application', 'aria-label': name }, svg('circle', { r: 22, fill: 'transparent' }), svg('circle', { r: 11, fill: fade('#0e0c1c', 0.28), stroke: '#0e0c1c', 'stroke-width': 4.4, opacity: 0.5 }), svg('circle', { r: 11, fill: 'none', stroke: TONE.cream, 'stroke-width': 2.2 }), svg('circle', { r: 2.6, fill: TONE.cream }));
    node.style.cursor = 'grab';
    node.style.outlineOffset = '-8px';
    return node;
  };
  const tongue = handle('Tongue: arrow keys move it forward, back, up and down');
  const lips = handle('Lips: up and down arrow keys close and open them, right pushes them forward and rounds them, left spreads them');
  art.svg.append(g, tongue, lips);
  art.svg.setAttribute('role', 'group');
  art.svg.setAttribute('aria-label', 'A singing head cut down the middle, facing right, its throat and mouth lit from inside. Below it, the same tube pulled out straight, and the harmonics of the buzz standing under the tube’s curve.');
  const lipsAt = () => px([10.15 + pose.round * 0.75, 1.87 + pose.open / 2]);
  const write = () => {
    const word = heard(found[0].f, found[1].f);
    const clear = word.off < NEAR;
    if (touched && clear && (WANTED as readonly string[]).includes(word.name)) said.add(word.name);
    const place = (n: SVGElement, [x, y]: readonly [number, number]) => n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    place(tongue, px([pose.x, pose.y]));
    place(lips, lipsAt());
    const [f1, f2, f3] = found;
    const top = (p: Peak) => Math.max(TOP - 5, yOf(passes(way.tube, p.f)) - 6);
    // Names over peaks that stand close step apart.
    const [n1, n2, n3] = [xOf(f1.f), xOf(f2.f), xOf(f3.f)];
    const [a, b] = [Math.max(0, 22 - (n2 - n1)) / 2, Math.max(0, 22 - (n3 - n2)) / 2];
    redraw(g,
      cream(388, 38, `“${word.name}”`, { as: 'figure', anchor: 'end', color: clear ? TONE.cream : TONE.pale }),
      pale(388, 56, `${clear ? '' : 'nearly, '}as in ${word.as}`, { anchor: 'end' }),
      ...WANTED.map((v, i) => { const on = said.has(v); return cream(388, 92 + i * 17, on ? `✓ ${v}` : v, { anchor: 'end', color: on ? '#a5e08f' : fade(TONE.pale, 0.6) }); }),
      pale(290, 232, 'the same tube, straight', { anchor: 'middle' }),
      pale(204, 292, 'folds', { anchor: 'middle' }),
      pale(204 + way.tube.length.reduce((a, b) => a + b) * 9.7, 292, 'lips', { anchor: 'middle' }),
      cream(n1 - a, top(f1), 'F1', { anchor: 'middle', color: LIT.filter }),
      cream(n2 + a - b, top(f2), 'F2', { anchor: 'middle', color: LIT.filter }),
      n3 < X1 - 6 ? cream(n3 + b, top(f3), 'F3', { anchor: 'middle', color: LIT.filter }) : null,
      pale(X0, BASE + 15, '0'),
      ...[1000, 2000, 3000].map((x) => pale(xOf(x), BASE + 15, `${x / 1000} kHz`, { anchor: 'middle' })),
      ...(touched ? [] : [px([pose.x, pose.y]), lipsAt()].map(([x, y]) => svg('path', { d: ARROWS, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, fill: 'none', stroke: TONE.cream, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))),
    );
    f.readout.textContent = touched ? say(pose, way, found, word, pitch) : `The tube is nearly one width all the way. Its peaks are evenly spaced, and a ${pitch} Hz buzz comes out as “uh”. Tap Sing, then drag the tongue and the lips.`;
    if (WANTED.every((v) => said.has(v))) t.done();
  };
  const move = (next: Partial<Pose>) => {
    pose = reach({ ...pose, ...next });
    touched = true;
    moved = performance.now();
    clearTimeout(settle);
    settle = window.setTimeout(() => { if (!ctx.closed.aborted) art.paint(); }, 160);
    work();
    write();
    art.paint();
    sound.update();
    flow.wake();
  };

  // ---- The hand ----
  let held: { on: 'tongue' | 'lips'; x: number; y: number; from: Pose } | null = null;
  const spot = (e: { clientX: number; clientY: number }): [number, number] => { const b = art.svg.getBoundingClientRect(); return [((e.clientX - b.left) / (b.width || 1)) * W, ((e.clientY - b.top) / (b.height || 1)) * H]; };
  const under = ([x, y]: readonly [number, number]): 'tongue' | 'lips' | null => {
    const [a, b] = [px([pose.x, pose.y]), lipsAt()];
    const [da, db] = [Math.hypot(x - a[0], y - a[1]) / 50, Math.hypot(x - b[0], y - b[1]) / 34];
    return Math.min(da, db) > 1 ? null : da < db ? 'tongue' : 'lips';
  };
  art.svg.addEventListener('touchstart', (e) => { const p = e.touches[0]; if (p && under(spot(p))) e.preventDefault(); }, { passive: false });
  art.svg.addEventListener('pointerdown', (e) => {
    const [x, y] = spot(e);
    const on = under([x, y]);
    if (!on) return;
    held = { on, x, y, from: { ...pose } };
    try { art.svg.setPointerCapture?.(e.pointerId); } catch { /* a pointer already gone */ }
  });
  art.svg.addEventListener('pointermove', (e) => {
    if (!held) return;
    const [x, y] = spot(e);
    const [dx, dy] = [(x - held.x) / VIEW.U, (y - held.y) / VIEW.U];
    move(held.on === 'tongue' ? { x: held.from.x + dx, y: held.from.y + dy } : { open: held.from.open + dy * 1.4, round: held.from.round + dx / 1.3 });
  });
  for (const end of ['pointerup', 'pointercancel']) art.svg.addEventListener(end, () => { held = null; });
  const keys = (node: SVGElement, act: (dx: number, dy: number) => void) => node.addEventListener('keydown', (e) => {
    const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[(e as KeyboardEvent).key];
    if (step) { e.preventDefault(); act(...step); }
  });
  keys(tongue, (dx, dy) => move({ x: pose.x + dx * 0.15, y: pose.y + dy * 0.15 }));
  keys(lips, (dx, dy) => move({ open: pose.open + dy * 0.12, round: pose.round + dx * 0.1 }));

  const buzz = slider('Pitch of the buzz', 80, 220, 1, pitch, hz, (v) => { pitch = v; work(); write(); art.paint(); sound.update(); flow.wake(); }, 'harmonic');
  f.controls.append(sound.button, buzz.node);
  ctx.closed.addEventListener('abort', () => head.close(), { once: true });
  work();
  write();
  return f.node;
});
