// Lesson 5's showpiece: a river valley from the air, painted by its own river.
//
// What the reader should be able to work out: a river cannot keep the course it
// is given. Whatever line they draw, even a straight one, small bends grow into
// loops of about one spacing, the loops slide down the valley and are cut off,
// and the valley floor is nothing but the ground they leave behind. So the
// thing to handle is the river itself (drag a new course), the one button runs
// the centuries, and the second view colors the same ground by its age, as
// Harold Fisk did for the Mississippi in 1944.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { figure, frame, pills } from './kit';
import { INK, NIGHT } from './look';
import { ERA, oldValley, type Ground } from './meanders-valley-ground';
import { eraColor, eraOf, picture, plain, trail, type Picture } from './meanders-valley-paint';
import { course, H, measure, METERS, STEP, W, WIDTH, type Line } from './meanders-valley-river';

/** Years to a second of play, and how long the river runs before it rests. */
const PACE = 60;
const REST = 3000;
/** A drag shorter than this is a slip of the finger. */
const LEAST = 40;

export const valleyFigure = figure(['loops'], (ctx, t) => {
  let ground: Ground | null = null;
  /** The valley while its past is still being worked out. */
  let young: Ground | null = null;
  let art: Stage;
  let view: Picture | null | undefined;
  let map = 0;
  let wanted = 0;
  /** The year the reader last gave the river a course, and what kind; null while it still runs its own. */
  let given: { year: number; straight: boolean } | null = null;
  let lastCut = -1e9;
  let on = false;
  let stale = true;
  let stroke: [number, number][] | null = null;
  let strokes = 0;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  art = stage(W, H, (c) => {
    c.fillStyle = '#0d2f33';
    c.fillRect(0, 0, W, H);
    const land = ground ?? young;
    if (!land) return;
    const valley = (to: Ctx) => {
      if (view === undefined) view = picture();
      if (view) {
        if (stale) view.take(land, map > 0 || wanted > 0);
        stale = false;
        const k = Math.min(c.getTransform().a * 0.85, 1000 / W);
        to.imageSmoothingQuality = 'high';
        to.drawImage(view.draw(Math.round(W * k), Math.round(H * k), map), 0, 0, W, H);
      } else plain(to, land, map > 0.5);
    };
    // Under a stroke the valley stands still, so it is worked out once and only copied.
    if (stroke) art.still(c, 'valley', valley, { key: strokes });
    else valley(c);
    if (stroke && stroke.length > 1) {
      const l: Line = { x: stroke.map((p) => p[0]), y: stroke.map((p) => p[1]) };
      c.lineCap = c.lineJoin = 'round';
      for (const [color, width] of [['rgba(6, 28, 36, 0.55)', WIDTH + 5], [NIGHT.water, WIDTH], [INK.cream, 1.6]] as const) {
        trail(c, l);
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      }
    }
  }, 0.25);
  const f = frame({ drawing: art.node, lines: 4 });
  art.svg.setAttribute('aria-label', 'A river valley from the air, its floor marked all over by the old courses of the river that winds across it. Drag across it to draw the river a new course.');

  const since = () => (ground ? ground.year - (given?.year ?? 0) : 0);
  const say = (): string => {
    if (!ground) return 'The river is laying down its valley, 3,200 years of it. Sand and lakes lie where it has just been, and forest grows on whatever it leaves alone.';
    const { winding, spacing } = measure(ground.line);
    const [yrs, cuts] = [Math.round(since()), ground.cuts];
    const long = `${winding.toFixed(1)} times as long as the valley`;
    const years = yrs.toLocaleString('en-US');
    if (wanted && !on) return `The same ground, colored by when the river last ran there, ${ERA} years to a color. Nearly all of the valley floor is old channel, and newer loops have cut away parts of older ones.`;
    if (!given) return ground.year < 1
      ? 'This river has wound across its valley for thousands of years. Sand and pale willows lie where it ran lately, dark forest where it left long ago. Straighten it, or draw it a new course.'
      : `The loops slide downstream as they grow, and ${cuts ? `${cuts} ${cuts === 1 ? 'has' : 'have'} been cut off` : 'leave sand on their insides'}. Straighten the river, or draw it a new course, and see what it makes of it.`;
    const yours = given.straight ? 'straight course' : 'course you drew';
    if (yrs < STEP) return given.straight ? 'The river now runs straight, and its old bends are left as standing water. Run the years and see how long it stays this way.' : 'The river takes the course you drew, and its old bends are left as standing water. Run the years and see what it keeps of your line.';
    if (cuts < 3 && ground.year - lastCut < 50) return `A loop has closed on itself, and the river takes the short way. The old loop is an oxbow lake, which will fill with mud and plants over the next few hundred years.`;
    if (winding < 1.04) return `After ${years} years the river is still almost straight. Here and there the banks are a little uneven and turn the water to one side, and that is enough to start a bend.`;
    if (!cuts && winding < 1.9 && given.straight && spacing) return `After ${years} years the small bends have grown into loops, about ${Math.round(spacing)} channel widths from one to the next. All of them are sliding downstream.`;
    if (!cuts) return `After ${years} years the river is ${long}. Each loop wears away its outer bank, leaves sand on the inside, and slides downstream as it grows.`;
    return `After ${years} years ${cuts === 1 ? 'one loop has' : `${cuts} loops have`} been cut off, and the river is ${long}. Little is left of the ${yours}.`;
  };
  const write = () => {
    const parts: (SVGElement | null)[] = [];
    if (!ground && young && young.year < 0) parts.push(words(13, 33, `${(Math.round(-young.year / 100) * 100).toLocaleString('en-US')} years ago`, { as: 'figure' }));
    if (ground) {
      parts.push(
        words(13, 33, !given && !since() ? 'Today' : `${Math.round(since()).toLocaleString('en-US')} years`, { as: 'figure' }),
        !given && since() ? words(14, 50, 'from today', { as: 'note' }) : given ? words(14, 50, given.straight ? 'since it ran straight' : 'since you drew it', { as: 'note' }) : null,
        svg('path', { d: 'M328,20 h50 m-8,-5 l8,5 l-8,5', fill: 'none', stroke: 'rgba(8,24,30,.7)', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        svg('path', { d: 'M328,20 h50 m-8,-5 l8,5 l-8,5', fill: 'none', stroke: INK.cream, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        words(320, 24, 'downstream', { as: 'note', anchor: 'end' }),
      );
      const bar = 500 / METERS;
      parts.push(svg('path', { d: `M${W - 13 - bar},${H - 17} v5 h${bar} v-5`, fill: 'none', stroke: INK.cream, 'stroke-width': 1.6 }), words(W - 13 - bar / 2, H - 19, '500 m', { as: 'note', anchor: 'middle' }));
      if (!wanted && !given) parts.push(words(14, H - 13, 'drag across to draw a new course', { as: 'note' }));
      if (wanted) {
        const list = Array.from({ length: 13 }, (_, i) => eraOf(ground!.year) - 12 + i);
        const wide = 13;
        list.forEach((e, i) => parts.push(svg('rect', { x: 14 + i * wide, y: H - 22, width: wide, height: 10, fill: eraColor(e), stroke: '#0d2f33', 'stroke-width': 0.8 })));
        parts.push(words(14, H - 27, 'oldest', { as: 'note' }), words(14 + list.length * wide, H - 27, 'newest', { as: 'note', anchor: 'end' }));
      }
    }
    redraw(art.svg, ...parts);
    f.readout.textContent = say();
  };
  const paint = () => { art.paint(); write(); };
  const visible = () => { const b = art.node.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };

  // ---- Running ----
  const go = el('button.btn', { type: 'button', disabled: true }) as HTMLButtonElement;
  const level = el('button.btn.btn-ghost', { type: 'button', disabled: true }, 'Straighten it') as HTMLButtonElement;
  const show = () => { go.textContent = on ? 'Pause' : given && since() > 0 ? 'Go on' : 'Run the years'; };
  const age = (years: number) => {
    if (!ground) return;
    for (let y = 0; y < years; y += STEP) if (ground.step()) lastCut = ground.year;
    stale = true;
    if (t.goal === 'loops' && given && ground.cuts > 0) t.done();
  };
  const start = () => {
    if (on || !ground) return;
    on = true;
    show();
    const until = ground.year + REST;
    let last = performance.now();
    let owed = 0;
    let told = 0;
    const tick = (now: number) => {
      if (!on || ctx.closed.aborted || !ground) return;
      const dt = Math.max(0, Math.min(0.06, (now - last) / 1000));
      last = now;
      if (visible() && !stroke) {
        owed += dt * PACE;
        // With reduced motion the valley changes once a second, not in a glide.
        const whole = calm && owed < PACE ? 0 : Math.floor(owed / STEP) * STEP;
        if (whole) {
          owed -= whole;
          age(whole);
          art.paint();
          if (now - told > 180) { told = now; write(); }
        }
        if (ground.year >= until) { stop(); return; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const stop = () => { on = false; show(); write(); };
  go.addEventListener('click', () => (on ? stop() : start()));

  // ---- A new course ----
  const give = (line: Line, straight: boolean) => {
    if (!ground) return;
    ground.move(line);
    ground.cuts = 0;
    lastCut = -1e9;
    given = { year: ground.year, straight };
    stale = true;
    show();
    paint();
  };
  level.addEventListener('click', () => give(course([[0, H / 2 + 2], [W, H / 2 + 2]]), true));
  // A stroke across draws; up and down still scrolls the page.
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'crosshair';
  const at = (e: PointerEvent): [number, number] => {
    const b = art.node.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H];
  };
  art.node.addEventListener('pointerdown', (e) => {
    if (!ground) return;
    stroke = [at(e)];
    strokes++;
    art.node.setPointerCapture?.(e.pointerId);
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!stroke) return;
    const p = at(e);
    const q = stroke[stroke.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 3) return;
    stroke.push(p);
    art.paint();
  });
  art.node.addEventListener('pointerup', () => {
    const s = stroke;
    stroke = null;
    if (!s) return;
    const long = s.reduce((d, p, i) => (i ? d + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0);
    if (long < LEAST) { art.paint(); return; }
    give(course(joined(s)), false);
  });
  art.node.addEventListener('pointercancel', () => { stroke = null; art.paint(); });
  /** A stroke that starts or ends on the river joins it there; otherwise it runs on to the side of the picture. */
  const joined = (s: [number, number][]): [number, number][] => {
    const line = ground!.line;
    const path = s[0][0] <= s[s.length - 1][0] ? s : [...s].reverse();
    const close = (p: [number, number]) => {
      let [best, d] = [-1, 3 * WIDTH];
      line.x.forEach((x, i) => { const e = Math.hypot(x - p[0], line.y[i] - p[1]); if (e < d) [best, d] = [i, e]; });
      return best;
    };
    const [i, j] = [close(path[0]), close(path[path.length - 1])];
    const pts = line.x.map((x, k) => [x, line.y[k]] as [number, number]).map(([x, y], k) => [x, y, k] as const);
    const inside = pts.filter(([x]) => x > -30 && x < W + 30);
    const before = i >= 0 ? inside.filter(([, , k]) => k < i) : [];
    const after = j > i && j >= 0 ? inside.filter(([, , k]) => k > j) : [];
    return [...before.map(([x, y]) => [x, y] as [number, number]), ...path, ...after.map(([x, y]) => [x, y] as [number, number])];
  };

  const views = pills('Seen', { options: ['from the air', 'by age'], value: 0, color: 'water', onInput: (v: number) => {
    wanted = v;
    stale = true;
    write();
    if (calm || !visible()) { map = v; paint(); return; }
    let last = performance.now();
    const turn = (now: number) => {
      if (ctx.closed.aborted || wanted !== v) return;
      const step = Math.max(0, now - last) / 450;
      last = now;
      map = v ? Math.min(1, map + step) : Math.max(0, map - step);
      art.paint();
      if (map !== v) requestAnimationFrame(turn);
    };
    requestAnimationFrame(turn);
  } });
  f.controls.append(el('div.fig-row', {}, go, level), views.node);
  show();
  write();
  ctx.closed.addEventListener('abort', () => { on = false; view?.close(); }, { once: true });

  // The valley's own past is worked out a little at a time, so the page never
  // stalls, and shown as it is laid down.
  const making = oldValley();
  let shown = -1e9;
  const chunk = () => {
    if (ctx.closed.aborted) return;
    const from = performance.now();
    do {
      const r = making.next();
      if (r.done) {
        ground = r.value;
        stale = true;
        go.disabled = level.disabled = false;
        show();
        paint();
        return;
      }
      young = r.value;
    } while (performance.now() - from < 9);
    // With reduced motion the first picture stands until the last is ready.
    if (performance.now() - shown > 160 && (!calm || shown < 0) && visible()) {
      stale = true;
      paint();
      shown = performance.now();
    }
    setTimeout(chunk, 0);
  };
  setTimeout(chunk, 0);
  return f.node;
});
