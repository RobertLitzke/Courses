# Diagram styles

Made by `npm run styles`; edit the files it names, not this page.

## The whole app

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

## Astronomy

The course's look: an engraved star atlas, printed by day and lit at night.

- PAPER, a pale blue chart sheet, is for charts, geometry and anything seen from outside. NIGHT, a deep blue, is for the sky and for bodies in space. A window of sky on a paper sheet is a `plate`.
- The material is the burin: round things are shaded by fine curved lines on the side away from the light (`orb`), never by a heavy outline.
- What is measured sits against a graduated edge, dark and light by turns, like the border of a chart (`edge`). Use one edge to a figure.
- Lines: graticule 0.6 and faint, orbits 1, sight lines and paths 1.8. Only the thing the reader moves is thicker. Dashes mean "would have been" or the second of two moments.
- Light is a glow on NIGHT and a pale halo on PAPER (`starMark`).
- Gold (`light`) is light, and the path or measure to watch. Blue is the Earth, amber the Sun, brick a planet, rose a model's prediction.
- A marquee is one body, large, with a thin lit rim, on an almost empty sky.
- Avoid nebulae, star fields that compete with the marks, more than about 40 background stars, constellation figures and gold on every line.

Grounds: light #ebf1f7 to #d2deeb, dark #0a1030 to #1b2b5b. Kept in [courses/astronomy/src/figures/look.ts](../courses/astronomy/src/figures/look.ts).

## Bats

The Bats course's look: night, with sound drawn as light.

- Dark ground (`dusk`, violet night): scenes where a bat is flying. Things are dim until a sound reaches them.
- Light ground (`paper`, a pale moonlit lilac): sonograms, charts, maps, timelines, anything read by its numbers.
- The material is the wavefront: a bright fine edge with two or three fainter lines trailing it, never a solid cone. On the light ground the same sound is a stroke of ink with a soft halo of itself (`chirp`).
- An echo lights the thing it comes from (`lit`). What no echo has reached stays a dim outline.
- Lines: 2.6 to 4 for a sound on a chart, 1.2 for a wavefront, 0.8 for grid and scale. No black outlines on shapes.
- Violet is the bat's own call, teal the echo coming back, amber the moth, coral a miss or a touch, always with a mark as well as the color. On the dark ground use NIGHT, on the light ground COL, and DEEP for colored words.
- A marquee is one dark place seen plainly, with one or two bats as its only bright shapes and its record underneath.
- Avoid: moons, stars or trees behind a chart, glow on anything that is not sound, and more than one call in the air where one would explain it.

Grounds: light #efebf5 to #d9d1e6, dark #1a1136 to #3b2658. Kept in [courses/bats/src/figures/look.ts](../courses/bats/src/figures/look.ts).

## Botany

Botany's look: a hand-colored botanical plate.

- The light ground is a herbarium sheet with a green cast: charts, keys, whole plants, anything flat.
- The dark ground is the shade under trees: cut tissue, night, and anything with light coming through it.
- The material is a pen line and a wash. `pen` swells in the middle of a stroke and thins at its ends; `wash` is see-through color laid a little off its line, so tissues that overlap make a deeper green.
- Line weights: 1.2 for cells and small parts, 2 for a plant's outline, 3 for a curve on a chart. Axes are thin and even.
- Colors are COL's: green for tissue, blue for water, gray for carbon dioxide, amber for sugar, yellow for light, rose for hormones.
- A yellow, or any pale line on the sheet, gets a thin ink edge (`curve` does it).
- A marquee is one piece of plant cut open and lit from behind, pale lines on dark, with room round it for its words.
- On a chart the plant stands beside its numbers, drawn small, and washes fill only what they measure.
- Avoid: scenery, gradients on everyday drawings, brown paper, black outlines, leaves used as decoration.

Grounds: light #f1f4e3 to #dfe8d0, dark #1d3d2d to #10261d. Kept in [courses/botany/src/figures/look.ts](../courses/botany/src/figures/look.ts).

## Building an oscillator

A bridge has no look of its own. A figure about the circuit takes Circuitry's (drafting vellum, a line that carries a voltage drawn as a ribbon); a figure about the sound takes Synthesizers' (a dark screen, waves as beams of light). The values are copied from those two courses' look.ts. Colors keep this course's meanings in both (kit.ts): amber the capacitor, cyan pin 3, green the filter, violet a control voltage.


