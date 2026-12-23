// The board as a lesson figure, with the controls Rob picked (19 Dec 2026,
// "player and scrubber"): a Play button and a time scrubber marked with the
// play's moments, a half-speed switch, and pills above for the what-if. The
// text box says what is happening at each moment. When a play has a read,
// the first run stops there, locks the scrubber and asks for the call; the
// guess is marked, and the play runs on to show why.
//
// The course passes in its plays and colours: boardFigure({ plays, colors }).
// A lesson block names a play: { "type": "interactive_diagram", "id":
// "board", "goal": "read", "options": { "play": "packers-sweep" } }.

import { el } from 'didactics/dom';
import { choices, figure, frame, lock, lockIn, pills, player, slider, type FigureContext, type FigureFactory, type Options, type Slider } from 'didactics/figure';
import { clockWords, type BoardColors } from './draw';
import { playScene, type Scene } from './tilt';
import { firstMoment, readAnswer, readWhy, withVariant, type Play } from './play';

export interface BoardConfig {
  plays: Readonly<Record<string, Play>>;
  colors: BoardColors;
  /** Plays drawn their own way, by play id, with the one thing to watch written over the field. */
  scenes?: Readonly<Record<string, (play: Play, ctx: FigureContext) => Scene>>;
}

export interface BoardOptions extends Options {
  /** The play's id. */
  play: string;
  /** The what-if it starts on; default the first. */
  variant?: string;
  /** Leave out the read even when the play has one. */
  noRead?: boolean;
  /** The read has to be made under every what-if, not one of them, to finish. */
  everyRead?: boolean;
  /** Washes over open grass, in yards: [x, y, half width, half height]. */
  space?: [number, number, number, number][];
}

/** Goals: `watch` runs the play to the whistle; `read` makes the call; `compare` runs every what-if to the whistle. */
export const BOARD_GOALS = ['watch', 'read', 'compare'] as const;

/** How many seconds of screen time one second of the play takes, at full speed and at half. */
const SLOW = { full: 2.2, half: 4.4 };

let lists = 0;

