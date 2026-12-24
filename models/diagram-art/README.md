# diagram-art

The common diagram library: what every course's figures are drawn with. It
names no course. A course adds its **look** (two grounds, inks, a material)
in its own `figures/look.ts`, and a figure draws with that.

All looks on one page: [docs/diagram-styles.md](../../docs/diagram-styles.md)
(`npm run styles`).

## Rules for the whole app

These hold in every course. A course's look adds to them and never overrides one.

- **Purpose first.** A figure is for something the reader should work out. The question, the controls, what is shown and what the readout says are backed out of that, and the look comes last.
- **Intuition before arithmetic.** (Rob, 24 Dec 2026.) A figure builds a feeling for how something behaves; it is not a sum with a picture. Ask what a reader can judge by looking, comparing or trying: which one, which way, where, a little or a lot, what is still unexplained. Never ask for a number they would have to be told or work out. When a question cannot be reasoned from what is on the screen and just above it, change the question; do not add the missing quantities so that the sum becomes possible. Best is often no guess: the reader moves the thing itself until it matches the evidence, and the figure does the sum. Give a size first as a comparison (12 times all the world's rivers), then the number.
- **Two kinds.** A marquee is a painted scene that opens a concept: one every 3 to 5 lessons, a playground with no guess. Every other figure is everyday: light, quick to load, a chart or simple drawing with hints of the same style.
- **Information first.** Nothing useful goes to make room for looks. Charts the reader reasons with stay charts, scales stay true, and a drawing not to scale says so.
- **Quiet, pale grounds.** Two to a course, one light and one dark, two-tone with a film of grain. The light one is pale enough that it is never taken for something drawn: not sand in Geology, not water in Rivers.
- **Things that move are big enough to follow.** At least 12 units across, each direction in its own lane, and pointed the way they go. What piles up can be counted.
- **Motion is quick and smooth.** About 280 units a second in a drawing 400 wide, one speed on every road, so a crossing takes half a second to a second (Rob: slow marks do not convey motion). Each mark keeps its element from frame to frame and only its place changes, to a hundredth of a unit; it trails a wedge behind it, turns through a corner, and slides to its place in a line. Marks made again each frame, places rounded to whole units, and scenery redrawn each frame all show as jitter. `traffic` does this.
- **Four voices.** Words are figure, title, name or note, never under 11 px on a phone, and never over a busy patch without an edge or a plate behind them.
- **A color means one thing** all through a course. On a drawing use its `deep` or `lit` shade for words and thin lines. Red and green never carry a meaning alone.
- **Line weights**: 2.4 for the thing measured, 1.3 for outlines and leaders, 0.8 for grids. Dashed is a comparison: before, expected, or a limit.
- **At most three controls**, each visibly changing something the question turns on over its whole range. Before a guess is locked in, nothing gives the answer away.
- **One phone screen** (390 by 844) holds the drawing and its controls together.
- **One readout** of fixed height says what just happened, in the question's words, with units.
- **Still when nobody is touching it.** Motion runs while the reader plays and then rests; reduced motion is respected.
- No AI pictures, no scenery behind a chart, no decoration that could be read as data.

## What is in it

- `look.ts`: `look({ paper, dusk, ink, … })` gives a course its `frame` and `still` on either ground, words in its inks (`ink`, `soft` on light, `cream`, `pale` on dark), `tag` (a name with its leader), `color` (the inks as colors), and `deep(hex)` and `lit(hex)`: a palette color moved just far enough to be read on the light or the dark ground.
- `axes.ts`: the ground of a chart the reader reasons with, even or log, on either ground, with `X`, `Y`, `curve`, `between` and `dot` for the data.
- `lines.ts`: `pathOf` (straight), `smooth` (through every point; not for measured data), `glowLine` and `glowStroke` (light on a dark ground), `courier` (a mark of something on its way, for a still).
- `traffic.ts`: `traffic()`, a layer of marks that move: pass it every mark each frame with a `key`, and it moves each one's own element. `PACE` is the speed, `TRAIL` the longest trail.
- `tone.ts`: `contrast`, `readable`, `blend` (a mix that is still #rrggbb).
- `stage.ts`: `stage(w, h, draw, film?)` is the canvas of a marquee with a sheet of words over it, sized to the column. `still` keeps a part of the scene that does not change and copies it in, `paint` repaints, and `stir` gives motion that runs while the reader drags or plays and then rests.
- `gl.ts`: `shade(body)`, a fragment shader over a whole canvas, for a showpiece whose picture is worked out for every pixel (bent light, focus, clouds). Null without WebGL 2.
- `land.ts`: a block of real land (a Didactics relief) in perspective with a low sun, its sides cut to show the beds, and water a model moves over it. WebGL 2 with no library; `land()` gives null where there is none, and the figure falls back to a flat map. Geology's `bretz-flood.ts` is the example.
- `sheet.ts`: the grained ground of an everyday SVG figure, and `glide` for a change that eases in.
- `paint.ts`: for a canvas: colors mixed from a palette (`mix`, `fade`), gradients (`ramp`), soft light (`glow`), shapes (`shape`, `sweep` for smooth lines), uneven ground (`wander`, `land`), stars, and the film of grain.
- `type.ts`: `words` in the four voices, `leader`, `span` for a measure.

A helper that makes one course's material (a dry brush, engraving, yarn) stays
in that course's `look.ts`. When a second course wants it, it moves here.

```ts
export const LOOK = look({ paper: ['#faf4e8', '#f1e7d5'], dusk: ['#232a45', '#74392e'] });

const f = LOOK.frame(400, 262);
const a = axes(LOOK, { x: 52, y: 40, w: 330, h: 170,
  across: { from: 0, to: 24, marks: [0, 6, 12, 18, 24], name: 'hours' },
  up: { from: 0, to: 40, marks: [0, 20, 40], name: 'rain, mm' } });
f.svg.append(...a.ground, a.curve(points, LOOK.deep(COL.water)));

const art: Stage = stage(400, 330, (c) => paintScene(c, art, { depth }));
const water = stir(art.node, ctx, (dt) => { run += dt * 80; art.flow(); });
```

Draw 400 units wide. Words are 12.5 units on a phone (11.5 px) and shrink
against the drawing as the column widens, so lay them out at 390 px first.
Without a canvas (tests), the scene is left out and the words still draw.