Grounds: light #eef4e4 to #d6e3cf, dark #100f1a to #241d3d. Kept in [courses/oscillator/src/figures/look.ts](../courses/oscillator/src/figures/look.ts).

## Circuitry

The Circuitry course's look: a circuit board come alive, and the drafting sheet it was drawn on.

- DARK is solder-mask green. Boards, real parts and every marquee stand on it.
- LIGHT is drafting vellum with a green cast. Schematics, scope traces, graphs and anything read for a number.
- Material: the trace. A line that carries something is a ribbon of color between two darker edges (`trace` in SVG, `copper` on a canvas), and the point being measured is a ringed solder pad (`pad`).
- Voltage is the ribbon's color, ground blue through plum to orange (`volt`); on the dark ground a higher voltage also glows more. Current is yellow marks moving along it (circuit/current.ts), twice as fast for twice as much. Never swap the two.
- Lines: 3 for a wire or a curve, 2 for a symbol's own ink, 1.4 for axes, 0.7 for the grid. Dashes are a guess or a reading.
- Schematics keep standard symbols, square corners and level wires. Round pads at wires only where three meet. On a board, traces turn at 45 degrees.
- Resistance is violet, power and heat red, as in COL. Words in a color use `deep(key)` on the light ground.
- A marquee: the board seen from above and in front, one or two real parts standing on it, their own light the only light, volts and amps printed beside the trace they belong to.
- Avoid circuit-board wallpaper, neon, chrome, glow on the light ground, and traces that go nowhere near the subject.

Grounds: light #eef4e4 to #d6e3cf, dark #124b38 to #0a2c22. Kept in [courses/electronics/src/app/figures/look.ts](../courses/electronics/src/app/figures/look.ts).

## Clocks in living things

The look of this bridge's figures. A bridge has none of its own: a figure about wood and what a tree records takes Botany's (its herbarium sheet, `pen` and `wash`), and one about the ice and the ground takes Geology's (its dusk, `dryBrush`). The values are copied from those two courses' look.ts, so a change there is made here too.


Grounds: light #f1f4e3 to #dfe8d0, dark #232a45 to #74392e. Kept in [courses/clocks/src/figures/look.ts](../courses/clocks/src/figures/look.ts).

## Clouds

The look of the Clouds course: gouache skies.

- DAY, the light ground (pale high-altitude blue down to peach), is for charts, maps, instruments and cross-sections with a scale on them.
- DUSK, the dark one (indigo down to plum), is for whole skies and for anything where light or glow is the point: storms, haloes, ice, night.
- Material: opaque paint in broad soft bands. A cloud is three tones, cream where the light falls, rose between, violet in the shade, its base cut flat. The light comes from the upper right in every figure.
- Moving air is one brush stroke that swells toward its head (`wind`). Measured curves are plain even lines, 2.5 wide. Guides are 1 wide, dashed.
- Colors mean what COL says: orange the rising air, violet the air around it, teal the dew point, blue ice and rain, gold the Sun. On DUSK use their lighter twins in NIGHT, over a thin dark edge.
- A marquee is one tall sky, true to its height scale, with the chart painted in the same air, so a level on the chart is a level in the sky.
- Avoid outlines round clouds, more than one cloud shape doing the talking, scenery above the horizon line, and words on a cloud's lit side.

Grounds: light #d6e3f8 to #fee3d8, dark #2c2458 to #87527e. Kept in [courses/clouds/src/app/figures/look.ts](../courses/clouds/src/app/figures/look.ts).

## Dirt

Dirt's look: a cut face of garden soil, seen close.

- Light ground (paper): the pale green of a seed packet. Charts, bars, anything compared.
- Dark ground (dusk): deep humus brown. Soil in section, roots, water moving.
- Material: torn layers. A body of soil is a torn-edged shape (`torn`) with a darker one under it and grains pressed into its face (`grit`). Straight axes and ticks stay straight; only soil, compost and water have torn edges.
- Lines: soil has no outline, its shadow does the work. Rules 1, data 2.5, roots 1 to 4.
- Water is blue, lies in films along the edges of grains and shines where it is loose. Air is the pale light in the gaps. Sand gold, silt olive, clay terracotta, organic matter near black, growing things green, roots cream. Those are COL's meanings: never use one of these colors as decoration.
- A marquee: the face fills the picture, light comes in from above, and the reader treats the soil and watches rain and roots answer. Three numbers at most, below it.
- Avoid: cream pages, black outlines, speckle behind words, and brown words on brown. Grit goes in soil only, never on the ground of a chart.

