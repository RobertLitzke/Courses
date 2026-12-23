// Schaefer's cold box, a marquee playground. What the reader should work out
// is that being below freezing is not enough: the breath-cloud in the box stays
// liquid until something starts the ice, and what can start it depends on how
// cold the box is. The box is lined with black velvet and lit from one side, as
// his was, so the crystals glint in the beam.

import { coldBox, type Agent } from '../../core/cold-cloud';
import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, ramp, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { deg, figure, frame, slider } from './kit';
import { INK, NIGHT } from './look';

/** How many crystals, as the captions say it. */
export function fmtCount(n: number): string {
  if (n < 0.01) return 'almost none';
  if (n < 1) return `one in every ${Math.round(1 / n).toLocaleString('en-US')} liters`;
  if (n < 1000) return `${Math.round(n).toLocaleString('en-US')} a liter`;
  if (n < 1e6) return `${Math.round(n / 1000).toLocaleString('en-US')} thousand a liter`;
  return `${Math.round(n / 1e6).toLocaleString('en-US')} million a liter`;
}

const AGENTS: { id: Agent; label: string; short: string }[] = [
  { id: 'none', label: 'Just breathe in', short: 'breath only' },
  { id: 'dust', label: 'A pinch of dust', short: 'dust' },
  { id: 'iodide', label: 'Silver iodide smoke', short: 'silver iodide' },
  { id: 'dryIce', label: 'A sliver of dry ice', short: 'dry ice' },
];

const [W, H, TOP, FLOOR, L, R] = [400, 304, 22, 268, 14, 386];
/** The lamp's beam: a cone from the left wall, dipping as it crosses. */
const beam = (x: number): readonly [number, number] => { const k = (x - 46) / (R - 46); return [66 - 26 * k, 92 + 138 * k]; };
const lit = (x: number, y: number) => {
  if (x < 46) return 0;
  const [a, b] = beam(x);
  return Math.max(0, Math.min(1, Math.min((y - a) / 14, (b - y) / 14)));
};
/** Where the pellet goes in, and how fast it falls, units a second. */
const [DROP_X, DROP_V] = [214, 300];

