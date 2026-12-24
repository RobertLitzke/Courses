// Lesson F1's showpiece: Bretz's flood let loose on the real land. The water is
// worked out by flood-sim.ts and drawn on a block of eastern Washington.

import { el } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame, slider as logSlider } from 'didactics/figure';
import { hillshade, loadRelief, mapView, reliefFor, rgb, type Relief } from 'didactics/maps';
import { land, type Land } from '../../../../models/diagram-art/src/land';
import { ramp } from '../../../../models/diagram-art/src/paint';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { asset } from '../asset';
import { iceTop, makeFlood, WAYS, type Flood } from './flood-sim';
import { COL, figure, pills } from './kit';
import { LOOK } from './look';

const W = 400;
const H = 330;
/** The flood ends when this much has passed, cubic meters: what Glacial Lake Missoula held. The lesson keeps the source for the next one, so the figure does not name it. */
const LAKE = 2.1e12;
/** Days of flood to a second of play, and the last day shown. */
const PACE = 0.16;
const LAST = 6;
/** All the rivers of the world together, cubic meters a second. */
const RIVERS = 1.2e6;

const COLORS = {
  low: [176, 137, 79], high: [226, 192, 122], upland: [122, 112, 74], treeline: 900,
  rock: [82, 70, 74], beds: [[116, 92, 84], [88, 71, 72]], ice: [232, 240, 246],
  shallow: [126, 176, 190], deep: [38, 92, 130], foam: [244, 246, 238],
} as const;

const millions = (q: number) => `${(q / 1e6).toFixed(1)} million`;
const flowOf = (q: number) => (q >= 1e6 ? `${millions(q)} m³/s` : `${Number(q.toPrecision(2)).toLocaleString('en-US')} m³/s`);