Grounds: light #eff2dc to #dae2ba, dark #40301f to #1e150d. Kept in [courses/soil/src/app/figures/look.ts](../courses/soil/src/app/figures/look.ts).

## Ecology

The look of Ecology: a field naturalist's landscape. Its style rules:

- Light ground: a pale lichen gray-green page, for charts and flat drawings. Dark ground: spruce and peat, for nights, water, soil and what lies under.
- Material: land in layers with air between. A hill is darkest along its crest and thins into mist toward its foot. In a chart the same thing is a `ridge`: a population over time is a filled hill under a firm 2.4 line.
- Animals and plants are small plain silhouettes (silhouettes.ts), shown in numbers, and the drawing says how many each one stands for.
- Lines: 2.4 for a population, 1.2 for an axis, 1 dashed for a moment or an earlier run. Real counts are dots in ink, never joined up.
- Colors are COL's: amber eats plants, plum eats animals, green grows, ink is measured, violet is a model that is no one species. On the dark ground use LIT, the same hues raised until they read. Shape or a name goes with every color.
- A marquee is one place seen from a hill, low light, five ridges at most, with its count over time drawn on the dark ground at the viewer's feet.
- Avoid outlines round shapes, cartoon faces, scenery that means nothing, and more than one kind of silhouette in a crowd that is to be counted.

Grounds: light #f0f3e6 to #dce3cd, dark #2b3a33 to #1a2420. Kept in [courses/ecology/src/figures/look.ts](../courses/ecology/src/figures/look.ts).

## Fabric & Form

The look of Fabric & Form. Lines are yarn and fills are cloth.

- Light ground: undyed linen, a cool gray-white with a faint weave in it. For charts, maps and flat drawings.
- Dark ground: cloth out of a deep indigo vat. For yarn, looms and anything lit, and for every marquee.
- Material: yarn. A line that stands for thread is round, lit from the upper left and carries the slant of its twist (`yarn` on a canvas, `strand` in SVG). A bar or area is yarn laid side by side, or a plain weave (`threads`, `woven`).
- Line weights: yarn 5 to 9 units, chart rules 1, leaders 1.3. No outlines round shapes: a darker edge of the same dye instead.
- Measures and "how it was before" are tailor's marks: a running stitch (`stitch`), cream on indigo, ink on linen.
- Colors keep their meanings in kit.ts: warp indigo, weft pale, one followed yarn rose (`yarn`), cloth blue, the reader's hand weld orange (`you`).
- A marquee is one piece of cloth or one machine, close enough to see the threads, on plain indigo with one soft light.
- Avoid: texture on anything smaller than about 10 units, texture behind words, scenery, fringes and frills as ornament.

Grounds: light #eff1ec to #dce1dc, dark #141a44 to #28356f. Kept in [courses/textiles/src/figures/look.ts](../courses/textiles/src/figures/look.ts).

## From rock to soil

The look of this bridge's figures. A bridge has none of its own: a figure about rock and what wind and ice did with it takes Geology's (its limestone ground, `bed`), and one about the soil itself takes Dirt's (its humus ground, `torn`, `grit`). The values are copied from those two courses' look.ts, so a change there is made here too.


Grounds: light #faf4e8 to #f1e7d5, dark #40301f to #1e150d. Kept in [courses/rock-soil/src/figures/look.ts](../courses/rock-soil/src/figures/look.ts).

## Fungi

The look of Fungi: a spore print and the threads that made it.

- Light ground (paper): a mushroom's gills, buff leaning pink. Charts, keys, cut-open drawings.
- Dark ground (dusk): plum-brown soil. Anything alive below ground, and anything that glows.
- Material, shade: tone is laid as spores, fine dots thicker where it is darker (`stipple`), over flat color. Never dots under words, and never dots alone to tell two things apart.
- Material, line: the fungus is thread (`thread`): 0.7 to 1 wide while it searches, 2.5 to 5 with a pale core once it carries food. Chart lines are 2.5, plain and round-ended; axes and rules 1; limits dashed.
- Colors keep COL's meanings: hypha buff for the fungus, cap brown for mushrooms, spore violet for spores, gold for food and sugar on the move, blue for water. Weather that is neither (warmth, frost) is ink.
- Light comes only from feeding: gold where food is taken in, and foxfire green in the glow lesson.
- A marquee is one patch of the dark, seen close, with something alive in it that the reader feeds, tilts or waters.
- Avoid: toadstool red with white spots, fairy-tale scenery, outlines round everything, threads as wallpaper.