export function boardFigure(config: BoardConfig): FigureFactory {
  const problems = (o: Options | undefined): string[] => {
    const id = o?.play;
    if (typeof id !== 'string') return ['names no play'];
    const play = config.plays[id];
    if (!play) return [`no play "${id}"`];
    const out: string[] = [];
    if (o?.variant !== undefined && !play.variants?.some((v) => v.id === o.variant)) out.push(`${id} has no variant "${String(o.variant)}"`);
    return out;
  };
  return figure<BoardOptions>(BOARD_GOALS, (ctx, t, options) => {
    const base = config.plays[options?.play ?? ''];
    if (!base) return el('p.fig-readout', {}, `No play "${String(options?.play)}".`);
    const variants = base.variants ?? [];
    let vi = Math.max(0, variants.findIndex((v) => v.id === options?.variant));
    let play = withVariant(base, variants[vi]?.id);
    const every = variants.length > 1 ? variants.map((v) => withVariant(base, v.id)) : undefined;
    const read = options?.noRead ? undefined : base.read;
    const scene = config.scenes?.[base.id]?.(base, ctx) ?? playScene(base, config.colors, { space: options?.space });
    const f = frame({ drawing: scene.node, lines: 4 });

    const kept = (t.kept ?? {}) as { reads?: Record<string, number> };
    const reads: Record<string, number> = { ...(kept.reads ?? {}) };
    const ran = new Set<string>();
    const variantId = () => variants[vi]?.id ?? '';
    let asking = false;

    const say = (time: number) => {
      if (asking) return;
      if (time >= play.duration - 0.01 && play.result) {
        f.readout.textContent = play.result;
        return;
      }
      let text = play.beats[0]?.text ?? '';
      for (const b of play.beats) if (time >= b.t - 1e-6) text = b.text;
      f.readout.textContent = text;
    };
    const beatAt = (time: number) => {
      let label = play.beats[0]?.label ?? '';
      for (const b of play.beats) if (time >= b.t - 1e-6) label = b.label;
      return label;
    };
    const render = (time: number) => {
      // Until the call is made, the paths show every way the play can go.
      scene.draw(play, time, read && reads[variantId()] === undefined ? every : undefined);
      say(time);
    };

    const goalMet = () => {
      if (t.goal === 'watch' && ran.size) t.done();
      if (t.goal === 'compare' && ran.size >= Math.max(1, variants.length)) t.done();
      if (t.goal === 'read' && (!read || Object.keys(reads).length >= (options?.everyRead ? variants.length : 1))) {
        if (!read && ran.size) t.done();
        else if (read) t.done();
      }
    };

    // The read: stop at its moment the first time each what-if gets there.
    let pickRow: HTMLElement | null = null;
    const ask = () => {
      if (!read || asking) return;
      asking = true;
      run.pause();
      time.set(read.t);
      lock(sliders, true);
      speed.disabled = true;
      f.readout.textContent = read.ask;
      pickRow?.remove();
      const pick = choices(read.options, () => (go.disabled = false));
      const go = lockIn('Lock it in', () => {
        const g = pick.picked();
        if (g < 0) return;
        const id = variantId();
        reads[id] = g;
        t.keep({ reads });
        pick.mark(readAnswer(read, id), readWhy(read, id));
        go.remove();
        asking = false;
        lock(sliders, false);
        speed.disabled = false;
        goalMet();
        run.play();
      });
      go.disabled = true;
      pickRow = el('div.pb-read', {}, pick.node, go);
      f.controls.prepend(pickRow);
    };

    const t0 = firstMoment(base);
    const time = slider('Time', {
      min: t0,
      max: base.duration,
      step: 0.02,
      value: t0,
      show: (s) => (s <= t0 ? `Before the ${base.start ?? 'snap'}` : `${beatAt(s)} · ${s < 0 ? clockWords(base, s) : `${s.toFixed(1)} s`}`),
      onInput: (s) => {
        if (read && !asking && reads[variantId()] === undefined && s > read.t) {
          ask();
          return;
        }
        render(s);
        if (s >= base.duration - 0.01) {
          ran.add(variantId());
          goalMet();
        }
      },
    });
    // The play's moments as ticks on the scrubber.
    const listId = `pb-beats-${++lists}`;
    time.input.setAttribute('list', listId);
    time.node.append(el('datalist', { id: listId }, play.beats.map((b) => el('option', { value: String(b.t), label: b.label }))));

    const span = base.duration - t0;
    const timing = { seconds: span * SLOW.full };
    const run = player(time, ctx, timing);
    const speed = el('button.btn.btn-ghost.btn-small.pb-speed', { type: 'button', 'aria-pressed': 'false' }, 'Half speed') as HTMLButtonElement;
    speed.addEventListener('click', () => {
      const half = speed.getAttribute('aria-pressed') !== 'true';
      speed.setAttribute('aria-pressed', String(half));
      speed.classList.toggle('on', half);
      timing.seconds = span * (half ? SLOW.half : SLOW.full);
      if (run.playing()) {
        run.pause();
        run.play();
      }
    });

    const sliders: Slider[] = [time];
    f.controls.append(...(scene.controls ?? []));
    if (variants.length > 1) {
      const which = pills(base.variantLabel ?? 'What if', {
        options: variants.map((x) => x.label),
        value: vi,
        onInput: (i) => {
          vi = i;
          play = withVariant(base, variants[vi].id);
          pickRow?.remove();
          pickRow = null;
          run.pause();
          time.set(t0);
        },
      });
      sliders.push(which);
      f.controls.append(which.node);
    }
    f.controls.append(time.node, el('div.fig-row.pb-buttons', {}, run.node, speed));
    render(t0);
    return f.node;
  }, { options: problems });
}
