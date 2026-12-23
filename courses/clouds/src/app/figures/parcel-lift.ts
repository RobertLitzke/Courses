// A parcel lifted to its cloud base. What the reader should work out is that
// two temperatures fall as the air rises, one faster than the other, and the
// air turns to cloud where they meet. Guess the height first.

import { cloudBase, parcelAt } from '../../core/air';
import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { between } from 'didactics/rng';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { COL, figure, height, lock, lockIn, placeable, showVerdict, slider, startRng, temp } from './kit';
import { INK, LOOK, bands, blend, heap, type Pt } from './look';
import { earth } from './storm-art';

/** How far off a guess at a height may be and still count as right, in meters. */
const NEAR_M = 150;

export const parcelFigure = figure(['base'], (ctx, t) => {
  const [W, H, top, BX] = [400, 292, 3000, 96];
  const f = LOOK.frame(W, H, 4);
  const units = ctx.save.units;
  const ups = units === 'metric' ? [0, 500, 1000, 1500, 2000, 2500, 3000] : [0, 609.6, 1219.2, 1828.8, 2438.4];
  const chart = axes(LOOK, { x: 236, y: 28, w: 146, h: 222, across: { from: -10, to: 30, marks: [[-10, '−10°'], [0, '0°'], [10, '10°'], [20, '20°'], [30, '30°']] }, up: { from: 0, to: top, marks: ups.map((m) => [m, m ? height(m, units) : 'ground'] as const) } });
  const ground = chart.Y(0);
  const yOf = chart.Y;
  const mOf = (y: number) => Math.round(Math.min(top, Math.max(0, ((ground - y) / (ground - yOf(top))) * top)) / 50) * 50;
  const [orange, teal, violet] = [LOOK.deep(COL.parcel), LOOK.deep(COL.dew), LOOK.deep(COL.env)];
  // A morning's readings: 14 to 30 °C, with a gap to the dew point of 3 to
  // 20 °C and the dew point inside its slider's 4 to 22 °C. A flash card
  // starts on a morning of its own.
  const morning = (rnd: () => number) => {
    const at = between(rnd, 14, 30, 1);
    const least = Math.max(3, at - 22);
    return { tempC: at, dewC: at - between(rnd, least, Math.min(20, at - 4), 1) };
  };
  let { tempC, dewC } = t.card ? morning(startRng(t)) : { tempC: 24, dewC: 12 };
  // The guess has been judged this morning.
  let judged = false;
  let lift = 0;
  // First the reader marks where they expect the cloud base; only then does
  // the air lift. `guessM` is null once they are just playing with the dew point.
  let guessM: number | null = 500;
  let marked = false;

  const warm = blend([0, 0, 0, 1], [[0, '#ffe9dd'], [1, '#ffb893']]);
  const [live, mark] = [svg('g'), svg('g')];
  f.svg.append(bands(W, ground), warm.node, earth(W, ground, H, 0), svg('ellipse', { cx: BX, cy: ground + 3, rx: 46, ry: 4, fill: '#ffb27c' }),
    svg('rect', { x: 180, y: ground, width: W - 180, height: H - ground, fill: '#f3dcd6' }), ...chart.ground, LOOK.soft(388, ground + 34, 'temperature, °C', { anchor: 'end' }), live, mark);

  const paint = () => {
    const p = parcelAt(lift, tempC, dewC);
    const base = cloudBase(tempC, dewC);
    const steps = [...Array.from({ length: Math.ceil(lift / 50) }, (_, i) => i * 50), lift];
    const by = yOf(lift);
    // It swells as it rises into thinner air.
    const r = 15 * (1 + lift / 9000);
    const named = lift > 350 && !p.cloud;
    const dash = { 'stroke-dasharray': '6 5' };
    redraw(live,
      line(BX, ground, BX, by, COL.parcel, 5, { opacity: 0.35, 'stroke-linecap': 'round' }),
      ...(p.cloud ? [line(8, yOf(base), 388, yOf(base), INK.ink, 1.4, dash), LOOK.ink(12, yOf(base) + 16, `cloud base, ${height(base, units)}`)] : []),
      chart.curve(steps.map((m): Pt => [parcelAt(m, tempC, dewC).dewC, m]), COL.dew, 3), chart.curve(steps.map((m): Pt => [parcelAt(m, tempC, dewC).tempC, m]), COL.parcel, 3),
      ...(named ? [LOOK.ink(chart.X(p.tempC) + 8, by + 4, 'air', { color: orange }), LOOK.ink(chart.X(p.dewC) - 8, by + 4, 'dew point', { anchor: 'end', color: teal })] : []),
      chart.dot(p.tempC, lift, COL.parcel, 5), chart.dot(p.dewC, lift, COL.dew, 5),
      p.cloud ? heap(BX, Math.min(by + 8, yOf(base)), 22 + (yOf(base) - by) * 0.55, 24 + (yOf(base) - by) * 0.2, 6)
        : svg('circle', { cx: BX, cy: by - r, r, fill: warm.fill, stroke: COL.parcel, 'stroke-width': 2.4 }),
    );
    // The guess: a violet line across the drawing with a grip at its left end.
    if (guessM == null) redraw(mark);
    else {
      const y = yOf(guessM);
      redraw(mark,
        line(8, y, 388, y, violet, 2.4, marked ? { 'stroke-dasharray': '3 4' } : {}),
        svg('circle', { cx: 16, cy: y, r: marked ? 4.5 : 8, fill: violet, stroke: '#ffffff', 'stroke-width': 1.6 }),
        LOOK.ink(28, y - 7, marked ? 'your guess' : `your guess: ${height(guessM, units)}`, { color: violet }),
        ...(marked ? [] : [svg('rect', { x: 0, y: y - 18, width: 388, height: 36, fill: 'transparent' })]),
      );
    }
    const at = [
      `At ${height(lift, units)} the air is `,
      el('b', { style: { color: COL.parcel } }, temp(p.tempC)),
      ' and its dew point is ',
      el('b', { style: { color: COL.dew } }, temp(p.dewC)),
    ];
    if (guessM != null && !marked) {
      f.readout.replaceChildren(
        'At the ground the air is ', el('b', { style: { color: COL.parcel } }, `${tempC} °C`),
        ' and its dew point ', el('b', { style: { color: COL.dew } }, `${dewC} °C`),
        '. Drag the violet line to where you think it turns to cloud, then mark it.',
      );
    } else if (guessM != null && p.cloud) {
      const off = guessM - base;
      if (!judged) {
        judged = true;
        showVerdict(t, guessBox, Math.abs(off) <= NEAR_M, Math.abs(off) <= NEAR_M ? `Your guess was right: within ${height(NEAR_M, units)}.` : `Your guess was wrong: ${height(Math.abs(off), units)} too ${off > 0 ? 'high' : 'low'}.`);
      }
      f.readout.replaceChildren(...at, '. The air is cloud. ',
        el('b', {}, Math.abs(off) <= NEAR_M ? 'Your guess was right.' : `Your guess was ${height(Math.abs(off), units)} too ${off > 0 ? 'high' : 'low'}.`),
        Math.abs(off) <= NEAR_M ? '' : ` The gap was ${tempC - dewC} °C, and it closes by about 8 °C a kilometer.`,
      );
    } else {
      f.readout.replaceChildren(...at, p.cloud ? '. They have met: the air is cloud.' : `. ${(p.tempC - p.dewC).toFixed(1)}° to go.`);
    }
    if (p.cloud && marked && t.goal === 'base') t.done();
  };
  const place = placeable(f.svg, mark, (_x, y) => { guessM = mOf(y); paint(); }, (step) => { guessM = Math.min(top, Math.max(0, (guessM ?? 0) + step * 50)); paint(); });
  const lifter = slider('Lift the air', 0, top, 25, 0, (v) => height(v, units), (v) => { lift = v; paint(); }, 'parcel');
  const dew = slider('Dew point at the ground', 4, 22, 1, dewC, (v) => `${v} °C`, (v) => { dewC = v; guessM = null; paint(); }, 'dew');
  const setDew = (v: number) => {
    dew.input.value = String(v);
    dewC = v;
    dew.node.querySelector('output')!.textContent = `${dewC} °C`;
  };
  const markIt = lockIn('Mark the cloud base', () => {
    marked = true;
    t.keep({ tempC, dewC, guessM, marked });
    markIt.hidden = true;
    place.enable(false);
    lock([lifter, dew], false);
    paint();
  });
  // Another morning: new readings, and a new guess to make.
  const another = lockIn('Another morning', () => {
    const next = morning(Math.random);
    tempC = next.tempC;
    lifter.set(0);
    setDew(next.dewC);
    judged = false;
    guessBox.querySelector('.fig-verdict')?.remove();
    // Tell the lesson the sliders moved, so a reader coming back gets this morning.
    dew.input.dispatchEvent(new Event('input', { bubbles: true }));
    guessM = 500;
    marked = false;
    t.keep({ tempC, dewC, marked });
    markIt.hidden = false;
    lock([lifter, dew], true);
    place.enable(true);
    paint();
  });
  another.classList.add('btn-ghost');
  const guessBox = el('div.fig-guess', {}, markIt);
  f.controls.append(guessBox, lifter.node);
  lock([lifter, dew], true);
  place.enable(true);
  // A flash card is one morning: the next asking brings another.
  const free = () => f.controls.append(dew.node, ...(t.card ? [] : [el('div.fig-guess', {}, another)]));
  // Coming back to it: the morning it was on, and the guess if it was marked.
  const kept = t.kept as { tempC?: unknown; dewC?: unknown; guessM?: unknown; marked?: unknown } | undefined;
  if (typeof kept?.tempC === 'number' && typeof kept.dewC === 'number') {
    tempC = kept.tempC;
    setDew(kept.dewC);
    if (kept.marked === true && typeof kept.guessM === 'number') {
      guessM = kept.guessM;
      markIt.click();
    }
  }
  if (t.goal !== 'base' || t.restored) free();
  else void t.promise.then(free);
  paint();
  return f.node;
}, {
  card: {
    front: 'A morning’s temperature and dew point are given. Mark where lifted air will turn to cloud, then lift it to check.',
    back: 'The gap between temperature and dew point closes by about 8 °C a kilometer of lift, so the cloud base is about 125 m up for each degree of gap.',
  },
});
