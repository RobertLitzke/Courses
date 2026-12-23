// Lesson D7, a defective update across a million devices, as a city of
// screens at night: each light is 100 devices. What the reader should work
// out: stages with a health check between them turn a disaster into a small
// one, but only when the first stage is large enough to show the defect.
// A marquee and a playground. Goal 'subtle': the first stage misses the
// defect and a later one catches it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { count } from 'sysdiagram/numbers';
import { fade, glow, mix } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { figure, frame, named, pick, player, slider } from './kit';
import { LIT, LOOK, TONE } from './look';
import { ALL_AT_ONCE_H, BAKE_H, DETECT, FLEET, pct, RAMP_H, rollout, STAGES, type Rollout } from './rollout';

const [W, H] = [400, 398];
const EACH = 100;
const LIGHTS = FLEET / EACH;
const HOURS = 36;
/** The city: 5 by 4 blocks of 25 by 20 screens, with streets between. */
const spot = (i: number): [number, number] => {
  const [col, row] = [i % 125, Math.floor(i / 125)];
  return [14 + col * 2.86 + Math.floor(col / 25) * 3.4, 63 + row * 2.42 + Math.floor(row / 20) * 3.4];
};
/** The order screens get the update in: each stage is a random sample of the city. */
const ORDER = (() => {
  const rng = makeRng(12);
  const a = Array.from({ length: LIGHTS }, (_, i) => i);
  for (let i = LIGHTS - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
})();

/** Devices updated at hour `h`, between the whole hours the rollout is worked out for. All at once, everyone has it inside 78 minutes. */
function updatedAt(r: Rollout, staged: boolean, h: number): number {
  if (!staged) return FLEET * Math.min(1, h / ALL_AT_ONCE_H);
  const i = Math.min(r.byHour.length - 1, Math.floor(h));
  const next = r.byHour[Math.min(r.byHour.length - 1, i + 1)];
  return r.byHour[i] + (next - r.byHour[i]) * (h - i);
}

// The record underneath, on a log scale: ten times more for every line.
const [CX, CW, CY, CH] = [44, 344, 306, 62];
const X = (h: number) => CX + (h / HOURS) * CW;
const Y = (n: number) => CY + CH - (Math.log10(Math.max(1, n)) / 6) * CH;

export const FIGS = {
  'rollout-stages': figure(['subtle'], (ctx, t) => {
    let staged = false;
    let defect = 0.2;
    let now = HOURS;
    let r = rollout(staged, defect, HOURS);

    const curve = (c: Ctx, of: (h: number) => number, to: number, color: string, wide: number, dash: number[] = []) => {
      c.strokeStyle = color; c.lineWidth = wide; c.setLineDash(dash); c.lineJoin = 'round';
      c.beginPath();
      for (let h = 0; h <= to + 1e-9; h += 0.1) { const y = Y(of(h)); if (h) c.lineTo(X(h), y); else c.moveTo(X(h), y); }
      c.stroke(); c.setLineDash([]);
    };
    const paint = (c: Ctx) => {
      art.still(c, 'ground', (k) => {
        const sky = k.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#111b33'); sky.addColorStop(0.7, LOOK.dusk[0]); sky.addColorStop(1, LOOK.dusk[1]);
        k.fillStyle = sky; k.fillRect(0, 0, W, H);
        glow(k, 200, 170, 230, '#5277ad', 0.24, 0.6);
        k.fillStyle = 'rgba(9, 14, 28, 0.6)';
        for (let b = 0; b < 20; b++) { const [x, y] = spot((b % 5) * 25 + Math.floor(b / 5) * 20 * 125); k.fillRect(x - 1.6, y - 1.5, 73.6, 50.2); }
        k.fillStyle = '#3c5079';
        for (let i = 0; i < LIGHTS; i++) { const [x, y] = spot(i); k.fillRect(x, y, 1.9, 1.55); }
        k.fillStyle = 'rgba(0, 0, 0, 0.2)'; k.fillRect(CX, CY, CW, CH);
        k.fillStyle = fade(TONE.cream, 0.16);
        for (const n of [1e2, 1e4, 1e6]) k.fillRect(CX, Y(n), CW, 0.8);
      });
      const lit = Math.round(updatedAt(r, staged, now) / EACH);
      const broken: [number, number][] = [];
      c.fillStyle = LIT.request;
      for (let i = 0; i < lit; i++) {
        const [x, y] = spot(ORDER[i]);
        // An even spread of the broken ones through the order, so their share is right in every stage.
        if (((i + 0.5) * 0.6180339887) % 1 < defect) broken.push([x, y]);
        else c.fillRect(x, y, 1.9, 1.55);
      }
      // A few broken screens must be findable: the fewer, the larger each is drawn.
      const k = broken.length > 1500 ? 0.35 : broken.length > 200 ? 0.5 : 1.1;
      if (k > 1) for (const [x, y] of broken) glow(c, x + 1, y + 0.8, 7, LIT.error, 0.5);
      c.fillStyle = mix(LIT.error, '#ffffff', 0.1);
      for (const [x, y] of broken) c.fillRect(x - k, y - k, 1.9 + 2 * k, 1.55 + 2 * k);

      const other = rollout(!staged, defect, HOURS);
      curve(c, (h) => updatedAt(other, !staged, h) * defect, HOURS, fade(LIT.error, 0.5), 1.3, [4, 4]);
      curve(c, (h) => updatedAt(r, staged, h), now, LIT.request, 1.8);
      curve(c, (h) => updatedAt(r, staged, h) * defect, now, LIT.error, 2.6);
      c.fillStyle = TONE.cream; c.fillRect(CX, CY + CH, CW, 1.3); c.fillRect(X(now) - 0.6, CY, 1.3, CH);
    };
    const art = stage(W, H, paint, 0.4);
    const f = frame({ drawing: art.node, lines: 3 });
    const g = svg('g');
    art.svg.append(g);

    const show = () => {
      const updated = updatedAt(r, staged, now);
      const broken = updated * defect;
      const { cream, pale } = LOOK;
      const halted = staged && Number.isFinite(r.haltedAt);
      const edge = 'rgba(14, 22, 40, 0.8)';
      const said: SVGElement[] = [
        cream(12, 34, count(Math.round(updated)), { as: 'figure', color: LIT.request }), pale(12, 51, 'devices updated', { color: TONE.cream }),
        cream(388, 34, count(Math.round(broken)), { as: 'figure', anchor: 'end', color: LIT.error }), pale(388, 51, `broken: ${pct(defect)} of those`, { anchor: 'end', color: TONE.cream }),
        pale(12, 284, 'One light is 100 devices.'),
        ...[1e2, 1e4, 1e6].map((n) => pale(CX - 5, Y(n) + 4, n === 1e6 ? '1M' : n === 1e4 ? '10k' : '100', { anchor: 'end' })),
        ...[0, 6, 12, 18, 24, 30, 36].map((h) => pale(X(h), CY + CH + 16, h ? `${h}` : '0 h', { anchor: h === 36 ? 'end' : 'middle' })),
      ];
      if (staged) {
        STAGES.forEach((s, i) => {
          const at = i * (RAMP_H + BAKE_H);
          if ((r.haltedStage >= 0 && i > r.haltedStage) || now < at) return;
          said.push(cream(X(at) + 3, CY - 5, `${Math.round(s * 100)}%`, { color: LIT.request }));
        });
      }
      if (halted && now >= r.haltedAt) {
        said.push(svg('path', { d: `M${X(r.haltedAt)},${CY - 14}V${CY + CH}`, stroke: LIT.busy, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }), cream(X(r.haltedAt) + 6, CY - 5, 'health gate stops it', { color: LIT.busy, edge }));
      }
      said.push(pale(388, 284, staged ? 'dashed: everyone at once' : 'dashed: in stages', { anchor: 'end', color: LIT.error }));
      redraw(g, ...said);
      const total = count(Math.round(r.broken));
      f.readout.textContent = !staged
        ? now < ALL_AT_ONCE_H ? 'The update is going out to every device at once.' : `${total} devices broken within ${Math.round(ALL_AT_ONCE_H * 60)} minutes, before anyone could have read a graph.`
        : halted && now >= r.haltedAt
          ? `Halted after the ${pct(STAGES[r.haltedStage])} stage, at hour ${r.haltedAt}: ${total} devices broken. The extra failures in that stage stood out from the everyday ones.`
          : !halted && now >= 3 * (RAMP_H + BAKE_H) + RAMP_H
            ? `No stage showed ${DETECT} extra failures before the next began, so the defect reached everyone: ${total} devices broken, more slowly.`
            : `Each stage goes out in an hour, then is watched for six. The gate stops the rollout once a stage shows ${DETECT} more failures than usual.`;
    };
    const update = () => { show(); art.paint(); };
    const change = () => {
      r = rollout(staged, defect, HOURS);
      if (staged && r.haltedStage >= 1) t.done();
      update();
    };
    const time = slider('Time', 0, HOURS, 0.05, now, (v) => `hour ${Math.round(v)}`, (v) => { now = v; update(); }, 'clock');
    const play = player(time, ctx, { seconds: 7 });
    const mode = named(pick(['Everyone at once', 'Stages behind a health gate'], 0, (i) => {
      staged = i === 1;
      change();
      if (!matchMedia?.('(prefers-reduced-motion: reduce)').matches) { play.pause(); time.set(0); play.play(); }
    }), 'Rollout:');
    const rate = slider('Devices the defect breaks', { min: 0.00001, max: 0.5, scale: 'log', value: defect, show: (v) => pct(v), onInput: (v) => { defect = v; change(); }, color: 'error' });
    f.controls.append(mode.node, rate.node, play.node, time.node);
    change();
    return f.node;
  }),
};
