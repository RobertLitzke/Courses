// Lesson 3's showpiece: one zoom from a spadeful of soil down to a bacterium.
//
// What the reader should be able to work out: how much lives at each size
// between a spade and a grain of clay, that all of it crowds round the root
// because the root is feeding it, and that the root gets its nitrogen back
// only when something eats the bacteria.
//
// So there is one slider that dives, with nothing cut or swapped on the way
// (a pinch or a tap does the same), and one row that takes away the grazers or
// the sugar and lets days go by. The ground is worked out for every pixel
// (dive-ground.ts), the feeding by core/rhizosphere.ts, and the creatures go
// at their real sizes and speeds (dive-life.ts).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { barFor, CLOSEST, lengthOf, run, setGrazers, settle, valueAt, WIDEST } from '../../core/rhizosphere';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { leader, span, words } from '../../../../../models/diagram-art/src/type';
import { HUE } from './dive-bodies';
import { ground } from './dive-ground';
import { life, type Camera } from './dive-life';
import { flat, namesFor, PLATE, seedling } from './dive-words';
import { figure, frame, pills, slider } from './kit';

const [W, H] = [400, 372];
/** Days to a second once something is taken away, and the last day shown. */
const PACE = 0.7;
const LAST = 10;
const START = 0;
/** How deep the dive has gone, 0 to 1, for a view, and back. */
const DEEP = Math.log(WIDEST / CLOSEST);
const viewAt = (deep: number) => WIDEST * Math.exp(-DEEP * deep);
type Gone = 'nothing' | 'grazers' | 'sugar';
const CHOICES: { gone: Gone; name: string }[] = [{ gone: 'nothing', name: 'All there' }, { gone: 'grazers', name: 'No grazers' }, { gone: 'sugar', name: 'No sugar' }];

