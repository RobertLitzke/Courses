// Lesson 6, Fossils in the schist: the three families of rock as the
// conditions a rock has met. Pick a starting rock, move it through depth and
// temperature, and see what it becomes. The igneous rocks and Bowen's order
// of crystals are in bowen.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { sheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, slider } from './kit';
import { INK, LOOK } from './look';
import { swatch, type Texture } from './swatches';

const W = 400;

// ---- Conditions: one rock, any depth and temperature --------------------------------------

type Parent = 'mud' | 'sand' | 'lime' | 'basalt' | 'granite';
type Family = 'sedimentary' | 'metamorphic' | 'igneous' | 'sediment' | 'partly molten' | 'molten';

interface Result {
  name: string;
  family: Family;
  tex: Texture;
  says: string;
}

interface ParentRock {
  label: string;
  /** Where it starts to melt (with a little water about, as in most crust), °C; and where it is all melt. Undefined: not in the crust. */
  solidus?: number;
  liquidus?: number;
  /** What it is at a temperature, deeper than the surface, from cold to the start of melting. */
  steps: [number, Result][];
  /** Cold but deep (a sinking plate): blueschist. */
  cold?: boolean;
  /** Its melt: what it makes when it cools deep down, and when it erupts. */
  magma?: { deep: string; erupted: string };
  /** What it makes when the weather gets at it. */
  weathers: string;
}

const meta = (name: string, tex: Texture, says: string): Result => ({ name, family: 'metamorphic', tex, says });

const PARENTS: Record<Parent, ParentRock> = {
  mud: {
    label: 'Mudstone',
    solidus: 680, liquidus: 900, cold: true,
    steps: [
      [-Infinity, { name: 'Shale', family: 'sedimentary', tex: 'layers', says: 'mud pressed and dried into rock that splits along its beds' }],
      [200, meta('Slate', 'slate', 'the clay recrystallizes into tiny aligned flakes, and the rock splits into thin sheets')],
      [350, meta('Phyllite', 'phyllite', 'the flakes grow big enough to give a silky sheen')],
      [450, meta('Schist', 'schist', 'glittering mica, with garnets growing in it')],
      [620, meta('Gneiss', 'gneiss', 'the minerals sort into pale and dark bands')],
    ],
    magma: { deep: 'granite', erupted: 'rhyolite or obsidian' },
    weathers: 'it crumbles back to mud',
  },
  sand: {
    label: 'Sandstone',
    steps: [
      [-Infinity, { name: 'Sandstone', family: 'sedimentary', tex: 'grains', says: 'grains of quartz sand glued together by a mineral cement' }],
      [250, meta('Quartzite', 'quartzite', 'the quartz grains grow into one another until the rock breaks across the grains, not around them')],
    ],
    weathers: 'it falls apart into sand again',
  },
  lime: {
    label: 'Limestone',
    steps: [
      [-Infinity, { name: 'Limestone', family: 'sedimentary', tex: 'shells', says: 'shells and lime mud from a warm sea floor' }],
      [250, meta('Marble', 'marble', 'the calcite regrows as interlocking crystals, and the fossils are wiped out')],
    ],
    weathers: 'rainwater, slightly acid, dissolves it away',
  },
  basalt: {
    label: 'Basalt',
    solidus: 850, liquidus: 1150, cold: true,
    steps: [
      [-Infinity, { name: 'Basalt', family: 'igneous', tex: 'basalt', says: 'dark lava rock, cooled fast at the surface' }],
      [300, meta('Greenschist', 'greenschist', 'green chlorite and epidote grow from the dark minerals')],
      [500, meta('Amphibolite', 'amphibolite', 'black needles of amphibole and white feldspar, lined up')],
    ],
    magma: { deep: 'gabbro', erupted: 'basalt' },
    weathers: 'it rots to clay and iron oxide quickly',
  },
  granite: {
    label: 'Granite',
    solidus: 680, liquidus: 900,
    steps: [
      [-Infinity, { name: 'Granite', family: 'igneous', tex: 'granite', says: 'coarse crystals of quartz, feldspar and mica, cooled slowly underground' }],
      [200, { name: 'Granite', family: 'igneous', tex: 'granite', says: 'almost unchanged: quartz and feldspar already belong at these temperatures' }],
      [500, meta('Gneiss', 'gneiss', 'squeezed while hot, its minerals sort into bands: granite has become gneiss')],
    ],
    magma: { deep: 'granite', erupted: 'rhyolite or obsidian' },
    weathers: 'the feldspar rots to clay and the quartz is set free as sand',
  },
};