Grounds: light #f7e9df to #ecd6cc, dark #2c1922 to #452b36. Kept in [courses/fungi/src/figures/look.ts](../courses/fungi/src/figures/look.ts).

## Geology

The Geology course's look: the land with its front cut away.

- LIGHT is pale limestone, only just warm (Rob: a deeper buff reads as sand). Sections, maps, charts and anything read for a number stand on it.
- DARK is dusk above and heat below. Molten rock, the deep Earth and every marquee stand on it.
- Material: rock is laid on in washes, bed over bed. Each bed is one flat color with a dry brush dragged along its upper edge (`bed` in SVG, `dryBrush` on a canvas). Nothing else gets the brush.
- Lines: 1.6 for the surface or contact a figure turns on, 1.2 for axes, 0.8 and pale inside a bed. A dashed line is something that is no longer there, or a level such as the sea.
- Colors mean what they mean in COL (kit.ts). Words in a color use `deep(key)`, dark enough for the light ground.
- Up and down are always an arrow and a number too, never green and red alone.
- A marquee: a low evening sky, the cut face in the lower two thirds, one warm light where the action is, one big number at the top left. Its beds move when the reader does something.
- Avoid any ground strong enough to pass for a bed of rock, violet dusk (Rocks has it), outlines round beds, rock symbols as wallpaper, and scenery in an everyday figure.

Grounds: light #faf4e8 to #f1e7d5, dark #232a45 to #74392e. Kept in [courses/geology/src/figures/look.ts](../courses/geology/src/figures/look.ts).

## Kitchen Theory

The look of Kitchen Theory: a printed cookbook illustration.

- The light ground is enamel white with an olive cast, for charts and things on a board. The dark ground is the course's deep olive, a kitchen wall in shadow, for anything on the stove or in the oven.
- Material: gouache. A thing is one rich flat color, one darker shape on its lower right, one pale stroke on its upper left (`gouache` on canvas, `dab` in SVG). No outlines, no gradients on food.
- Pots, ovens and food are cut open. The cut edge is a flat face with a pale line, and the science is inside.
- Heat has one ramp (`heat`): blue for cold, pale straw, amber, then red. A chart line of temperature is colored by the same ramp as the thing it measures. Around a flame there is a warm glow and nowhere else.
- Lines: data 2.6, axes 1.2, dashed thresholds 1.2, leaders 1.3. Round ends.
- Blue is water, straw yellow is oil, brown is browning and savoriness; the rest as COL in kit.ts.
- A marquee is one pan or pot, large and cut open, with its chart printed on the front of the stove below it.
- Avoid: utensils and scenery that do no work, steam over words, food shaded like a photograph, and meat.

Grounds: light #f6f6ea to #e3e6d0, dark #2b3118 to #444c27. Kept in [courses/cooking/src/figures/look.ts](../courses/cooking/src/figures/look.ts).

## Light in the sky

How the bridge's figures look. A bridge has no look of its own: charts and daytime skies are Clouds' gouache, and the night, space and light in the dark are Astronomy's star atlas. The values are copied from those two courses' figures/look.ts; keep them in step.

- Light ground: Clouds' high-altitude blue down to peach, with its inks.
- Dark ground: Astronomy's deep blue night, with its cream and pale.
- A sky seen as a sky is painted in soft bands (`sky`), light at the horizon.

Grounds: light #d6e3f8 to #fee3d8, dark #0a1030 to #1b2b5b. Kept in [courses/sky-light/src/figures/look.ts](../courses/sky-light/src/figures/look.ts).

## Money That Lasts

Money That Lasts: the course's look, banknote and ledger engraving.

