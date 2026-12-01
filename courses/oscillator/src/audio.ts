// The speaker: one sound at a time on the page. A figure hands it a buffer of
// samples (the circuit simulated, circuit.ts) and gets a Listen button that
// says whether it is playing; starting another figure's sound stops this one.

import { el } from 'didactics/dom';

/** The sample rate the circuits are rendered at. */
export const RATE = 44100;

let ac: AudioContext | undefined;
let playing: { src: AudioBufferSourceNode; gain: GainNode; owner: Speaker } | undefined;

/** Whether this browser can play sound at all (tests and old browsers cannot). */
export const canPlay = () => typeof AudioContext !== 'undefined';

/**
 * How loud everything plays: each sound is scaled to the same loudness (RMS),
 * as if the amplifier's volume were turned to match, so a change of timbre is
 * not heard as a change of volume. Well below clipping, and gentle on ears.
 */
const LEVEL = 0.08;

function context(): AudioContext {
  ac ??= new AudioContext();
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

function fadeOut(p: NonNullable<typeof playing>): void {
  const t = p.gain.context.currentTime;
  p.gain.gain.setTargetAtTime(0, t, 0.015);
  p.src.stop(t + 0.1);
}

export interface Speaker {
  /** The Listen / Stop button. */
  node: HTMLButtonElement;
  /** Whether it is the one playing now. */
  on: () => boolean;
  /** Play new samples if it is playing (call on every change); the button starts it. */
  update: () => void;
  stop: () => void;
}

/**
 * A Listen button for a figure. `render` makes the samples (volts, steady part
 * removed) at RATE; it is called when the button is pressed and on each
 * `update` while playing, at most once a frame. The sound stops when the
 * lesson closes.
 */
export function speaker(render: () => Float32Array, closed: AbortSignal, label = 'Listen'): Speaker {
  const node = el('button.btn.btn-small.listen', { type: 'button', 'aria-pressed': 'false' }, `▶ ${label}`) as HTMLButtonElement;
  if (!canPlay()) node.disabled = true;
  const show = () => {
    const on = playing?.owner === me;
    node.textContent = on ? '■ Stop' : `▶ ${label}`;
    node.setAttribute('aria-pressed', String(on));
  };
  let queued = false;
  const start = () => {
    const a = context();
    const v = render();
    const buf = a.createBuffer(1, v.length, RATE);
    const d = buf.getChannelData(0);
    let ss = 0;
    for (let i = 0; i < v.length; i++) ss += v[i] * v[i];
    const k = LEVEL / Math.max(1e-6, Math.sqrt(ss / v.length));
    for (let i = 0; i < v.length; i++) d[i] = Math.max(-1, Math.min(1, v[i] * k));
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = a.createGain();
    gain.gain.setValueAtTime(0, a.currentTime);
    gain.gain.setTargetAtTime(1, a.currentTime, 0.015);
    src.connect(gain).connect(a.destination);
    const was = playing;
    playing = { src, gain, owner: me };
    if (was) {
      fadeOut(was);
      if (was.owner !== me) was.owner.update();
    }
    src.start();
    show();
  };
  const me: Speaker = {
    node,
    on: () => playing?.owner === me,
    update: () => {
      show();
      if (!me.on() || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (me.on()) start();
      });
    },
    stop: () => {
      if (playing?.owner !== me) return;
      fadeOut(playing);
      playing = undefined;
      show();
    },
  };
  node.addEventListener('click', () => (me.on() ? me.stop() : start()));
  closed.addEventListener('abort', () => me.stop());
  return me;
}