export const coldBoxFigure = figure(['snow'], (ctx, t) => {
  const art = stage(W, H, draw, 0.4);
  const f = frame({ drawing: art.node, lines: 5 });
  let tempC = 2;
  let agent: Agent | null = null;
  let age = 0; // seconds since the agent went in
  let time = 0;
  const rng = makeRng(7);
  const haze = Array.from({ length: 560 }, () => ({ x: L + 4 + rng() * (R - L - 8), y: TOP + 10 + rng() * (FLOOR - TOP - 14), r: 0.9 + rng() * 1.1, s: rng() * 6.3 }));
  const mist = Array.from({ length: 20 }, () => ({ x: L + rng() * (R - L), y: 70 + rng() * 180, r: 34 + rng() * 40, s: rng() * 6.3 }));
  const crystals = Array.from({ length: 170 }, () => ({ x: L + 8 + rng() * (R - L - 16), y: rng(), r: 2.6 + rng() * 2.8, s: rng(), v: 34 + rng() * 30 }));
  const few = Array.from({ length: 80 }, () => ({ x: 70 + rng() * 300, y: 60 + rng() * 160 })).filter((p) => lit(p.x, p.y) > 0.8);
  const result = () => (agent ? coldBox(agent, tempC) : null);

  /** How much of the cloud has turned to ice at a place: it spreads from where the agent went in. */
  const turned = (x: number, y: number) => {
    if (result()?.result !== 'snow') return 0;
    const from = agent === 'dryIce' ? Math.abs(x - DROP_X) + (y - TOP) * 0.2 : Math.hypot(x - 90, (y - 60) * 0.8);
    return Math.max(0, Math.min(1, (age * 90 - from) / 70));
  };

  /** A crystal: six arms, and now and then a flash as it turns through the light. */
  function spark(c: Ctx, x: number, y: number, r: number, s: number, bright: number): void {
    const turn = time * (0.5 + s) + s * 7;
    c.strokeStyle = fade('#eef6ff', 0.12 + 0.88 * bright);
    c.lineWidth = 1.2;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = turn + (k * Math.PI) / 3;
      c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.stroke();
    const flash = Math.sin(time * (1.4 + s * 2) + s * 40) ** 16 * bright;
    if (flash > 0.05) {
      glow(c, x, y, 9 + r * 2, '#ffffff', flash * 0.8);
      c.strokeStyle = fade('#ffffff', flash);
      c.beginPath(); c.moveTo(x - r * 2.6, y); c.lineTo(x + r * 2.6, y); c.moveTo(x, y - r * 2.6); c.lineTo(x, y + r * 2.6); c.stroke();
    }
  }

  function draw(c: Ctx): void {
    art.still(c, 'box', (p) => {
      // The open chest from the front: its enamel, then the velvet inside.
      p.fillStyle = ramp(p, 0, 0, W, H, [[0, '#e9e0ec'], [1, '#a99cc4']]);
      p.fillRect(0, 0, W, H);
      p.fillStyle = ramp(p, 0, TOP, 0, FLOOR, [[0, '#1b1538'], [0.5, '#130f28'], [1, '#1d1740']]);
      p.beginPath(); p.roundRect(L, TOP, R - L, FLOOR - TOP, 9); p.fill();
      p.strokeStyle = fade('#0b0818', 0.7);
      p.lineWidth = 2;
      p.stroke();
      // The beam, and the lamp it comes from.
      p.save();
      p.clip();
      p.fillStyle = ramp(p, 40, 0, R, 0, [[0, fade('#ffe3a6', 0.55)], [0.4, fade('#ffdf9c', 0.24)], [1, fade('#ffdf9c', 0.12)]]);
      p.beginPath(); p.moveTo(40, 68); p.lineTo(R, beam(R)[0]); p.lineTo(R, beam(R)[1]); p.lineTo(40, 92); p.fill();
      glow(p, 44, 80, 46, '#ffe9b4', 0.9);
      p.restore();
      p.fillStyle = '#8d7fb0';
      p.beginPath(); p.moveTo(L + 1, 73); p.lineTo(28, 71); p.lineTo(43, 63); p.lineTo(43, 97); p.lineTo(28, 89); p.lineTo(L + 1, 87); p.closePath(); p.fill();
      p.fillStyle = '#fff3cf';
      p.beginPath(); p.ellipse(43, 80, 4, 17, 0, 0, 7); p.fill();
    });
    c.save();
    c.beginPath(); c.roundRect(L + 1, TOP + 1, R - L - 2, FLOOR - TOP - 2, 8); c.clip();
    // The breath: soft and white where the beam crosses it, barely there in the dark.
    for (const m of mist) {
      const [x, y] = [m.x + Math.sin(time * 0.5 + m.s) * 12, m.y + Math.cos(time * 0.4 + m.s) * 6];
      const k = 1 - turned(x, y);
      if (k > 0) glow(c, x, y, m.r, '#e4defc', (0.05 + 0.17 * lit(x, y)) * k);
    }
    for (const h of haze) {
      const [x, y] = [h.x + Math.sin(time * 0.7 + h.s) * 5, h.y + Math.cos(time * 0.6 + h.s) * 4];
      const k = 1 - turned(x, y);
      if (k <= 0) continue;
      c.fillStyle = fade('#f1ecff', (0.13 + 0.62 * lit(x, y)) * k);
      c.beginPath(); c.arc(x, y, h.r, 0, 7); c.fill();
    }
    const r = result();
    if (r?.result === 'snow') {
      const deep = FLOOR - TOP - 6;
      for (const q of crystals) {
        const y = TOP + 6 + ((q.y * deep + time * q.v) % deep);
        const x = q.x + Math.sin(time * 1.3 + q.s * 9) * 5;
        const k = turned(q.x, y);
        if (k > 0) spark(c, x, y, q.r * (0.5 + 0.5 * k), q.s, k * (0.22 + 0.78 * lit(x, y)));
      }
      // What has fallen lies on the floor of the box.
      const pile = Math.max(0, Math.min(1, (age - 1.6) / 4)) * 11;
      const rough = wander(4, 22);
      c.fillStyle = ramp(c, 0, FLOOR - 12, 0, FLOOR, [[0, '#ffffff'], [1, '#b9c6ea']]);
      c.beginPath(); c.moveTo(L, FLOOR);
      for (let x = L; x <= R; x += 6) c.lineTo(x, FLOOR - pile * (0.75 + 0.35 * rough(x)));
      c.lineTo(R, FLOOR); c.fill();
    } else if (r?.result === 'sparkles') {
      const n = Math.min(14, Math.max(2, Math.round(4 + Math.log10(Math.max(1, r.perL * 50)) * 3)));
      few.slice(0, Math.round(n * Math.min(1, age / 1.2))).forEach((p, i) => spark(c, p.x + Math.sin(time * 0.8 + i) * 6, p.y + Math.cos(time * 0.5 + i) * 5, 4.4, (i * 0.37) % 1, 1));
    }
    // What was put in, on its way.
    if (agent === 'dryIce') {
      const y = Math.min(FLOOR - 5, TOP + age * DROP_V);
      const thin = Math.max(0, 1 - age / (tempC < 0 ? 5 : 2));
      if (thin > 0) {
        c.fillStyle = ramp(c, 0, TOP, 0, y, [[0, fade('#dceaff', 0.12 * thin)], [1, fade('#ffffff', 0.85 * thin)]]);
        const wide = 5 + age * 7;
        c.beginPath(); c.moveTo(DROP_X - wide, TOP); c.lineTo(DROP_X + wide, TOP); c.lineTo(DROP_X + 3, y); c.lineTo(DROP_X - 3, y); c.fill();
      }
      c.fillStyle = '#ffffff';
      c.save(); c.translate(DROP_X, y); c.rotate(y / 40); c.fillRect(-6, -4, 12, 8); c.restore();
    }
    if (agent === 'iodide' && age < 4) for (let i = 0; i < 9; i++) glow(c, 70 + i * 9 + age * (20 + i * 7), 40 + (i % 3) * 9 + age * 14, 18 + age * 12, '#d8c79b', 0.3 * (1 - age / 4));
    if (agent === 'dust' && age < 3.4) {
      c.fillStyle = '#d9a66c';
      for (let i = 0; i < 34; i++) { c.beginPath(); c.arc(DROP_X - 22 + ((i * 29) % 45) + Math.sin(age * 3 + i) * 3, TOP + age * (56 + (i % 7) * 11), 1.5, 0, 7); c.fill(); }
    }
    c.restore();
  }

  const live = svg('g');
  const six = (x: number, y: number) => svg('path', { d: `M${x - 5},${y}h10M${x - 2.5},${y - 4.3}l5,8.6M${x + 2.5},${y - 4.3}l-5,8.6`, stroke: INK.ink, 'stroke-width': 1.5 });
  const dark = { color: INK.ink, edge: 'none' } as const;
  art.svg.append(live, words(L, 16, 'a chest freezer, lined with black velvet', dark), words(L + 9, 56, 'lamp', { edge: 'none' }),
    svg('circle', { cx: L + 5, cy: 286, r: 3, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 1.2 }), words(L + 13, 290, 'droplet', dark), six(L + 74, 286), words(L + 84, 290, 'ice crystal', dark));

  const show = () => {
    const r = result();
    redraw(live,
      words(R - 10, 54, deg(tempC), { as: 'figure', anchor: 'end', edge: '#1b1538', color: tempC < 0 ? NIGHT.rain : NIGHT.parcel }),
      ...(agent ? [words(L + 12, FLOOR - 18, `in the box: ${AGENTS.find((a) => a.id === agent)!.short}`, { edge: '#1b1538' })] : []),
      words(R, 290, r?.result === 'sparkles' ? 'not to scale: really far fewer' : 'not to scale', { as: 'note', anchor: 'end', ...dark }),
    );
    if (!agent || !r) {
      f.readout.textContent = tempC >= 0
        ? `A freezer box of breath-cloud at ${deg(tempC)}. Above freezing, these droplets are ordinary cloud. Try something in it anyway, then cool the box.`
        : `A freezer box of breath-cloud at ${deg(tempC)}: still liquid droplets, though below freezing. Supercooled. Drop something in.`;
      return;
    }
    const what = AGENTS.find((a) => a.id === agent)!.label.toLowerCase();
    f.readout.textContent = r.result === 'warm'
      ? `Above 0 °C there is nothing to freeze, and ${agent === 'none' ? 'more breath' : what} changes nothing.${agent === 'dryIce' ? ' Any crystals in its cold trail melt as soon as they drift out into the box.' : ''}`
      : r.result === 'nothing'
        ? `At ${deg(tempC)}, with ${agent === 'none' ? 'nothing added but breath' : what}, the droplets stay liquid. Nothing in the box can start ice.`
        : r.result === 'sparkles'
          ? `At ${deg(tempC)} a few crystals glint in the light: ${fmtCount(r.perL)}, among a hundred thousand droplets in each liter. Each grows, but there are far too few to take the cloud’s water: the cloud stays.`
          : `At ${deg(tempC)}, ${agent === 'dryIce' ? 'the dry ice leaves a trail of crystals' : agent === 'iodide' ? 'the smoke starts crystals' : `${what} starts crystals`}, ${fmtCount(r.perL)}. They eat the droplets, and in a minute the box is snowing: the cloud has turned to ice.`;
    if (t.goal === 'snow' && r.result === 'snow') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { time += dt; age += dt; art.flow(); }, 8);
  const go = () => {
    age = 0;
    if (!motion.wake()) age = 6; // nothing will move: show how it ends
    show();
    art.paint();
  };
  f.controls.append(
    slider('Box temperature', -25, 5, 1, tempC, (v) => deg(v), (v) => { tempC = v; agent = null; go(); }, 'ice').node,
    el('div.chips', {}, AGENTS.map((a) => el('button.chip', { type: 'button', onclick: () => { agent = a.id; go(); } }, a.label))),
  );
  show();
  return f.node;
});