- Light ground (LOOK.paper), pale ledger green: tax bands, balances, charts. Most figures.
- Dark ground (LOOK.dusk), the cover's claret: marquees, where many futures are seen at once.
- The material is the engraved line: fine parallel lines whose closeness is the tone, never a flat tint. The tone always measures something. In a tax figure ink goes by the rate, so bare paper is untaxed and 24 percent is twice as dark as 12.
- Weights: engraved lines 0.6 to 0.9, axes and rules 1, the line being read 2.4.
- Money itself (a balance, an income) is solid color; what is done to it (tax, a rate) is engraved.
- Colors are COL's. On claret, gold (GOLD) is the reader's own money and nothing else, a plan that ran out is coral (SPENT) and also stops at a dot, all other lines are pale green (NOTE).
- A marquee is a set of real results laid out as an engraved landscape, every line a data series drawn to one scale, with a ruler. A guilloche (rosette) may stand faintly in the sky.
- Avoid: coins, bills, dollar signs as decoration, guilloche behind a chart, gold on the light ground, hatching under small words without a paper edge.

Grounds: light #e9f0e0 to #d3e0ca, dark #240a16 to #5b2439. Kept in [courses/finance/src/figures/look.ts](../courses/finance/src/figures/look.ts).

## Old weather in the rocks

The look of this bridge's figures. A bridge has none of its own: a figure about rock, sand, silt or mud takes Geology's (its limestone ground, `bed`), and one about the air takes Clouds' (its dusk, `wind`). The values are copied from those two courses' look.ts, so a change there is made here too.


Grounds: light #faf4e8 to #f1e7d5, dark #2c2458 to #87527e. Kept in [courses/old-weather/src/figures/look.ts](../courses/old-weather/src/figures/look.ts).

## Philosophy

How Philosophy's figures look: Greek vase painting, kept plain.

- Light ground: pale fired clay. For arguments, charts and anything read closely.
- Dark ground: the black glaze of a red-figure pot. For scenes and thought experiments.
- Material: flat silhouettes with a few fine lines scratched into them. On clay the figures are glaze black; on glaze they are clay red. No shading, no outlines.
- What is given is written dark on clay. What follows from it, a conclusion or a result, is reversed: clay on a black slab.
- Lines: 1.6 for what the reader follows, 0.8 for scratched detail, dashed for a path not yet taken or a line of sight. Square corners, no drop shadows.
- Colors are COL's and keep their meanings: claim blue, objection rose, the reader orange, light yellow. `onClay` deepens one for words and thin lines on clay, `onGlaze` lightens one for the dark ground.
- A marquee is one scene in section, a few figures, one source of light.
- One thin border at most (meander), and never beside data.
- Later thinkers get the same drawing: people of any century are silhouettes in their own dress. Avoid temples, columns and laurels as decoration.

Kept in [courses/philosophy/src/figures/look.ts](../courses/philosophy/src/figures/look.ts).

## Photography: Out of Auto

The photography course's look: light through glass, on neutral grounds.

- Both grounds are plain neutral grays, because the subject is tone and color: nothing round a picture may tint it.
- Dark (the darkroom, `dusk`) is for light on its way: cones, lenses, shutters.
- Light (the gray card, `paper`) is for charts, dials and flat drawings.
- The material is light. On the dark ground it is a soft amber beam that adds up where it overlaps (`beam`), and glass has depth (`element`). On the card it is the step wedge: tones and amounts go in cells of one stop each.
- Lines: rays 1.2, marks 1.5, scales 1. No black outlines round shapes.
- Colors keep COL's meanings: aperture teal, time rose, sensor violet, focus and sharpness green, light amber, blur gray-blue. Words take the darker CARD tint on the card and the paler GLOW tint in the dark.
- A marquee shows the cause above and the picture it makes below, as a print.
- Avoid tinted grounds, colored gradients, and glow on anything but light.

Grounds: light #e6e7e8 to #d2d4d6, dark #3b3c3f to #242528. Kept in [courses/photography/src/app/figures/look.ts](../courses/photography/src/app/figures/look.ts).

## Plants into cloth

A bridge has no look of its own. A figure about the plant takes Botany's (a pressed sheet, a pen line and a wash of color); a figure about the fiber or the dye takes Fabric & Form's (cloth out of a deep indigo vat, lines that are thread, measures in running stitch). The values and the small tools are copied from those two courses' look.ts.


Grounds: light #f1f4e3 to #dfe8d0, dark #141a44 to #28356f. Kept in [courses/plants-cloth/src/figures/look.ts](../courses/plants-cloth/src/figures/look.ts).

