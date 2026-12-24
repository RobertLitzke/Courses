// The summer gray and the hot valley. What the reader should work out is that
// the heat inland is what pulls the gray in: the hotter the valley, the deeper
// the gray comes by dawn, and by afternoon the Sun has burned it back to the
// beach. A marquee playground: the coast hills in a slice, a day and a night
// going over them.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { redraw } from 'didactics/draw';
import { frame, player } from 'didactics/figure';
import { fade, glow, mix, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { deg, figure, height, slider } from './kit';
import { airTraffic } from './layer-art';
import { INK, NIGHT, type Pt } from './look';
import { bend } from './storm-art';

/**
 * The marine layer on a summer day: how deep it is (m) and how far inland it
 * reaches (0 at the beach, 1 deep into the valley), by hour of the day, given
 * how hot the valley gets in the afternoon.
 */
export function marineLayer(hour: number, valleyHighC: number): { depthM: number; reach: number } {
  const pull = Math.max(0, Math.min(1, (valleyHighC - 18) / 20));
  // Night and morning: pulled in by the heat of the day before. Afternoon: burned back towards the beach.
  const night = hour >= 20 || hour < 9;
  const sinceDusk = hour >= 20 ? hour - 20 : hour + 4; // 0 at 8 p.m., 13 at 9 a.m.
  const burn = hour >= 9 && hour < 20 ? Math.min(1, (hour - 9) / 6) : 0;
  const reachMax = 0.25 + 0.75 * pull;
  const reach = night ? reachMax * Math.min(1, 0.35 + sinceDusk / 8) : reachMax * (1 - burn) + 0.2 * burn;
  const depthM = 250 + 550 * pull;
  return { depthM, reach };
}

const [W, H, SEA_Y, KM, BEACH, CREST, VALLEY] = [400, 316, 268, 190, 70, 164, 236];
/** The land's height at x, meters: the beach, the coast hills, the valley floor. */
const landM = (x: number) => (x < BEACH ? 0 : x < CREST ? 310 * (0.5 - 0.5 * Math.cos((Math.PI * (x - BEACH)) / (CREST - BEACH))) : x < VALLEY ? 22 + 288 * (0.5 + 0.5 * Math.cos((Math.PI * (x - CREST)) / (VALLEY - CREST))) : 22);
const Y = (m: number) => SEA_Y - (m / 1000) * KM;

export const marineLayerFigure = figure(['burn'], (ctx, t) => {
  let hour = 6;
  let hot = 32;
  let breathe = 0;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const rng = makeRng(8);
  // Puffs of the gray, dealt once along the coast: a longer reach only uncovers more of them.
  const puffs = Array.from({ length: 150 }, () => ({ x: -10 + rng() * 425, y: rng(), r: 0.7 + rng() * 0.6, wave: rng() * 6.3 }));
  const now = () => {
    const { depthM, reach } = marineLayer(hour, hot);
    const edge = BEACH - 40 + reach * (W - BEACH + 40);
    const under = edge > VALLEY + 14;
    const valleyC = Math.round(hot - 12 + 12 * Math.max(0, Math.sin(((hour - 8) / 14) * Math.PI)));
    return { depthM, edge, under, valleyC: under ? Math.min(valleyC, 19) : valleyC, beachC: hour >= 6 && hour < 20 ? 17 : 15 };
  };
  /** How much day there is, 0 to 1, and how low the Sun. */
  const light = () => Math.max(0, Math.min(1, Math.min((hour - 5) / 2, (20.6 - hour) / 2)));

  function draw(c: Ctx): void {
    const { depthM, edge, under, valleyC } = now();
    const day = light();
    const low = Math.max(0, 1 - Math.abs(hour - 6) / 2, 1 - Math.abs(hour - 19.4) / 2);
    c.fillStyle = ramp(c, 0, 0, 0, SEA_Y, [[0, mix('#1c1848', '#5f8fd0', day)], [0.55, mix('#3a2f6c', '#a9c5e6', day)], [1, mix('#5d4580', low > 0.3 ? '#f4b08e' : '#f3dcd4', day)]]);
    c.fillRect(0, 0, W, SEA_Y);
    if (day < 0.5) {
      const s = makeRng(3);
      for (let i = 0; i < 34; i++) { c.fillStyle = fade('#fff6ea', (0.5 - day) * (0.8 + s())); c.fillRect(s() * W, s() * 130, 1.6, 1.6); }
    }
    // The Sun's round, east (over the valley) to west (over the sea).
    if (hour > 5.4 && hour < 20.2) {
      const k = (hour - 5.4) / 14.8;
      const [x, y] = [W - 24 - k * (W - 50), 196 - Math.sin(k * Math.PI) * 158];
      glow(c, x, y, 74, '#ffd28a', 0.6);
      c.fillStyle = mix('#ffb27c', '#fff3cf', Math.sin(k * Math.PI));
      c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill();
    }
    // Warm dry air over the lid, hotter over the valley.
    const heat = Math.max(0, (valleyC - 18) / 22) * day * (under ? 0.2 : 1);
    glow(c, 330, SEA_Y - 8, 150, '#ff8a4c', 0.7 * heat, 0.8);
    // The sea, and the cool damp air on it.
    c.fillStyle = ramp(c, 0, SEA_Y, 0, H, [[0, mix('#3d4f92', '#7fa3d0', day)], [1, mix('#26265c', '#4a69a8', day)]]);
    c.fillRect(0, SEA_Y - 1, W, H - SEA_Y + 1);
    const lid = Y(depthM);
    c.save();
    c.beginPath();
    c.moveTo(-10, SEA_Y + 2);
    c.lineTo(-10, lid);
    c.lineTo(edge - 16, lid);
    c.quadraticCurveTo(edge + 6, lid + 4, edge + 2, SEA_Y + 2);
    c.closePath();
    c.fillStyle = ramp(c, edge - 90, 0, edge + 2, 0, [[0, mix('#9aa0d0', '#e8ecf6', day, 0.55)], [1, mix('#9aa0d0', '#e8ecf6', day, 0)]]);
    c.fill();
    c.restore();
    // The gray itself, pressed flat under the lid.
    const thick = Math.max(26, (lid - SEA_Y) * -0.42);
    const dark = [mix('#4d477f', '#a79cc4', day), mix('#7f7ab0', '#d5cbe0', day), mix('#b6b3dc', '#fff6ea', day)] as const;
    c.save();
    c.beginPath();
    c.rect(-20, lid - 1, W + 40, H);
    c.clip();
    for (const pass of [0, 1] as const) {
      for (const p of puffs) {
        const end = Math.min(1, (edge - p.x) / 26);
        if (end <= 0.1) continue;
        const r = thick * 0.36 * p.r * (0.55 + 0.45 * end);
        const x = p.x + Math.sin(breathe * 0.9 + p.wave) * 3;
        const y = lid + r * 0.72 + p.y * Math.max(0, thick - r * 1.7) * end;
        if (!pass) c.fillStyle = dark[0];
        else c.fillStyle = ramp(c, x + r * 0.3, y - r, x - r * 0.2, y + r * 0.8, [[0, dark[2]], [0.35, dark[2]], [0.65, dark[1]], [1, mix('#4d477f', '#a79cc4', day, 0)]]);
        c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      }
    }
    c.restore();
    art.still(c, 'land', (p) => {
      const rough = wander(12, 9);
      const top: Pt[] = Array.from({ length: 84 }, (_, i): Pt => [BEACH + i * 4, Y(landM(BEACH + i * 4)) + rough(i * 4) * (landM(BEACH + i * 4) > 60 ? 1.6 : 0.3)]);
      sweep(p, top);
      p.lineTo(W + 4, H);
      p.lineTo(BEACH - 14, H);
      p.closePath();
      p.fillStyle = ramp(p, 0, Y(310), 0, H, [[0, '#7d6a9f'], [0.4, '#55467a'], [1, '#2f2650']]);
      p.fill();
      // Vineyard rows on the valley floor, and trees on the seaward side of the hills.
      p.strokeStyle = fade('#f0b07c', 0.55);
      p.lineWidth = 1.6;
      for (let x = 250; x < W; x += 11) { p.beginPath(); p.moveTo(x, Y(22) + 1); p.lineTo(x + 7, Y(22) + 1); p.stroke(); }
      p.fillStyle = '#3d3462';
      for (let x = 100; x < 158; x += 6) { const y = Y(landM(x)) + 1; p.beginPath(); p.moveTo(x - 3, y); p.lineTo(x, y - 9 - (x % 4)); p.lineTo(x + 3, y); p.fill(); }
    });
    // Night lies on the land too.
    c.fillStyle = fade('#1c1848', 0.42 * (1 - day));
    sweep(c, Array.from({ length: 84 }, (_, i): Pt => [BEACH + i * 4, Y(landM(BEACH + i * 4))]));
    c.lineTo(W + 4, H);
    c.lineTo(BEACH - 14, H);
    c.closePath();
    c.fill();
  }

  const live = svg('g');
  const breeze = airTraffic({ edge: INK.ink });
  art.svg.append(breeze.node, live);
  const paint = () => {
    const { depthM, edge, under, valleyC, beachC } = now();
    const day = hour >= 6 && hour < 20;
    const lid = Y(depthM);
    const over = (x: number) => Math.min(Y(landM(x)) - 16, SEA_Y - 22);
    const inland = Array.from({ length: 34 }, (_, i): Pt => [6 + i * 9.6, over(6 + i * 9.6)]);
    const pulling = day && hour >= 11 && !under;
    breeze.set(pulling ? [{ key: 'in', pts: inland, color: '#9cc0f2', speed: 280, gap: 240 - Math.min(140, (hot - 18) * 6) }, { key: 'up', pts: bend([352, Y(22) - 8], [356, 170], [346, 112]), color: NIGHT.parcel, speed: 280, gap: 200 - (hot - 18) * 5 }]
      : !day ? [{ key: 'creep', pts: inland.filter(([x]) => x < edge + 8), color: '#9cc0f2', speed: 280, gap: 260 }] : []);
    redraw(live,
      svg('path', { d: `M0,${lid - 3}H${W}`, stroke: INK.cream, 'stroke-width': 1.4, 'stroke-dasharray': '6 5', opacity: 0.85 }),
      words(388, lid - 9, `the lid, ${height(depthM, ctx.save.units)}`, { anchor: 'end' }),
      words(12, 34, `${hour >= 13 ? Math.floor(hour) - 12 : Math.floor(hour) || 12} ${hour < 12 ? 'a.m.' : 'p.m.'}`, { as: 'figure' }),
      words(12, H - 27, deg(beachC), { as: 'title' }), words(12, H - 11, 'beach', { as: 'note' }),
      words(388, H - 27, deg(valleyC), { as: 'title', anchor: 'end', color: valleyC >= 28 ? NIGHT.parcel : INK.cream }), words(388, H - 11, 'valley', { as: 'note', anchor: 'end' }),
      words(CREST + 2, H - 27, 'coast hills', { anchor: 'middle' }),
      ...(pulling ? [words(CREST + 14, Y(310) - 32, 'sea breeze', { anchor: 'middle', color: '#b4d8ff' })] : []),
    );
    const where = under ? 'The gray reaches right into the valley.' : edge > CREST ? 'The gray has spilled through the gap in the hills.' : edge > BEACH ? 'The gray sits over the beach and the coast hills; the valley is clear.' : 'Only a thin band of gray hangs offshore.';
    f.readout.textContent = `${where} ${day && hour >= 12 && !under ? (hot >= 26 ? 'The hot valley air rises and pulls the cool sea air in after it: the sea breeze.' : 'The valley is hardly warmer than the beach, so it pulls in only a weak sea breeze.') : !day ? 'At night the land cools, and the cool sea air creeps inland under the lid.' : under ? 'The hotter the valley was yesterday, the farther in it came.' : 'The Sun warms the ground, and the gray burns back toward the sea.'}`;
    art.paint();
    if (t.goal === 'burn' && hot >= 30 && hour >= 13 && hour <= 17 && edge > BEACH - 30 && edge < CREST) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { breathe += dt; breeze.move(dt); art.flow(); }, 4);
  const clock = slider('Time of day', 0, 23, 0.25, hour, (v) => `${Math.floor(v) % 12 || 12} ${v < 12 ? 'a.m.' : 'p.m.'}`, (v) => { hour = v; paint(); motion.wake(); }, 'ink');
  f.controls.append(
    player(clock, ctx, { seconds: 14 }).node, clock.node,
    slider('Valley’s afternoon high', 20, 40, 2, hot, (v) => deg(Math.round(v)), (v) => { hot = v; paint(); motion.wake(); }, 'parcel').node,
  );
  paint();
  return f.node;
});