export function rockAt(parent: Parent, t: number, km: number): Result {
  const p = PARENTS[parent];
  if (p.liquidus !== undefined && t >= p.liquidus) {
    const m = p.magma!;
    return km < 1
      ? { name: 'Lava', family: 'molten', tex: 'melt', says: `all melted, and at the surface: it will cool fast to ${m.erupted}` }
      : { name: 'Magma', family: 'molten', tex: 'melt', says: `all melted. Cooled slowly down here it makes ${m.deep}; erupted, the same melt makes ${m.erupted}` };
  }
  if (p.solidus !== undefined && t >= p.solidus) {
    return { name: 'Migmatite', family: 'partly molten', tex: 'migmatite', says: `the first melt gathers in pale veins and pods that would cool to ${p.magma!.deep}, while the rest stays solid` };
  }
  if (km < 1 && t < 60) return { name: 'Sediment', family: 'sediment', tex: 'sediment', says: `at the surface, wind, water and frost get at it: ${p.weathers}` };
  if (p.cold && km > 15 && t >= 200 && t / km < 10) return meta('Blueschist', 'blueschist', 'deep but cold, as where a plate sinks: blue minerals grow that need high pressure');
  return [...p.steps].reverse().find(([from]) => t >= from)![1];
}

const FAMILY_COL: Record<Family, string> = {
  sediment: '#d4a54a',
  sedimentary: '#c9a66b',
  metamorphic: '#a8448f',
  'partly molten': '#d9733b',
  molten: COL.heat,
  igneous: '#5d5a63',
};

const T_MAX = 1200;
const KM_MAX = 40;
const CX0 = 40;
const CX1 = 268;
const CY0 = 30;
const CY1 = 246;
const TX = (t: number) => CX0 + (t / T_MAX) * (CX1 - CX0);
const KY = (km: number) => CY0 + (km / KM_MAX) * (CY1 - CY0);

const PICKS: { value: Parent; label: string }[] = (Object.keys(PARENTS) as Parent[]).map((k) => ({ value: k, label: PARENTS[k].label }));