export const diveFigure = figure(['loop'], (ctx, t) => {
  let deep = START;
  let gone: Gone = 'nothing';
  let was: Gone = 'nothing';
  let reached = false;
  let day = LAST;
  const pore = settle();
  const alive = life(pore);
  const usual = { taken: pore.taken, sugar: valueAt(pore.sugar, 5), bacteria: alive.seen().bacteria };
  /** Of the usual, what the root gets now; and the leaf's greenness, which lags behind. */
  let [share, green, lamp] = [1, 1, 1];

  // ---- The picture ----
  const shader = ground();
  const held = document.createElement('canvas');
  let heldKey = '';
  let settledAt = 0;
  const cam = (): Camera => { const view = viewAt(deep); return { view, x: view * 0.04, y: view * -0.02, w: W, h: H }; };
  const art = stage(W, H, (c: Ctx) => {
    const at = cam();
    const wide = c.canvas.width;
    // Half the pixels while the view is on the move, all of them once it stops.
    const sharp = performance.now() - settledAt > 140 ? 1 : 0.55;
    const values = { view: at.view, eye: [at.x, at.y], lamp: Math.round(lamp * 50) / 50, crowd: Math.round(Math.min(1, valueAt(pore.bacteria, 5) / 1400) * 25) / 25 };
    if (shader) {
      const key = JSON.stringify([values, wide]) + sharp;
      if (key !== heldKey) {
        heldKey = key;
        const pic = shader.draw(Math.round(wide * sharp), Math.round(((wide * H) / W) * sharp), values);
        [held.width, held.height] = [pic.width, pic.height];
        held.getContext('2d')?.drawImage(pic, 0, 0);
      }
      c.imageSmoothingQuality = 'high';
      c.drawImage(held, 0, 0, W, H);
    } else flat(c, at, lamp);
    alive.paint(c, at, pore);
    seedling(c, green, at);
  }, 0.22);
  art.svg.setAttribute('aria-label', 'Soil cut open and lit by the root that runs through it. The view goes from a spadeful, with an earthworm in its burrow, down to bacteria on the wall of a root hair.');
  const f = frame({ drawing: art.node, lines: 5 });

  // ---- The words ----
  const days = () => day < LAST;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const say = (): string => {
    const view = viewAt(deep);
    const count = alive.seen().bacteria;
    const times = count / usual.bacteria;
    const d = `Day ${Math.max(1, Math.ceil(day))}`;
    if (gone === 'grazers') return `${d} without grazers. Nothing eats the bacteria, and the pore holds ${times < 1.95 ? pct(times - 1) + ' more of them' : `${Math.round(times)} times as many`}. The nitrogen they took up stays in their bodies, and the root gets ${pct(share)} of what it did.`;
    if (gone === 'sugar') return `${d} without sugar from the root. ${times > 0.3 ? 'The bacteria are starving and being eaten' : `${count ? `Only ${count}` : 'None'} of the ${usual.bacteria} bacteria in this pore are left, and their grazers starve too`}. Fewer bacteria pull nitrogen out of dead matter, and the root gets ${pct(share)} of what it did.`;
    if (days()) return `${d}. ${was === 'grazers' ? 'The grazers are back and eating. Most of the nitrogen in each bacterium is more than they need, and they release it beside the root' : 'The root leaks sugar again. The bacteria grow back first, and the grazers follow their food'}. The root gets ${pct(share)} of its usual nitrogen.`;
    if (view > 60_000) return 'A spadeful, cut open. A teaspoon of this soil, spread as thin as paper, would cover the picture and hold up to a billion bacteria. Dive with the slider, a pinch or a tap.';
    if (view > 7000) return 'Crumbs of soil with air between them, around one fine root. The light stands for the sugar that the root leaks, and it fades out within a few mm.';
    if (view > 1100) return 'The root is 0.36 mm thick. Its hairs are 12 µm wide, about a sixth of a hair on your head, and reach out between grains of sand and silt.';
    if (view > 110) return `A pore beside the root, wet, with a bubble of air. A slice 3 µm thick holds ${alive.seen().bacteria.toLocaleString('en-US')} bacteria, most of them near the hairs that feed them. Amoebas, small flagellates and a passing nematode eat them.`;
    return 'Bacteria 2 µm long, on the wall of a root hair and among flakes of clay. Those with a tail swim 10 times their own length in a second, toward the sugar. Now take something away.';
  };
  const names = svg('g', { 'pointer-events': 'none' });
  const write = () => {
    const at = cam();
    const bar = barFor(at.view);
    const long = (bar * W) / at.view;
    const count = alive.seen().bacteria;
    redraw(names,
      words(13, 34, lengthOf(at.view), { as: 'figure' }),
      words(14, 51, 'across', { as: 'note' }),
      ...namesFor(at, alive.seen()).flatMap((n) => [leader(n.x + (n.text ? (n.end ? 3 : -3) : 0), n.y - 4, n.px, n.py), words(n.x, n.y, n.text, { anchor: n.end ? 'end' : 'start' })]),
      span(W - 14 - long, H - 14, W - 14, H - 14), words(W - 14 - long / 2, H - 21, lengthOf(bar), { as: 'note', anchor: 'middle' }),
      ...(at.view < 1100 && at.view > 40 ? [words(13, H - 28, count.toLocaleString('en-US'), { as: 'title', color: HUE.bacterium }), words(13, H - 13, 'bacteria in this pore', { as: 'note' })] : []),
      words(PLATE.x + PLATE.w / 2, PLATE.y + PLATE.h - 20, pct(Math.min(1.99, share)), { as: 'title', anchor: 'middle', edge: 'none', color: share < 0.6 ? '#f1cf62' : '#bfe58b' }),
      words(PLATE.x + PLATE.w / 2, PLATE.y + PLATE.h - 7, 'nitrogen', { as: 'note', anchor: 'middle', edge: 'none' }),
      ...(days() || gone !== 'nothing' ? [words(PLATE.x - 8, PLATE.y + 14, `Day ${Math.max(1, Math.ceil(day))}`, { as: 'title', anchor: 'end' })] : []),
    );
    f.readout.textContent = say();
  };

  // ---- Time ----
  /** Either order counts: dive and then take the grazers away, or the other way round. */
  const check = () => { if (t.goal === 'loop' && reached && gone === 'grazers' && share < 0.5) t.done(); };
  const pass = (span_: number) => {
    run(pore, { sugar: gone !== 'sugar', grazers: gone !== 'grazers' }, span_ * 24);
    share = pore.taken / usual.taken;
    green += (Math.min(1, share) - green) * Math.min(1, span_ / 2.2);
    check();
  };
  const shine = () => { const s = Math.min(1, valueAt(pore.sugar, 5) / usual.sugar); return gone === 'sugar' ? s : 0.8 + 0.2 * s; };
  let told = 0;
  const going = stir(art.node, ctx, (dt) => {
    alive.move(dt, pore, gone !== 'sugar', gone !== 'grazers');
    if (days()) {
      const step = Math.min(LAST - day, dt * PACE);
      day += step;
      pass(step);
      if (days()) going.wake();
    }
    lamp += (shine() - lamp) * Math.min(1, dt * 2.5);
    art.flow();
    const now = performance.now();
    if (now - told > 130) { told = now; write(); }
  }, 7);
  const paint = () => { art.paint(); write(); };
  let sharpen: ReturnType<typeof setTimeout> | undefined;
  const look = () => {
    settledAt = performance.now();
    // From here a bacterium is a rod of its own on the picture.
    if (viewAt(deep) <= 200) reached = true;
    check();
    clearTimeout(sharpen);
    sharpen = setTimeout(() => { if (!ctx.closed.aborted) paint(); }, 170);
    going.wake();
    paint();
  };

  // ---- Controls ----
  const dive = slider('Dive', 0, 1, 0.001, deep, (d) => `${lengthOf(viewAt(d))} across`, (d) => { deep = d; look(); }, 'sand');
  const pick = pills('Who and what is there', { options: CHOICES.map((x) => x.name), value: 0, color: 'clay', onInput: (i: number) => {
    const next = CHOICES[i].gone;
    if (next === gone) return;
    was = gone;
    gone = next;
    if (gone === 'grazers') setGrazers(pore, false);
    else if (was === 'grazers') setGrazers(pore, true);
    day = 0;
    if (!going.wake()) {
      // No motion: straight to the last day.
      pass(LAST);
      day = LAST;
      green = Math.min(1, share);
      lamp = shine();
      for (let k = 0; k < 40; k++) alive.move(0.05, pore, gone !== 'sugar', gone !== 'grazers');
    }
    paint();
  } });
  // The pills say it all; without a label beside them the three stay on one line.
  pick.node.style.gridTemplateColumns = '1fr';
  (pick.node.firstElementChild as HTMLElement).style.display = 'none';
  f.controls.append(dive.node, pick.node);

  // ---- Fingers: a pinch, or a tap that goes three times closer ----
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'zoom-in';
  const down = new Map<number, [number, number]>();
  let pinch: { apart: number; deep: number } | null = null;
  let from: [number, number] = [0, 0];
  const apart = () => { const [a, b] = [...down.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  let glide = 0;
  const glideTo = (to: number) => {
    const id = ++glide;
    const [a, t0] = [deep, performance.now()];
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const go = (now: number) => {
      if (id !== glide || ctx.closed.aborted) return;
      const k = calm ? 1 : Math.max(0, Math.min(1, (now - t0) / 650));
      dive.set(a + (to - a) * k * k * (3 - 2 * k));
      if (k < 1) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  };
  dive.input.addEventListener('pointerdown', () => { glide++; });
  art.node.addEventListener('pointerdown', (e) => {
    down.set(e.pointerId, [e.clientX, e.clientY]);
    from = [e.clientX, e.clientY];
    if (down.size === 2) { glide++; pinch = { apart: apart(), deep }; }
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!down.has(e.pointerId)) return;
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && down.size === 2) dive.set(Math.max(0, Math.min(1, pinch.deep + Math.log(apart() / pinch.apart) / DEEP)));
  });
  for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const) art.node.addEventListener(end, (e) => {
    const at = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (end === 'pointerup' && at && !pinch && Math.hypot(at[0] - from[0], at[1] - from[1]) < 8) glideTo(deep > 0.985 ? 0 : Math.min(1, deep + Math.log(4) / DEEP));
    if (!down.size) pinch = null;
  });
  art.svg.append(names);
  ctx.closed.addEventListener('abort', () => { clearTimeout(sharpen); shader?.close(); }, { once: true });
  write();
  return f.node;
});