## Rivers and the Salish Sea

The look of Rivers and the Salish Sea: a hydrographic chart, tinted by hand.

- Light ground, a chart sheet with only a breath of tide green (Rob: any deeper reads as water): charts, maps, plans, hillsides. Dark ground, winter Sound teal: anything seen from the side, under water.
- The material is the chart's depth tints. Water is laid in flat steps of wash, each darker than the one above it, and each step ends on a true value (so many meters, so much flow). The wash dries darker along its own edge.
- Land is plain and quiet: a firm shoreline, and short hachures hanging from it.
- Moving water is fine lines with a darker head. Their number or length is the amount.
- Lines: 2.4 for the thing measured, 1.2 for shores and axes, 0.8 for grid and hachures. Dashed means a comparison: how it was, or what it is measured against.
- Colors as in COL. Fresh water is the lighter, bluer wash and salt the darker. Orange is a current, violet the moon and its tide. On the dark ground use NIGHT's lighter versions of the same hues.
- A marquee here is a slice through real water at its true depths, with one small chart lying in the seabed under it, sharing its colors. The sky says when, and nothing more.
- Avoid: glossy waves, foam and spray, bubbles, brown land, more than three tints a panel that carry no value, and any wash over a line the reader has to read.

Grounds: light #f6faf5 to #e8f1ec, dark #0f4657 to #072632. Kept in [courses/rivers/src/figures/look.ts](../courses/rivers/src/figures/look.ts).

## Rocks & Minerals

The look of Rocks & Minerals: a stone in the hand, and the ground cut open.

- Light ground (PAPER), cream: trays, charts and flat drawings. Dark ground (DUSK), violet: sections through the ground, crystals, and stones with light in them.
- The material is the stone itself as a collector sees it: grain, facets, banding, a wet edge.
- Lines: 1.3 for leaders, 2 to 3 for the thing measured. Dashed orange is a plane where something splits.
- Each mineral keeps one color through the course (COL). Purple is always the reader's own guess.
- A result shows in three places at once: on the button, on the chart as a lit band, and in the names it rules out.
- A marquee is a real place or object with one light in it (a beach at sunset, a cut stone).
- Avoid shine on a stone that has none, scenery behind a tray, and dark words on a dark bed without a patch.
- The calls are Didactics' `frame`, `still` and `label` on a grained ground, so a drawing only says which ground it stands on.

Kept in [courses/rocks/src/figures/art.ts](../courses/rocks/src/figures/art.ts).

## Shores that move

The look of this bridge's figures. A bridge has none of its own: a figure about what lives on the shore takes Ecology's (its lichen-gray page, filled hills under a firm line), and one about the coast lifting takes Geology's (its dusk, `dryBrush`). The values are copied from those two courses' look.ts, so a change there is made here too.


Grounds: light #f0f3e6 to #dce3cd, dark #232a45 to #74392e. Kept in [courses/shores/src/figures/look.ts](../courses/shores/src/figures/look.ts).

## Synthesizers

The look of Synthesizers: phosphor and front panel.

- Dark ground (dusk): an instrument's screen in a dim room, near black going violet. For anything seen as light: waves, spectra, sound on the move.
- Light ground (paper): a cool gray faceplate. For charts, block diagrams and stills. Parts are grouped by printed brackets (`group`), and a wave on it runs in its own small dark `scope`, so waves are always light on dark.
- The material is the beam: a thin pale core in a soft halo of its color. It belongs to signals only; axes, frames and leaders stay thin and flat.
- Lines: beams 2 to 2.5, printed ink 1.4, grid 0.7. Bars are flat with square feet.
- Colors mean what COL says, and LIT is the same meaning as it glows on the dark: teal the wave as heard, orange harmonics, violet the filter, red clipping, pink a second tone, green time. Something taken away is the same color, faint.
- A marquee: one signal followed through one scene, the cause painted above and its spectrum below on the same dark ground, moving only while played.
- Avoid: neon on everything, fake screws and knobs that do not turn, glow behind words, a red against a green, scopes with nothing to read in them.

Grounds: light #e8eaed to #d4d8de, dark #100f1a to #241d3d. Kept in [courses/synthesizers/src/figures/look.ts](../courses/synthesizers/src/figures/look.ts).