// What it is for: predicting what heat and depth make of a rock, and seeing
// that granite and mudstone start to melt long before basalt does.
export const conditionsFigure = figure(['migmatite'], (_ctx, t) => {
  const art = sheet(W, 262, ...LOOK.paper, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  let parent: Parent = 'mud';
  let km = 10;
  let temp = 100;
  let open = false;

  const fields = (p: ParentRock): SVGElement[] => {
    const out: SVGElement[] = [];
    const band = (a: number, b: number, fill: string, opacity: number) =>
      out.push(svg('rect', { x: TX(a), y: KY(0), width: TX(b) - TX(a), height: KY(KM_MAX) - KY(0), fill, opacity }));
    const meltAt = p.solidus ?? T_MAX;
    band(0, 200, FAMILY_COL.sedimentary, 0.42);
    band(200, meltAt, FAMILY_COL.metamorphic, 0.3);
    if (p.solidus !== undefined) {
      band(p.solidus, p.liquidus!, FAMILY_COL['partly molten'], 0.5);
      band(p.liquidus!, T_MAX, COL.heat, 0.62);
    }
    if (p.cold) out.push(svg('polygon', { points: `${TX(200)},${KY(20)} ${TX(400)},${KY(KM_MAX)} ${TX(200)},${KY(KM_MAX)}`, fill: '#6f8fb3', opacity: 0.45 }));
    // Each band's name, written along it where the usual-warming line does not cross: at the foot of the cool bands, the head of the hot ones.
    const tag = (a: number, b: number, text: string, foot: boolean, color: string = INK) => {
      if (TX(b) - TX(a) < 14) return;
      const xx = (TX(a) + TX(b)) / 2 + (foot ? 4 : -4);
      const yy = foot ? KY(KM_MAX) - 5 : KY(0) + 6;
      const tx = words(xx, yy, text, { edge: 'none', color });
      tx.setAttribute('transform', `rotate(${foot ? -90 : 90} ${xx} ${yy})`);
      out.push(tx);
    };
    tag(0, 200, 'unchanged', true);
    tag(200, meltAt, 'recrystallizes', true, '#6a2459');
    if (p.solidus !== undefined) {
      tag(p.solidus, p.liquidus!, 'part melts', false, '#7a3110');
      tag(p.liquidus!, T_MAX, 'all melt', false, '#6e1f12');
    } else out.push(words(TX(1190), KY(3), 'never melts here', { as: 'note', anchor: 'end', edge: 'none', color: INK }));
    return out;
  };
  const plain = { as: 'note', edge: 'none', color: INK } as const;
  const usual = Math.atan2(KY(KM_MAX) - KY(0), TX(15 + 25 * KM_MAX) - TX(15)) * (180 / Math.PI);
  const usualName = () => {
    const [x, y] = [TX(400) + 7, KY(15.4) - 5];
    const tx = words(x, y, 'usual warming', plain);
    tx.setAttribute('transform', `rotate(${usual} ${x} ${y})`);
    return tx;
  };
  const axes = () => [
    line(TX(0), KY(0), TX(T_MAX), KY(0), INK, 1.2),
    line(TX(0), KY(0), TX(0), KY(KM_MAX), INK, 1.2),
    ...[0, 400, 800, 1200].map((tt) => words(TX(tt), KY(0) - 5, tt === 1200 ? '1200 °C' : `${tt}`, { ...plain, anchor: tt === 1200 ? 'end' : 'middle' })),
    ...[10, 20, 30, 40].map((d) => words(TX(0) - 4, KY(d) + 4, `${d}`, { ...plain, anchor: 'end' })),
    words(3, KY(0) - 5, 'km', plain),
    // The usual warming with depth in continental crust.
    line(TX(15), KY(0), TX(15 + 25 * KM_MAX), KY(KM_MAX), INK, 1.4, { 'stroke-dasharray': '4 3', opacity: 0.7 }),
    usualName(),
  ];

  const paint = () => {
    const p = PARENTS[parent];
    const r = rockAt(parent, temp, km);
    const px = TX(temp);
    const py = KY(km);
    const sx = 288;
    const sy = 40;
    const sw = 100;
    redraw(g,
      ...fields(p),
      ...axes(),
      svg('path', { d: `M${CX0},${py} H${px} M${px},${CY0} V${py}`, stroke: INK, 'stroke-width': 1, opacity: 0.55, fill: 'none' }),
      svg('circle', { cx: px, cy: py, r: 8, fill: FAMILY_COL[r.family], stroke: COL.paper, 'stroke-width': 2.5 }),
      words(sx + sw / 2, 18, p.label, { ...plain, anchor: 'middle' }),
      words(sx + sw / 2, 33, 'becomes', { ...plain, anchor: 'middle' }),
      svg('rect', { x: sx - 2, y: sy - 2, width: sw + 4, height: sw + 4, rx: 5, fill: FAMILY_COL[r.family] }),
      ...swatch(r.tex, sx, sy, sw, sw),
      words(sx + sw / 2, sy + sw + 24, r.name, { as: 'title', anchor: 'middle', edge: 'none', color: INK }),
      svg('circle', { cx: sx + 6, cy: sy + sw + 36, r: 4, fill: FAMILY_COL[r.family] }),
      ...(r.family === 'sediment' ? ['loose sediment'] : r.family === 'molten' ? ['melt (igneous', 'when cool)'] : r.family === 'partly molten' ? ['metamorphic', 'and igneous'] : [r.family])
        .map((text, i) => words(sx + 14, sy + sw + 40 + i * 15, text, plain)),
    );
    if (!open) return;
    f.readout.textContent = `${km} km down at ${temp} °C. ${r.name}: ${r.says}.`;
    if (parent === 'mud' && r.name === 'Migmatite' && t.goal === 'migmatite') t.done();
  };

  const ds = slider('Depth', 0, KM_MAX, 1, km, (v) => `${v} km`, (v) => { km = v; paint(); }, 'old');
  const ts = slider('Temperature', 0, T_MAX, 10, temp, (v) => `${v} °C`, (v) => { temp = v; paint(); }, 'heat');
  const pick = segmented(PICKS, parent, (v) => { parent = v; paint(); });

  // Drag the dot (or tap the chart) to set both at once.
  const hit = svg('rect', { x: CX0, y: CY0, width: CX1 - CX0, height: CY1 - CY0, fill: 'transparent', style: 'cursor: crosshair; touch-action: none' });
  art.svg.append(hit);
  const toChart = (e: PointerEvent) => {
    const m = art.svg.getScreenCTM?.();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    ts.set(Math.round(Math.min(T_MAX, Math.max(0, ((pt.x - CX0) / (CX1 - CX0)) * T_MAX)) / 10) * 10);
    ds.set(Math.round(Math.min(KM_MAX, Math.max(0, ((pt.y - CY0) / (CY1 - CY0)) * KM_MAX))));
  };
  let dragging = false;
  hit.addEventListener('pointerdown', (e) => {
    if (!open) return;
    dragging = true;
    hit.setPointerCapture?.(e.pointerId);
    toChart(e);
  });
  hit.addEventListener('pointermove', (e) => { if (dragging) toChart(e); });
  hit.addEventListener('pointerup', () => { dragging = false; });

  f.controls.append(pick, ds.node, ts.node);
  paint();
  guessFirst(t, f, {
    ask: 'A slab of granite and a slab of basalt are buried side by side and slowly heated. Which starts to melt first? Guess first.',
    options: ['Granite', 'Basalt', 'Both at the same temperature'],
    answer: 0,
    sliders: [ds, ts],
    hidden: [pick],
    after: (guess) => {
      open = true;
      paint();
      f.readout.textContent = `You guessed ${['granite', 'basalt', 'both at once'][guess]}. Pick each rock in turn and drag the dot across the chart, or use the sliders: the shaded bands move with the rock.`;
    },
  });
  return f.node;
});
