# specimens

A digital specimen tray for identification practice: a set of minerals,
rocks, gems and look-alikes, each with the results of the home tests a reader
can do with a kitchen kit, a procedural drawing of each stone, and a lesson
figure in which the reader runs tests, watches the possibilities narrow and
names the stone. Used by Rocks & Minerals (the tray block in most lessons).

- `species.ts`: about 105 species (`Species`): hardness, specific gravity,
  streak, how it breaks, magnetism, fizz in vinegar, light through a thin
  edge, texture, and a short note. No DOM.
- `specimens.ts`: one fresh specimen of each species plus odd ones
  (weathered, wet, tumbled, misleading colours) with per-specimen overrides
  of a result (`Specimen`, `resultFor`).
- `tests.ts`: the tests (`TESTS`), the answer a species gives to each
  (`expected`) and whether an observed answer fits a species (`compatible`).
- `look.ts`: draws a stone or crystal in SVG from a `Look` (`drawStone`),
  seeded so a specimen always looks the same; weathered crust, wet look,
  hand-lens view, tilted flash.
- `progress.ts`: the per-specimen record kept in a course's save
  (`TrayRecord`, `cleanTray`) and the choice of what to show next
  (`pickSpecimens`, missed earlier specimens first).
- `tray.ts`: the lesson figure (`trayFigure`). The course passes its colours
  and its save; a lesson's block names the species in play and the tests the
  reader has learned so far.

## What it models

Each test gives a banded answer as a reader with a steel nail, a glass
bottle, a streak plate, a magnet and a cup of vinegar would see it: scratch
bands (nail, steel, glass), heft bands from specific gravity, streak colour,
cleavage flash or shell fracture, strong, weak or no magnetism, fizz,
powder fizz or none. A specimen can override any result, and a weathered
stone hides its lens and flash results until it is wetted or broken.

## What it leaves out

Optical tests beyond the edge-light and double-image tests, chemistry beyond
vinegar, X-ray or thin-section work, and any notion of where a stone came
from. Hardness and specific gravity are single typical values, not ranges.
The drawings are schematic: they show grain size, colour, banding and
foliation, and are not a substitute for photographs.
