# diagram-art

What the painted lesson figures share. A figure paints its scene on a canvas
and puts its words over it in SVG; this package holds the parts that more than
one of them needs and names no course. Each figure's own drawing stays in its
course, in `src/figures/<figure>-art.ts`, and passes in its course's colors.

- `stage.ts`: `stage(w, h, draw, film?)` is the canvas with a sheet of words
  over it, sized to the column. `still` keeps a part of the scene that does
  not change and copies it in, `paint` repaints, and `stir` gives motion that
  runs while the reader drags or plays and then rests.
- `paint.ts`: colors mixed from a palette (`mix`, `fade`), gradients (`ramp`),
  soft light (`glow`), shapes (`shape`, `sweep` for smooth lines), uneven
  ground (`wander`, `land`), stars, and the film of grain.
- `type.ts`: `words` in four voices (figure, title, name, note), `leader` for
  a line from a name to its thing, `span` for a measure.

```ts
const art: Stage = stage(400, 330, (c) => paintScene(c, art, { depth }));
const f = frame({ drawing: art.node, lines: 3 });
art.svg.append(words(14, 34, '6.4 km', { as: 'figure' }));
const water = stir(art.node, ctx, (dt) => { run += dt * 80; art.flow(); });
```

Draw 400 units wide. Words are 12.5 units on a phone (11.5 px) and shrink
against the drawing as the column widens, so lay them out at 390 px first.
Without a canvas (tests), the scene is left out and the words still draw.
