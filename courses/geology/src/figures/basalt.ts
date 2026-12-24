// Lesson 4, The rock that was once on fire: molten rock that cools fast makes
// glass, slowly makes crystals. The columns of a cooling flow are in columns.ts.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { segmented } from 'didactics/ui';
import { photoNode } from '../photos';
import { choices, COL, figure, frame, lock, lockIn, rgbOf, slider } from './kit';
import { INK, LOOK } from './look';
import { sheet } from '../../../../models/diagram-art/src/sheet';

// ---- Hall's furnace: cooling speed and crystal size ----------------------------------

type Melt = 'dark' | 'pale';

interface Mineral {
  color: string;
  share: number;
}

const MINERALS: Record<Melt, Mineral[]> = {
  // Basalt's minerals: plagioclase feldspar, pyroxene, a little olivine and magnetite.
  dark: [
    { color: '#d8d2c4', share: 0.45 },
    { color: '#2f2b28', share: 0.38 },
    { color: '#617b3c', share: 0.11 },
    { color: '#121212', share: 0.06 },
  ],
  // Granite's: quartz, two feldspars, a little black mica.
  pale: [
    { color: '#b9b4ad', share: 0.3 },
    { color: '#d6a088', share: 0.35 },
    { color: '#efe9dd', share: 0.25 },
    { color: '#1f1a17', share: 0.1 },
  ],
};
const GLASS: Record<Melt, string> = { dark: '#1d1b20', pale: '#151317' };

interface Rock {
  name: string;
  photo?: string;
  says: string;
}

/** The rock a melt becomes, by crystal size in millimeters (0 for glass). */
function rockFor(melt: Melt, mm: number, crystalline: number): Rock {
  if (crystalline < 0.5) {
    return melt === 'dark'
      ? { name: 'Black glass', says: 'like the glassy skin on a lava flow that met water or cold air' }
      : { name: 'Obsidian', photo: 'obsidian', says: 'volcanic glass, sharp enough for stone-age blades' };
  }
  if (mm < 1) return melt === 'dark' ? { name: 'Basalt', photo: 'basalt', says: 'crystals too small to see without a lens' } : { name: 'Rhyolite', photo: 'rhyolite', says: 'crystals too small to see without a lens' };
  if (mm < 3) return melt === 'dark' ? { name: 'Dolerite', says: 'crystals about a millimeter across, just visible' } : { name: 'Microgranite', says: 'crystals about a millimeter across, just visible' };
  return melt === 'dark' ? { name: 'Gabbro', photo: 'gabbro', says: 'crystals several millimeters across, easy to see' } : { name: 'Granite', photo: 'granite', says: 'crystals several millimeters across, easy to see' };
}

/** Crystal size in mm after cooling for `seconds`; glass below about ten minutes. */
const crystalMm = (seconds: number) => 0.02 * Math.pow(Math.max(1, seconds / 60), 0.25);
/** How much of the melt has crystallized, 0 to 1. */
const crystallized = (seconds: number) => Math.min(1, Math.max(0, (Math.log10(seconds) - 2.6) / 1.6));