// What the reader should be able to work out: which flood is big enough to
// leave the Columbia's valley, cross the divides and run in every scabland
// channel at once, and what it strips from the land on its way. The slider is
// the flow, the land is as it was before or after Grand Coulee was cut, and
// the names carry what each spillway takes.
export const bretzFloodFigure = figure(['braided'], (ctx, t) => {
  let flow = 300_000;
  let cut = false;
  let turn = -14;
  let relief: Relief | null = null;
  let flood: Flood | null = null;
  /** The land before and after Grand Coulee was cut, each made once. */
  const floods: Flood[] = [];
  let ground: Land | null = null;
  let poured = 0;
  let clock = 0;
  let on = false;
  let flat: { node: HTMLElement; paint: () => void } | null = null;

  const art: Stage = stage(W, H, (c) => {
    c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.55, LOOK.dusk[1]], [1, '#2a1a1c']]);
    c.fillRect(0, 0, W, H);
    if (!ground) return;
    const k = c.getTransform().a;
    c.drawImage(ground.draw(Math.round(W * k), Math.round(H * k), turn, clock), 0, 0, W, H);
  }, 0.4);
  const holder = el('div', {}, art.node);
  const f = frame({ drawing: holder, lines: 5 });
  const names = art.svg;
  names.setAttribute('aria-label', 'A block of eastern Washington seen from the south, with the ice sheet along its north side. The flood comes in at Spokane, in the northeast, and pours southwest over the plateau toward Pasco.');

  const day = () => (flood ? flood.time / 86400 : 0);
  const spent = () => poured >= LAKE;
  const say = () => {
    if (!flood) return 'Loading the land…';
    const q = flood.through();
    const running = q.filter((x) => x > 50_000).length;
    const size = flow < RIVERS ? `${flowOf(flow)} is ${flow < 90_000 ? 'about the Mississippi’s greatest recorded flood' : 'less than all the world’s rivers together'}` : `${flowOf(flow)} is ${flow / RIVERS < 1.5 ? 'about as much as' : `${Math.round(flow / RIVERS)} times`} all the world’s rivers together`;
    if (!flood.time) return `${size}. Ice blocks the Columbia, and a lake stands behind it. Drag the land to turn it, and let the flood go.`;
    if (spent()) return 'The flood has run out and the water drains away. Where it ran fast it has stripped the soil to dark basalt, in long strips that split and rejoin around islands of soil: the scablands.';
    if (running === 0) return `${size}. ${flow < 400_000 && !cut ? 'It stays in the valley behind the ice, and the plateau stays dry.' : 'The lake in the valley is rising toward the edge of the plateau.'}`;
    const list = WAYS.filter((_w, i) => q[i] > 50_000).map((w) => w.name);
    const said = list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
    return `${size}. ${running === 3 ? `It crosses the ridges and runs through ${said} at once${flood.atPasco() > 5 ? ', then backs up in a lake at Pasco' : ''}` : `Water is over the edge of the plateau and running through ${said}`}.`;
  };
  /** Names set so far this time round, so that a later one steps clear of them as the land turns. */
  let taken: { x: number; y: number; half: number; tall: number }[] = [];
  const label = (lon: number, lat: number, text: string, dy = -10, anchor: 'start' | 'middle' | 'end' = 'middle', note?: string) => {
    if (!ground) return [];
    const [x, y] = ground.at(lon, lat, W, H, turn);
    const half = text.length * 3.5;
    const xx = anchor === 'middle' ? Math.max(half + 6, Math.min(W - half - 6, x)) : Math.max(8, Math.min(W - 8, x));
    const mid = anchor === 'end' ? xx - half : xx;
    const tall = note ? 28 : 14;
    let yy = y + dy;
    for (const b of taken) if (Math.abs(b.x - mid) < b.half + half + 4 && yy < b.y + b.tall && b.y < yy + tall) yy = b.y + b.tall + 2;
    taken.push({ x: mid, y: yy, half, tall });
    return [words(xx, yy, text, { anchor }), note ? words(xx, yy + 14, note, { as: 'note', anchor }) : null];
  };
  const write = () => {
    const q = flood?.through() ?? [0, 0, 0];
    const carries = (i: number) => (q[i] > 50_000 ? millions(q[i]) : undefined);
    taken = [];
    const hours = Math.floor((day() % 1) * 24);
    redraw(names,
      words(14, 34, flood?.time ? `Day ${Math.floor(day()) + 1}` : 'Before the flood', { as: flood?.time ? 'figure' : 'title' }),
      flood?.time ? words(15, 52, `${hours} ${hours === 1 ? 'hour' : 'hours'}${spent() ? ', draining' : ''}`) : null,
      ...label(-119.5, 47.95, 'ice sheet', 0),
      ...label(-117.42, 47.66, 'Spokane', 14, 'end'),
      ...label(-119.27, 47.68, 'Grand Coulee', -8, 'middle', carries(0)),
      ...label(-118.6, 47.36, 'Crab Creek', -4, 'middle', carries(1)),
      ...label(-117.85, 47.2, 'Cheney–Palouse', 4, 'middle', carries(2)),
      ...label(-119.1, 46.24, 'Pasco', 4),
      words(W - 12, H - 10, `${flood?.time ? 'flows in m³/s, ' : ''}heights stretched 12 times`, { as: 'note', anchor: 'end' }),
    );
    f.readout.textContent = say();
  };
  const wet = () => {
    if (!flood || !ground) return;
    const g = flood;
    ground.water({
      w: g.w, h: g.h, step: g.step, ground: g.ground, depth: g.depth,
      bare: (i) => Math.min(1, g.scour[i]),
      speed: (i) => { const d = Math.max(1, g.depth[i]); return [(g.qx[i] + g.qx[Math.max(0, i - 1)]) / 2 / d, (g.qy[i] + g.qy[Math.max(0, i - g.w)]) / 2 / d]; },
    });
  };
  const paint = () => {
    art.paint();
    flat?.paint();
    write();
  };

  // ---- Running ----
  const go = el('button.btn', { type: 'button', disabled: true }) as HTMLButtonElement;
  const again = el('button.btn.btn-ghost', { type: 'button', disabled: true }, 'Start over') as HTMLButtonElement;
  const show = () => {
    const over = day() >= LAST;
    go.textContent = on ? 'Pause' : over ? 'Again' : flood?.time ? 'Go on' : 'Let the flood go';
  };
  const visible = () => { const b = holder.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
  const start = (): void => {
    if (on || !flood) return;
    on = true;
    show();
    let last = performance.now();
    let told = 0;
    const step = (now: number) => {
      if (!on || ctx.closed.aborted || !flood) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (visible()) {
        clock += dt;
        const was = flood.time;
        flood.run(dt * PACE * 86400, spent() ? 0 : flow, 14);
        if (!spent()) poured += (flood.time - was) * flow;
        wet();
        art.paint();
        flat?.paint();
        if (now - told > 160) {
          told = now;
          write();
          if (t.goal === 'braided' && flood.through().every((x) => x > 50_000)) t.done();
        }
        if (day() >= LAST) { on = false; show(); write(); return; }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const back = () => {
    on = false;
    flood?.reset();
    poured = 0;
    wet();
    paint();
    show();
  };
  go.addEventListener('click', () => {
    if (on) { on = false; show(); return; }
    if (day() >= LAST) back();
    start();
  });
  again.addEventListener('click', back);

  // ---- Turning the land by hand, sideways; up and down still scrolls the page ----
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  let grip: number | null = null;
  art.node.addEventListener('pointerdown', (e) => { grip = e.clientX; art.node.setPointerCapture?.(e.pointerId); });
  art.node.addEventListener('pointermove', (e) => {
    if (grip === null) return;
    turn = Math.max(-75, Math.min(75, turn + (e.clientX - grip) * 0.35));
    grip = e.clientX;
    paint();
  });
  // The same with the arrow keys.
  art.node.tabIndex = 0;
  art.node.setAttribute('role', 'group');
  art.node.setAttribute('aria-label', 'The land. The left and right arrow keys turn it.');
  art.node.addEventListener('keydown', (e) => {
    const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!way) return;
    e.preventDefault();
    turn = Math.max(-75, Math.min(75, turn + way * 5));
    paint();
  });
  for (const end of ['pointerup', 'pointercancel']) art.node.addEventListener(end, () => { grip = null; });

  const qs = logSlider('Flow', { value: flow, min: 70_000, max: 20_000_000, scale: 'log', show: flowOf, onInput: (v) => { flow = v; write(); }, color: COL.water });
  const lands = pills('Grand Coulee', { options: ['not yet cut', 'cut'], value: 0, color: 'old', onInput: (v: number) => {
    cut = v === 1;
    if (relief) flood = floods[v] ??= makeFlood(relief, { step: 5, cut });
    back();
  } });
  f.controls.append(el('div.fig-row', {}, go, again), qs.node, lands.node);
  show();
  write();
  ctx.closed.addEventListener('abort', () => { on = false; ground?.close(); }, { once: true });

  t.waitFor(reliefFor((p) => loadRelief(asset(p)), 'maps/scablands').then((r) => {
    relief = r;
    flood = floods[Number(cut)] = makeFlood(r, { step: 5, cut });
    ground = land(r, { colors: COLORS, tall: 12, base: -900, ice: (c, row) => iceTop(r, c, row), look: [0.02, -0.08], far: 2.5, pitch: 40 });
    if (!ground) {
      // No WebGL here: the same flood on a flat map.
      const view = mapView(r, { alt: 'A map of eastern Washington with the flood spreading over it.' });
      const shade = hillshade(r, undefined, 3);
      const [ice, water] = [rgb('#e8f0f6'), rgb('#3d7ea6')];
      flat = { node: view.node, paint: () => view.paint({ shade, relief: 0.85, colorAt: (i) => {
        const g = flood!;
        const j = Math.min(g.h - 1, Math.floor(Math.floor(i / r.width) / g.step)) * g.w + Math.min(g.w - 1, Math.floor((i % r.width) / g.step));
        return g.ice[j] ? ice : g.depth[j] > 1 ? water : null;
      } }) };
      holder.replaceChildren(view.node);
    }
    go.disabled = again.disabled = false;
    wet();
    show();
    paint();
  }).catch(() => { f.readout.textContent = 'The land could not be loaded here.'; }));
  return f.node;
});