## Systems at Scale

The look of Systems at Scale: a city's machinery at night, and the engineer's drawing of it by day.

- Dark ground (dusk): slate blue. For systems that are running, with requests moving through them.
- Light ground (paper): pale blueprint blue-gray. For charts, architecture drawings and timelines.
- The material is the block: a machine is a small solid with a roof and a side, and it has one window for each request it can work on at once. A window is lit while it works, so how busy a machine is can be seen.
- A request is a light: blue going out, green coming back answered, red with a cross turned away. Waiting, it is amber and stands in a marked place outside the machine, so a queue is a crowd that can be counted. On paper a moving request is a `packet`: 17 wide, pointed the way it goes, one lane out and one back, moved by `traffic` at about 280 units a second with a trail behind it (Rob: small fast dots are not legible, and slow jittery ones do not convey motion).
- Lines: 1.3 for outlines, 2.6 for a curve the reader follows, 1 and faint for grid lines. Solid for a real link or curve, dashed for a level to compare with. Corners are square, and streets and wires run straight.
- Colors are COL's. LIT has the same colors, lighter, for the dark ground. Amber is only ever load and waiting.
- A marquee is the town seen from above at night, readers at the top and data nearest. Nothing glows but work and requests.
- Avoid: scenery, lit windows that mean nothing, words inside a machine, lines crossing at a slant, more than one glow a machine.

Grounds: light #e9f0f5 to #d7e2eb, dark #1b2942 to #2a3b57. Kept in [courses/systems/src/figures/look.ts](../courses/systems/src/figures/look.ts).

## Testing a theory

How the bridge's figures look. A bridge has no look of its own: arguments and charts sit on Philosophy's fired clay, and the sky is Astronomy's star atlas. The values and the clay panel are copied from those two courses' figures/look.ts; keep them in step.

- Light ground: Philosophy's clay. What is given is dark on clay; what follows from it is reversed, clay on a black slab. Square corners.
- Dark ground: Astronomy's deep blue night, with its cream and pale.

Grounds: light #f2dac9 to #e8c5ae, dark #0a1030 to #1b2b5b. Kept in [courses/testing/src/figures/look.ts](../courses/testing/src/figures/look.ts).

## The rot under the forest

A bridge has no look of its own. A figure about the soil or a store of carbon takes Dirt's (the pale green of a seed packet, torn soil with grains pressed into it); a figure about the rot and its fungi takes Fungi's (plum-brown dark, the fungus as thread with a pale core). The values and the small tools are copied from those two courses' look.ts.


Grounds: light #eff2dc to #dae2ba, dark #2c1922 to #452b36. Kept in [courses/forest-floor/src/figures/look.ts](../courses/forest-floor/src/figures/look.ts).

## The sky at 2000 mm

How the bridge's figures look. A bridge has no look of its own: the sky and bodies in space are Astronomy's star atlas, and charts and the camera's own numbers sit on Photography's gray card. The values and the engraved orb are copied from those two courses' figures/look.ts; keep them in step.

- Light ground: Photography's neutral gray card, with its inks.
- Dark ground: Astronomy's deep blue night, with its cream and pale.
- What the camera takes in has an amber edge, as in both courses.

Grounds: light #e6e7e8 to #d2d4d6, dark #0a1030 to #1b2b5b. Kept in [courses/big-zoom/src/figures/look.ts](../courses/big-zoom/src/figures/look.ts).

## Xs and Os

The look of Xs and Os: a grass field at the end of the day, seen from nearly overhead.

- Dark ground (TURF, in models/playboard): every play. Light ground (PAPER): timelines, bars, the route tree.
- The material is chalk on grass: a run ends in an arrow, a block in a T-bar. Players are thick discs with letters.
- Every man's assignment is drawn before the snap: 1.9 wide, 2.8 for the ones that matter most, fading as the play runs.
- Look down steeply. A low camera hides the shape of the play.
- Blue offense, red defense, gold for whoever has the ball, a white ring on the man to watch.
- Before a read is answered, every way the play can go is drawn alike: no path, width or color gives it away.
- A marquee is one moment of one real game, slow enough to follow.
- Avoid crowds, stadium scenery behind the players, and words over a path.

Kept in [courses/football/src/figures/kit.ts](../courses/football/src/figures/kit.ts).