const sayTime = (s: number) => {
  const units: [number, string][] = [[3.15e7, 'year'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
  for (const [u, name] of units) {
    if (s >= u) {
      const v = s / u;
      const n = v >= 100 ? Math.round(v / 10 ** (Math.floor(Math.log10(v)) - 1)) * 10 ** (Math.floor(Math.log10(v)) - 1) : Math.round(v);
      return `${n.toLocaleString('en')} ${name}${n === 1 ? '' : 's'}`;
    }
  }
  return '1 second';
};

const TW = 400;
const TH = 170;
/** The view is 2 cm across. */
const MM_PER_PX = 20 / TW;

function paintTexture(ctx: CanvasRenderingContext2D, melt: Melt, mm: number, crystalline: number): void {
  const img = ctx.createImageData(TW, TH);
  const glass = rgbOf(GLASS[melt]);
  const minerals = MINERALS[melt].map((m) => ({ ...m, rgb: rgbOf(m.color) }));
  const cell = Math.max(1.2, mm / MM_PER_PX);
  const gw = Math.ceil(TW / cell) + 2;
  const gh = Math.ceil(TH / cell) + 2;
  // One seed per grid square, jittered; each seed is a crystal (or glass).
  const seeds: { x: number; y: number; c: readonly number[]; crystal: boolean }[] = [];
  const rng = makeRng(7);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      let r = rng();
      let m = minerals[0];
      for (const mi of minerals) {
        if (r < mi.share) { m = mi; break; }
        r -= mi.share;
      }
      // Lighter and darker grains of the same mineral, as light catches them.
      const tint = 0.85 + rng() * 0.3;
      seeds.push({ x: (i - 1 + rng()) * cell, y: (j - 1 + rng()) * cell, c: m.rgb.map((v) => v * tint), crystal: rng() < crystalline });
    }
  }
  for (let y = 0; y < TH; y++) {
    for (let x = 0; x < TW; x++) {
      const gi = Math.floor(x / cell) + 1;
      const gj = Math.floor(y / cell) + 1;
      let d1 = Infinity;
      let d2 = Infinity;
      let best = seeds[0];
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const s = seeds[(gj + dj) * gw + gi + di];
          if (!s) continue;
          const d = (s.x - x) ** 2 + (s.y - y) ** 2;
          if (d < d1) { d2 = d1; d1 = d; best = s; } else if (d < d2) d2 = d;
        }
      }
      // Glass shines in broad, curved bands.
      const sheen = 1 + 0.25 * Math.max(0, Math.sin(x / 47 + y / 23 + Math.sin(y / 31) * 2));
      let c: readonly number[] = best.crystal ? best.c : glass.map((v) => v * sheen);
      if (best.crystal && cell > 4 && Math.sqrt(d2) - Math.sqrt(d1) < 0.9) c = c.map((v) => v * 0.6);
      const k = (y * TW + x) * 4;
      img.data[k] = c[0];
      img.data[k + 1] = c[1];
      img.data[k + 2] = c[2];
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** The rocks along the scale of cooling times, log10 seconds, where each begins. */
const BANDS: Record<Melt, [number, string][]> = {
  dark: [[0, 'black glass'], [3.4, 'basalt'], [8.57, 'dolerite'], [10.48, 'gabbro']],
  pale: [[0, 'obsidian'], [3.4, 'rhyolite'], [8.57, ''], [10.48, 'granite']],
};
const VIEW = 176;

// What it is for: seeing that one melt gives glass, fine rock or coarse rock,
// and that time alone decides which. The scale below the close-up is the whole
// range, so a minute and a million years can be compared.
export const furnaceFigure = figure(['crystals'], (_ctx, t) => {
  const art = sheet(TW, 272, ...LOOK.paper, LOOK.grain);
  art.svg.setAttribute('aria-label', 'A close-up of the cooled rock, 2 centimeters across, over a scale of cooling times from a second to a million years.');
  const canvas = el('canvas', { width: TW, height: TH, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  canvas.style.cssText = `position:absolute;left:0;top:0;width:100%;height:${((100 * VIEW) / 272).toFixed(2)}%;display:block`;
  art.node.prepend(canvas);
  const g = svg('g');
  art.svg.append(g);
  const ctx = canvas.getContext?.('2d') ?? null;
  const name = el('p');
  name.style.cssText = `margin:0;font-weight:600;font-size:0.92rem;line-height:1.4;color:${INK}`;
  const shot = el('div');
  shot.style.cssText = 'width:44%;flex:none;font-size:0.72rem;';
  const side = el('div', {}, name);
  side.style.cssText = 'flex:1;min-width:0;';
  const row = el('div', {}, shot, side);
  row.style.cssText = `display:flex;gap:12px;align-items:flex-start;padding:8px 14px 10px;background:${LOOK.paper[1]}`;
  const f = frame({ drawing: el('div', {}, art.node, row), lines: 3 });
  let melt: Melt = 'dark';
  let logT = 1.5;
  let open = false;
  let shown = '';
  const paint = () => {
    const seconds = 10 ** logT;
    const mm = crystalMm(seconds);
    const cr = crystallized(seconds);
    const rock = rockFor(melt, mm, cr);
    if (ctx) paintTexture(ctx, melt, mm, cr);
    if (rock.photo !== shown) {
      shown = rock.photo ?? '';
      const photo = rock.photo ? photoNode(rock.photo, { aspect: 1.5 }) : null;
      shot.replaceChildren(...(photo ? [photo] : []));
      // The credit goes beside the photo, under the name, so the controls stay on the screen.
      const credit = photo?.querySelector('figcaption');
      credit?.setAttribute('style', 'padding:4px 0 0');
      credit?.querySelectorAll<HTMLElement>('p, a').forEach((n) => { n.style.color = LOOK.color.soft; });
      side.replaceChildren(name, ...(credit ? [credit] : []));
      shot.style.display = rock.photo ? '' : 'none';
    }
    name.textContent = `${rock.name}: ${rock.says}.`;
    // The rock and its name are the answer, so until the guess the close-up is the hot melt.
    row.style.display = open ? 'flex' : 'none';
    const X = (v: number) => 14 + (v / 13.5) * 372;
    redraw(g,
      ...(open ? [] : [svg('rect', { width: TW, height: VIEW, fill: '#c9502a' }), LOOK.cream(TW / 2, VIEW / 2 + 4, 'melted basalt, still glowing', { anchor: 'middle' })]),
      svg('rect', { x: 268, y: VIEW - 30, width: 122, height: 22, rx: 4, fill: '#171b30', opacity: 0.82 }),
      line(276, VIEW - 19, 326, VIEW - 19, LOOK.color.cream, 2.4), LOOK.cream(334, VIEW - 15, '2.5 mm'),
      LOOK.ink(14, 193, 'time it takes to cool, each step ten times longer'),
      // The names wait for the guess: they are its answer.
      ...(open ? BANDS[melt].map(([from, text], i, all) => svg('g', {},
        svg('rect', { x: X(from).toFixed(1), y: 206, width: (X(all[i + 1]?.[0] ?? 13.5) - X(from) - 1.5).toFixed(1), height: 24, fill: ['#26242c', '#4b4a56', '#62616a', '#77767a'][i], ...(logT >= from && logT < (all[i + 1]?.[0] ?? 99) ? { stroke: COL.heat, 'stroke-width': 2.4 } : {}) }),
        LOOK.cream((X(from) + X(all[i + 1]?.[0] ?? 13.5)) / 2 - 0.7, 222, text, { anchor: 'middle', color: '#ffffff' }))) : [svg('rect', { x: X(0), y: 206, width: X(13.5) - X(0), height: 24, fill: COL.mud, opacity: 0.35 })]),
      ...([[0, '1 second'], [3.556, '1 hour'], [7.5, '1 year'], [10.5, '1,000'], [13.5, '1 million']] as const).flatMap(([v, text], i) => [line(X(v), 230, X(v), 236, INK, 1.2), LOOK.soft(X(v), 249, text, { anchor: i === 0 ? 'start' : i === 4 ? 'end' : 'middle' })]),
      LOOK.soft(386, 264, 'years', { anchor: 'end' }),
      svg('path', { d: `M${X(logT)},207l-6,-10h12Z`, fill: COL.heat, stroke: '#ffffff', 'stroke-width': 1.2 }),
    );
    if (!open) return;
    f.readout.textContent = cr < 0.5
      ? `Cooled in ${sayTime(seconds)}. The atoms had no time to line up into crystals, so the melt froze as glass.`
      : `Cooled over ${sayTime(seconds)}. Crystals had time to grow, to about ${mm < 1 ? `${Math.round(mm * 100) / 100} mm` : `${Math.round(mm)} mm`} across. ${melt === 'dark' ? 'Same melt, same minerals' : 'A paler melt, richer in silica, makes quartz and pink feldspar'}; only the cooling time changed the size.`;
    if (melt === 'dark' && cr >= 0.5 && t.goal === 'crystals') t.done();
  };
  const ts = slider('Cooling time', 0, 13, 0.1, logT, (v) => sayTime(10 ** v), (v) => { logT = v; paint(); }, 'heat');
  const mix = segmented([{ value: 'dark', label: 'Basalt melt' }, { value: 'pale', label: 'Granite melt' }] as const, 'dark', (v) => { melt = v; paint(); });
  mix.style.display = 'none';
  const pick = choices(['Black glass', 'Basalt again, with crystals', 'A loose powder'], () => (go.disabled = false));
  const go = lockIn('Lock it in', () => {
    const guess = pick.picked();
    if (guess < 0) return;
    t.keep(guess);
    pick.mark(0);
    go.remove();
    lock([ts], false);
    mix.style.display = '';
    open = true;
    paint();
    f.readout.textContent = guess === 0
      ? 'Right: cooled in a minute or so, the melted basalt froze as black glass. Now let it cool more slowly.'
      : 'Cooled in a minute or so, the melted basalt froze as black glass, with no crystals at all. Now let it cool more slowly.';
  });
  go.disabled = true;
  lock([ts], true);
  f.controls.append(pick.node, go, mix, ts.node);
  paint();
  f.readout.textContent = 'Hall melts a lump of basalt in a furnace, then takes it out and lets it cool in about a minute. What does he get? Guess first.';
  if (typeof t.kept === 'number') {
    pick.pick(t.kept);
    go.click();
  }
  return f.node;
});
