# Course status

Made by `npm run status` on 2026-12-21. Don't edit this file: change the lessons, the review queues or `tools/lesson-status.json` and run it again. How to keep it current: [CLAUDE.md](../CLAUDE.md#keeping-the-status-table-current).

A lesson's status is the first step it still waits for, in the order: student read-through, Gemini copy edit, fact check, photos. "Also waiting on" lists the later ones.

| Course | Version | Written | Planned | Need read-through | Awaiting Gemini | Awaiting fact check | Awaiting photos | Done |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Clouds](#clouds) | 0.2 beta | 16 | 0 | 0 | 16 | 16 | 0 | 0 |
| [Dirt](#soil) | 0.2 beta | 11 | 0 | 0 | 11 | 11 | 0 | 0 |
| [Geology](#geology) | 1.2 released | 47 | 0 | 0 | 47 | 0 | 1 | 0 |
| [Circuitry](#electronics) | 0.2 beta | 14 | 0 | 0 | 14 | 14 | 0 | 0 |
| [Photography: Out of Auto](#photography) | 0.2 beta | 12 | 0 | 0 | 12 | 12 | 4 | 0 |
| [Astronomy](#astronomy) | 0.3 beta | 25 | 43 | 0 | 25 | 25 | 15 | 0 |
| [Ecology](#ecology) | 0.3 beta | 37 | 0 | 0 | 37 | 37 | 15 | 0 |
| [Botany](#botany) | 0.3 beta | 33 | 0 | 0 | 33 | 33 | 33 | 0 |
| [Synthesizers](#synthesizers) | 0.4 beta | 30 | 0 | 0 | 30 | 30 | 0 | 0 |
| [Money That Lasts](#finance) | 0.4 beta | 32 | 0 | 0 | 32 | 32 | 0 | 0 |
| [Fungi](#fungi) | 0.4 beta | 25 | 0 | 0 | 25 | 25 | 24 | 0 |
| [Rivers and the Salish Sea](#rivers) | 0.3 beta | 22 | 0 | 0 | 22 | 22 | 8 | 0 |
| [Bats](#bats) | 0.3 beta | 15 | 0 | 0 | 15 | 15 | 4 | 0 |
| [Systems at Scale](#systems) | 0.3 beta | 41 | 0 | 10 | 41 | 0 | 0 | 0 |
| [Philosophy](#philosophy) | 0.4 beta | 42 | 0 | 0 | 0 | 0 | 6 | 36 |
| [Fabric & Form](#textiles) | 0.3 beta | 50 | 0 | 0 | 35 | 0 | 7 | 13 |
| [Light in the sky](#sky-light) | 0.1 beta | 5 | 0 | 0 | 5 | 0 | 2 | 0 |
| [Plants into cloth](#plants-cloth) | 0.1 beta | 4 | 0 | 0 | 1 | 0 | 0 | 3 |
| [Kitchen Theory](#cooking) | 0.4 beta | 47 | 0 | 0 | 0 | 0 | 0 | 47 |
| [Rocks & Minerals](#rocks) | 0.4 beta | 54 | 0 | 0 | 42 | 0 | 0 | 12 |
| [Xs and Os](#football) | 0.6 beta | 52 | 0 | 0 | 52 | 47 | 0 | 0 |
| [Clocks in living things](#clocks) | 0.1 beta | 4 | 0 | 0 | 4 | 0 | 2 | 0 |
| [Shores that move](#shores) | 0.1 beta | 4 | 0 | 0 | 4 | 0 | 0 | 0 |
| [The sky at 2000 mm](#big-zoom) | 0.1 beta | 4 | 0 | 0 | 1 | 0 | 1 | 2 |
| [From rock to soil](#rock-soil) | 0.1 beta | 4 | 0 | 0 | 1 | 0 | 1 | 2 |
| [Old weather in the rocks](#old-weather) | 0.1 beta | 4 | 0 | 0 | 1 | 0 | 1 | 2 |
| [Building an oscillator](#oscillator) | 0.1 beta | 4 | 0 | 0 | 1 | 0 | 0 | 3 |
| [The rot under the forest](#forest-floor) | 0.1 beta | 4 | 0 | 0 | 1 | 0 | 2 | 1 |
| [Testing a theory](#testing) | 0.1 beta | 4 | 0 | 0 | 4 | 0 | 0 | 0 |

A course is in beta (version 0.x) until Rob releases it (1.0). The bar for asking him: every planned lesson written, and every lesson through the read-through, the Gemini copy edit, the fact check and its photos. Versions go up only when someone runs `npm run release` (tools/release.mjs), not with every change.

| Course | Version | Since | Ready to release? |
| --- | --- | --- | --- |
| Clouds | 0.2 beta | 2026-11-28 | no: 16 to copy-edit, 16 to fact-check |
| Dirt | 0.2 beta | 2026-11-28 | no: 11 to copy-edit, 11 to fact-check |
| Geology | 1.2 released | 2026-11-28 | released; still to do: 47 to copy-edit, 1 awaiting photos |
| Circuitry | 0.2 beta | 2026-11-28 | no: 14 to copy-edit, 14 to fact-check |
| Photography: Out of Auto | 0.2 beta | 2026-11-28 | no: 12 to copy-edit, 12 to fact-check, 4 awaiting photos |
| Astronomy | 0.3 beta | 2026-11-28 | no: 43 lessons to write, 25 to copy-edit, 25 to fact-check, 15 awaiting photos |
| Ecology | 0.3 beta | 2026-11-28 | no: 37 to copy-edit, 37 to fact-check, 15 awaiting photos |
| Botany | 0.3 beta | 2026-11-28 | no: 33 to copy-edit, 33 to fact-check, 33 awaiting photos |
| Synthesizers | 0.4 beta | 2026-11-28 | no: 30 to copy-edit, 30 to fact-check |
| Money That Lasts | 0.4 beta | 2026-11-28 | no: 32 to copy-edit, 32 to fact-check |
| Fungi | 0.4 beta | 2026-11-28 | no: 25 to copy-edit, 25 to fact-check, 24 awaiting photos |
| Rivers and the Salish Sea | 0.3 beta | 2026-11-28 | no: 22 to copy-edit, 22 to fact-check, 8 awaiting photos |
| Bats | 0.3 beta | 2026-11-28 | no: 15 to copy-edit, 15 to fact-check, 4 awaiting photos |
| Systems at Scale | 0.3 beta | 2026-11-28 | no: 10 to read through, 41 to copy-edit |
| Philosophy | 0.4 beta | 2026-12-20 | no: 6 awaiting photos |
| Fabric & Form | 0.3 beta | 2026-11-28 | no: 35 to copy-edit, 7 awaiting photos |
| Light in the sky | 0.1 beta | 2026-12-01 | no: 5 to copy-edit, 2 awaiting photos |
| Plants into cloth | 0.1 beta | 2026-12-01 | no: 1 to copy-edit |
| Kitchen Theory | 0.4 beta | 2026-12-13 | yes, for Rob to release |
| Rocks & Minerals | 0.4 beta | 2026-12-07 | no: 42 to copy-edit |
| Xs and Os | 0.6 beta | 2026-12-20 | no: 52 to copy-edit, 47 to fact-check |
| Clocks in living things | 0.1 beta | 2026-12-01 | no: 4 to copy-edit, 2 awaiting photos |
| Shores that move | 0.1 beta | 2026-12-01 | no: 4 to copy-edit |
| The sky at 2000 mm | 0.1 beta | 2026-12-01 | no: 1 to copy-edit, 1 awaiting photos |
| From rock to soil | 0.1 beta | 2026-12-01 | no: 1 to copy-edit, 1 awaiting photos |
| Old weather in the rocks | 0.1 beta | 2026-12-01 | no: 1 to copy-edit, 1 awaiting photos |
| Building an oscillator | 0.1 beta | 2026-12-01 | no: 1 to copy-edit |
| The rot under the forest | 0.1 beta | 2026-12-01 | no: 1 to copy-edit, 2 awaiting photos |
| Testing a theory | 0.1 beta | 2026-12-01 | no: 4 to copy-edit |

## Clouds <a id="clouds"></a>

`courses/clouds`, version 0.2 (beta, 2026-11-28). The oldest course. Its prose went through several student read-throughs (Oct 2026) and a physics review of the sky lab (3 Nov), but never a Gemini copy edit or a full fact check.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Morning fog and afternoon puffs (`fog`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | What a cloud is made of, how a calm clear night makes fog and stratus, and how rising air builds fair-weather cumulus. |
| 2 | Will this grey sky actually rain? (`low-sky`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Stable and unstable air, the lid that flattens heaps into stratocumulus, and why a deep cloud rains when a dark thin one doesn't; nimbostratus. |
| 3 | Sorting the sky in 30 seconds (`middle-sky`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The three height floors, how the Latin names fit together, and three field checks for a cloud's height; altocumulus, cirrocumulus and cirrus. |
| 4 | Tomorrow’s weather written high up (`ice-realm`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Mares' tails, contrails, the 22° halo and altostratus's frosted sun, read as a warm front's countdown 12 to 24 hours ahead. |
| 5 | Afternoon ambush: reading storm towers (`giants`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Latent heat and conditional instability, the morning signs of an afternoon storm, anvils, gust fronts and the 30-30 lightning rule. |
| 6 | Wind shifts, cold fronts, and radar (`front`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Lows and their fronts, the barometer, why warm fronts soak and cold fronts squall, the crossed-winds rule, and reading rain on radar. |
| 7 | Local tricks: mountains, winter ice, and rare skies (`local-sky`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Rain shadows, standing mountain waves and lens clouds, supercooled water, rime and freezing rain, and how ice crystals make rain. |
| P1 | Why does wind blow in a circle around a storm? (`wind`) | The Pacific coast | awaiting Gemini review (queued 2026-11-28) | Fact check | How pressure pushes the wind, how the turning Earth bends it along the isobars, friction near the ground, and the jet stream. |
| P2 | Why does the Pacific coast almost never thunder? (`coast`) | The Pacific coast | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the coast from Seattle to San Francisco hardly ever thunders: a cold sea, a lid of sinking air and the marine layer. |
| P3 | Where does a week of winter rain come from? (`rivers`) | The Pacific coast | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the Northwest's rain comes from October to April: the storm track, atmospheric rivers, snow level and the Puget Sound convergence zone. |
| V1 | What makes a storm violent? (`violent`) | Violent storms | awaiting Gemini review (queued 2026-11-28) | Fact check | Why a few thunderstorms last all evening and drop big hail: the energy a rising bubble gains, the cap that stores it, and wind shear. |
| V2 | How does a tornado form? (`tornado`) | Violent storms | awaiting Gemini review (queued 2026-11-28) | Fact check | Where a tornado's spin comes from (a horizontal roll tipped up and stretched by an updraft), wall clouds, hook echoes and the EF scale. |
| V3 | Why does a hurricane need a warm sea? (`hurricane`) | Violent storms | awaiting Gemini review (queued 2026-11-28) | Fact check | How tropical showers become a hurricane: the trade winds, a heat engine run on warm sea, the eye, what kills one, and storm surge. |
| F1 | Why does a valley stay grey for weeks in winter? (`winter-fog`) | Fog, dust and wind | awaiting Gemini review (queued 2026-11-28) | Fact check | Why a basin can stay foggy for weeks in winter while the hills are sunny: the cold pool, other kinds of fog, rime and freezing rain. |
| F2 | Where do walls of dust and hot east winds come from? (`east-wind`) | Fog, dust and wind | awaiting Gemini review (queued 2026-11-28) | Fact check | Dust walls raised by storms whose rain never lands, and why wind coming down off the Cascades arrives hot and dry; the Gorge and the Santa Ana. |
| S1 | The rainmakers, 1946 (`seeding`) | Cloud seeding | awaiting Gemini review (queued 2026-11-28) | Fact check | The 1946 dry ice and silver iodide experiments, which clouds seeding can and can't help, and how randomised trials tested it. |

## Dirt <a id="soil"></a>

`courses/soil`, version 0.2 (beta, 2026-11-28). Came in from the old Dirt repository. No record of a Gemini copy edit or a full fact check; the read-through status is a guess.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Inside a handful of soil (`made-of`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The ingredients in a handful of soil, the sizes of mineral grain, and how their mix shapes a garden bed. |
| 2 | Water and air in the pores (`water`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How pores of different sizes hold water or let it drain, why rain pools on some beds, and how long a bed lasts between waterings. |
| 3 | The living soil (`food-web`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Soil organisms, the underground food chain, and how plant roots feed the microbes around them. |
| 4 | Organic matter and compost (`organic-matter`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How organic matter improves soil structure, balancing browns and greens in a compost heap, and the breakdown of dead plants into humus. |
| 5 | Advanced composting (`compost-methods`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Running a hot heap through its temperature stages, slower methods such as leaf mould, worm bins and bokashi, and testing whether compost is finished. |
| 6 | Crumb and soil structure (`structure`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The gluing of mineral grains into crumbs by roots and microbes, drainage and airflow between crumbs, and the effects of digging and footsteps. |
| 7 | Feeding plants: nutrients and pH (`nutrients`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Plants take mineral nutrients from soil water, clay and humus hold positive ions against rain, soil pH controls which nutrients stay dissolved, and leaf symptoms help diagnose shortages. |
| 8 | Building soil through the year (`seasons`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Year-round habits that protect soil structure, seasonal bed care from autumn through summer, and using cover crops and mulch to feed soil life. |
| 9 | Reading your soil (`diagnosis`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Combining field tests to trace bed symptoms back to their root causes, prioritizing physical and biological fixes before buying fertilizers, and taking a composite sample for a soil lab. |
| 10 | Raised beds (`raised-beds`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Choosing a raised bed's height, filling it with a mix that holds its level and drains into the ground below, and keeping it watered and fed. |
| 11 | Soil in pots (`pots`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The perched water at the bottom of every pot, potting mixes and their ingredients, and watering and feeding plants whose roots cannot reach any other soil. |

## Geology <a id="geology"></a>

`courses/geology`, version 1.2 (released, 2026-11-28). Every lesson was fact-checked on 3 Nov. Gemini's later fact notes still need checking against that review when the queue is run.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Seashells on mountaintops (`steno`) |  | awaiting Gemini review (queued 2026-11-28) |  | How loose mud becomes layers of rock, and how to read their order. |
| 2 | A desert turned to stone (`dunes`) |  | awaiting Gemini review (queued 2026-11-28) |  | How water and wind sort grains, and how a moving dune leaves sloping layers behind. |
| 3 | The map that read the ground (`smith`) |  | awaiting Gemini review (queued 2026-11-28) |  | How fossils match layers across the countryside, and how tilted beds show up on a map. |
| 4 | The rock that was once on fire (`basalt`) |  | awaiting Gemini review (queued 2026-11-28) |  | How molten rock cools into glass or crystals, and how a lava flow cracks into columns. |
| 5 | Garnets in the mud (`barrow`) |  | awaiting Gemini review (queued 2026-11-28) |  | How heat and pressure alter buried rock in the solid state, and how the resulting minerals record the depth of burial. |
| 6 | Fossils in the schist (`families`) |  | awaiting Gemini review (queued 2026-11-28) |  | How the conditions a rock has been through sort it into one of three families, and why the families shade into one another. |
| 7 | The rock at Siccar Point (`siccar`) |  | awaiting Gemini review (queued 2026-11-28) |  | Unconformities, the cycle that makes and unmakes rock, and how Hutton read deep time in a single cliff. |
| 8 | How old is the Earth? (`age`) |  | awaiting Gemini review (queued 2026-11-28) |  | Kelvin's cooling Earth, the objections that undid it, and the clock in radioactive atoms. |
| 9 | Continents that fit (`drift`) |  | awaiting Gemini review (queued 2026-11-28) |  | Wegener's evidence that the continents have moved, and why most geologists rejected it for forty years. |
| 10 | Stripes on the seafloor (`stripes`) |  | awaiting Gemini review (queued 2026-11-28) |  | How magnetic reversals recorded in ocean-floor rock showed the sea floor spreading apart. |
| 11 | Where the Earth shakes (`quakes`) |  | awaiting Gemini review (queued 2026-11-28) |  | How earthquakes outline the plates, and how the angle of a sinking slab of ocean floor sets where volcanoes rise. |
| 12 | Islands that get older in a line (`hotspot`) |  | awaiting Gemini review (queued 2026-11-28) |  | How a nearly fixed source of magma under a moving plate builds a chain of volcanoes, and what the Hawaiian-Emperor bend records. |
| 13 | The ocean before the Atlantic (`supercontinents`) |  | awaiting Gemini review (queued 2026-11-28) |  | How geologists rebuilt the map for a billion years: an ocean that closed before the Atlantic opened, compass needles frozen in rock, and the cycle of supercontinents from Rodinia through Gondwana and Pangaea to today. |
| 14 | A river that cuts through a mountain (`rivers`) |  | awaiting Gemini review (queued 2026-11-28) |  | How rivers cut down to base level, and how a river can come to cross a mountain range rather than go around it. |
| 15 | Boulders where they don't belong (`erratics`) |  | awaiting Gemini review (queued 2026-11-28) |  | How glaciers grow, flow, carry rock and drop it, and how Agassiz argued for an ice age. |
| 16 | The pacemaker of the ice ages (`pacemaker`) |  | awaiting Gemini review (queued 2026-11-28) |  | How slow changes in the Earth's orbit time the ice ages, and how the record was read from deep-sea mud. |
| 17 | A lake with no river (`kettles`) |  | awaiting Gemini review (queued 2026-11-28) |  | The landforms an ice sheet leaves behind, how shaded relief reveals them, and how the land rises once the ice is gone. |
| 18 | Why faults snap (`faults`) |  | awaiting Gemini review (queued 2026-11-28) |  | How a stuck fault stores the plates' motion as bent rock and releases it in an earthquake, what sets an earthquake's size, and why soft ground shakes harder. |
| 19 | Why some volcanoes explode (`explode`) |  | awaiting Gemini review (queued 2026-11-28) |  | How the silica and water in magma decide whether a volcano pours out lava or explodes, and what a pyroclastic flow is. |
| 20 | Barnacles above the tide (`barnacles`) |  | awaiting Gemini review (queued 2026-11-28) |  | How George Plafker read the 1964 Alaska earthquake from barnacles and drowned forests, and how a locked subduction zone lifts and drops a coast and starts a tsunami. |
| W1 | Shells at the top of the bluff (`ebey`) | Whidbey Island | awaiting Gemini review (queued 2026-11-28) |  | How to read the bluff at Ebey’s Landing from the beach up, and why clam shells and boulders sit together in clay near its top. |
| W2 | Holes in the prairie (`prairie`) | Whidbey Island | awaiting Gemini review (queued 2026-11-28) |  | Why central Whidbey has open prairies and pits with no outlets: gravel that drains too fast for young firs, blocks of buried ice, and thousands of years of fire. |
| W3 | Where the beaches come from (`feeder-bluffs`) | Whidbey Island | awaiting Gemini review (queued 2026-11-28) |  | How Whidbey’s bluffs fail when water builds up above clay, and how the sand that falls feeds the beaches along the shore, until a bulkhead cuts it off. |
| W4 | Seafloor at Deception Pass (`deception`) | Whidbey Island | awaiting Gemini review (queued 2026-11-28) |  | How pillow basalt, ribbon chert and serpentinite at Deception Pass record pieces of ocean floor scraped off and welded onto North America. |
| W5 | A fault under the island (`whidbey-fault`) | Whidbey Island | awaiting Gemini review (queued 2026-11-28) |  | How geologists showed that the South Whidbey Island fault is active with no earthquake on record: lidar that sees through forest, trenches across scarps, and dates from the layers. |
| S1 | Why Seattle’s hills run north–south (`hills`) | Seattle | awaiting Gemini review (queued 2026-11-28) |  | How a lobe of the Cordilleran ice sheet, a kilometre thick, flowed south over Seattle and left its hills, lakes and the Sound lined up in its direction. |
| S2 | Drowned forests in Lake Washington (`drowned`) | Seattle | awaiting Gemini review (queued 2026-11-28) | Photos (1 photo parked in pending-photos.json) | How tree rings, a raised beach, a tsunami sand and underwater landslides together revealed a large earthquake on the Seattle fault about 1,100 years ago. |
| S3 | Why the hills slide (`slides`) | Seattle | awaiting Gemini review (queued 2026-11-28) |  | Why Seattle’s landslides happen at the same level on its bluffs, and why they come after wet winters: sand over clay, and water that cannot get out. |
| S4 | The ground people built (`fill`) | Seattle | awaiting Gemini review (queued 2026-11-28) |  | How Seattle sluiced away hills and filled its tideflats, and why loose, wet fill shook hardest and liquefied in the 2001 Nisqually earthquake. |
| F1 | Bretz’s heresy (`bretz`) | The ice age floods | awaiting Gemini review (queued 2026-11-28) |  | How J Harlen Bretz read the channelled scablands of eastern Washington as the work of a flood far bigger than any river, and why geologists refused to believe him for forty years. |
| F2 | Ripples the size of hills (`ripples`) | The ice age floods | awaiting Gemini review (queued 2026-11-28) |  | How Joseph Pardee found the source of Bretz's flood in a glacial lake in Montana, how an ice dam floats and fails, and why the lake drained again and again. |
| F3 | How many floods? (`rhythmites`) | The ice age floods | awaiting Gemini review (queued 2026-11-28) |  | How Richard Waitt counted dozens of separate floods in the Touchet Beds of Washington's Walla Walla valley, using burrows, ash and the shape of each bed. |
| F4 | Montana rocks in Oregon (`montana-rocks`) | The ice age floods | awaiting Gemini review (queued 2026-11-28) |  | How boulders from Montana came to rest on hillsides in Oregon's Willamette Valley, carried by icebergs on the floodwater. |
| C1 | The orphan tsunami (`orphan`) | Cascadia | awaiting Gemini review (queued 2026-11-28) |  | How buried marshes, dead cedars, Japanese records and Indigenous stories showed that Cascadia's megathrust broke in a magnitude 9 earthquake on 26 January 1700. |
| C2 | Mud under Auburn (`osceola`) | Cascadia | awaiting Gemini review (queued 2026-11-28) |  | How towns from Enumclaw to Kent came to stand on a mudflow from Mount Rainier, and why lahars are the volcano's biggest threat to the Puget Lowland. |
| C3 | The sideways blast (`blast`) | Cascadia | awaiting Gemini review (queued 2026-11-28) |  | Why Mount St Helens exploded sideways on 18 May 1980: a bulging flank, a landslide, and magma suddenly unloaded. |
| P1 | Round holes on the Moon (`craters`) | The Moon and planets | awaiting Gemini review (queued 2026-11-28) |  | Why craters were long thought to be volcanoes, how a fast impact becomes an explosion, and how geologists trained the Apollo crews. |
| P2 | Dating a surface you can’t visit (`crater-ages`) | The Moon and planets | awaiting Gemini review (queued 2026-11-28) |  | How counting craters gives an age, and how the Apollo and Luna samples turned the count into years. |
| P3 | Why the highlands are white (`highlands`) | The Moon and planets | awaiting Gemini review (queued 2026-11-28) |  | White crystals in Apollo 11's soil, the ocean of magma that floated the Moon's crust, and where the mare lavas came from. |
| P4 | Where the Moon came from (`moon-origin`) | The Moon and planets | awaiting Gemini review (queued 2026-11-28) |  | Three theories that Apollo's samples ruled out, the giant impact that replaced them, and the oxygen puzzle that remains. |
| L1 | Wood that turned to stone (`petrified`) | Fossils | awaiting Gemini review (queued 2026-11-28) |  | Why most living things leave no trace, and the chemistry that turns wood, shell and soft bodies into fossils. |
| D1 | Weighing the Earth (`weigh`) | Deep Earth | awaiting Gemini review (queued 2026-11-28) |  | How a mountain and a pair of lead balls measured the Earth's density, and why that density demands a dense core. |
| D2 | Finding a quake nobody saw (`epicentre`) | Deep Earth | awaiting Gemini review (queued 2026-11-28) |  | The two kinds of wave an earthquake sends through the Earth, how three stations find where it happened, and how its size is measured. |
| D3 | Mohorovičić’s second wave (`moho`) | Deep Earth | awaiting Gemini review (queued 2026-11-28) |  | How a doubled wave from a 1909 earthquake revealed the base of the crust, and why the crust is thick under mountains and thin under oceans. |
| D4 | The shadow behind the core (`core`) | Deep Earth | awaiting Gemini review (queued 2026-11-28) |  | How missing waves on the far side of the Earth revealed the core, and how S waves showed it is liquid. |
| D5 | Lehmann’s inner core (`lehmann`) | Deep Earth | awaiting Gemini review (queued 2026-11-28) |  | Faint waves inside the shadow zone, the solid inner core they revealed, and how its growth powers the magnetic field. |
| D6 | The deepest hole (`boreholes`) | Deep Earth | awaiting Gemini review (queued 2026-11-28) |  | Project Mohole, the Kola Superdeep Borehole and KTB: what drilling into the crust found, and why the holes stopped. |

## Circuitry <a id="electronics"></a>

`courses/electronics`, version 0.2 (beta, 2026-11-28). Came in from the old Circuitry repository. Circuits are drawn by its solver, so it needs no photos. No record of a Gemini copy edit or a full fact check; the read-through status is a guess.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Current, voltage and resistance (`what-flows`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Current, voltage and resistance, measuring them with a multimeter, and Ohm's law in resistors and lamps. |
| 2 | Series and parallel (`series-parallel`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Bulbs in a line and side by side, Kirchhoff's two laws, and cells stacked and paired. |
| 3 | Every source has a resistor inside (`sources`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Voltage dividers and pots, voltage sag under load, and measuring the resistance inside a source. |
| 4 | Power, energy, and wire losses (`power`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Calculating power in watts and energy in watt-hours, keeping components within their thermal ratings, sizing cables for voltage drop, and protecting wires with fuses. |
| 5 | Voltages that change (`signals`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The scope, sine waves and frequency, and a signal as a wiggle riding on a steady voltage. |
| 6 | Things that take time (`capacitors`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Capacitors and RC time, coupling and filtering, the corner frequency, and inductors in brief. |
| 7 | Curved lines (`diodes`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Diodes and LEDs, their bent current curve, current limiting, rectifying and clipping. |
| 8 | A small current steering a big one (`switches`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Transistors and MOSFETs as switches, driving a relay, and the flyback diode. |
| 9 | Turning it up (`amplifiers`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Bias, gain set by two resistors, the emitter follower, clipping, negative feedback and the op-amp. |
| 10 | The dead circuit (`dead-circuit`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Reading one circuit as a schematic and a board, and finding faults with a multimeter. |
| 11 | Inside a Fuzz Face (`fuzz-face`) | Guitar pedals | awaiting Gemini review (never copy-edited, not queued) | Fact check | A guitar signal and its impedance, two transistors with lots of gain, and the clipping that makes the fuzz. |
| 12 | Inside a Tube Screamer (`tube-screamer`) | Guitar pedals | awaiting Gemini review (never copy-edited, not queued) | Fact check | An op-amp gain stage, diodes clipping in the feedback loop, the tone filter, and buffered versus true bypass. |
| 13 | Solar panels (`solar-panels`) | Off-grid solar | awaiting Gemini review (never copy-edited, not queued) | Fact check | A cell's current curve and its maximum power point, panels in series and parallel, shade and bypass diodes, and cold and heat. |
| 14 | Wiring an off-grid system (`off-grid`) | Off-grid solar | awaiting Gemini review (never copy-edited, not queued) | Fact check | Charge controllers, batteries, inverters and loads, sizing it all, and the fuses, disconnects and grounding that keep it safe. |

## Photography: Out of Auto <a id="photography"></a>

`courses/photography`, version 0.2 (beta, 2026-11-28). Student read-through done 3 Nov (d041fec). Quick review and fact pass on all 12 lessons 2 Dec 2026 (one fix in birds, one in shutter; ISO 1974 footnote in tour still to verify); a full fact check is still to do. Three of the four stages are still drawn stand-ins until Rob's picture sets arrive.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Camera decisions in automatic modes (`tour`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Core exposure and focus controls, preset priorities in Bird-watching mode, and manual overrides. |
| 2 | Light, and the three ways to let it in (`light`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the camera turns snow grey and a bird against the sky black, how to read the histogram, and which dial each shooting mode hands back to you. |
| 3 | The aperture and what stays sharp (`aperture`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the hole in the lens decides how much of the scene is sharp, why a small sensor makes that band so deep, and where narrowing the aperture stops helping. |
| 4 | Shutter speed, and everything that moves (`shutter`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How far things move while the shutter is open, telling your own shake from the subject's movement, panning, and leaving the shutter open on purpose. |
| 5 | ISO, noise, and the light you do not have (`iso`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why grain is a counting problem, when to raise ISO without hesitating, and where this small-sensor camera runs out of light. |
| 6 | The lens: 24 mm to 2000 mm (`lens`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (the moonrise stage is a drawn stand-in) | What focal length really changes, why a far moon looks huge behind a near tree, when cropping beats zooming, and the air between you and the subject. |
| 7 | Focus: telling the camera what you meant (`focus`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (the bramble stage is a drawn stand-in) | How autofocus chooses what to focus on, why it grabs the twig in front of the bird, and how to point it, follow a moving bird, or wait for one. |
| 8 | The colour of light (`colour`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Colour temperature, what white balance is guessing, the hours of the day as different kinds of light, and what a polariser does. |
| 9 | Seeing the picture before you take it (`seeing`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (the meadow stage is a drawn stand-in) | Backgrounds, light direction, framing and fieldcraft: the decisions made with your feet before any dial is turned. |
| 10 | Birds, in practice (`birds`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Starting settings for perched and flying birds, what Bird-watching mode was choosing for you, finding a bird at 2000 mm, and working a subject. |
| 11 | After the shutter (`after`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | What the JPEG and RAW files keep, what can still be recovered from them, and a short editing pass that is mostly undoing. |
| 12 | How the camera got here (`history`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (Boulevard du Temple photo still to fetch (Commons, from Rob's PC)) | The long story behind the dials: the dark room, the silver, the film and the chip, and why the numbers on the camera are the numbers they are. |

## Astronomy <a id="astronomy"></a>

`courses/astronomy`, version 0.3 (beta, 2026-11-28). Lessons 1-11 had the six-reviewer pass on 3 Nov, whose fixes are queued for Gemini; that was not a full fact check. Lessons 8 and 12-25 have no photos or encyclopedia links yet.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Two shadows (`shadows`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How a shadow measured the Earth, and how an angle measured the distance to the Sun. |
| 2 | Planets that loop backwards (`loops`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why planets sometimes run backwards across the sky, and why their orbits are ellipses. |
| 3 | The falling Moon (`falling`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the Moon goes round the Earth instead of falling down, and why orbits are ellipses. |
| 4 | A planet found with a pen (`neptune`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How small errors in Uranus's orbit revealed Neptune, and why the same trick failed for Mercury. |
| 5 | How far are the stars? (`parallax`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the stars should shift as the Earth moves, why nobody could see it, and how Bessel finally did. |
| 6 | What the stars are made of (`spectra`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How dark lines in sunlight revealed the elements in the Sun, and found one that wasn't known on Earth. *Outline v2 adds the Doppler shift here (not written yet).* |
| 7 | Why are there no green stars? (`colour`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How a star's colour gives its temperature, and why no star looks green. |
| 8 | A schoolteacher's number puzzle (`ladder`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why each kind of atom gives out and soaks up only certain colours: Balmer's pattern, Bohr's ladder, and the electron as a wave. |
| 9 | Mostly hydrogen (`hydrogen`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How stars were sorted into classes, and why the classes are temperatures, not ingredients. |
| 10 | Giants and dwarfs (`hr`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How plotting brightness against colour sorted the stars, and showed that some are giants and some are no bigger than the Earth. *Outline v2 adds binary stars here (not written yet).* |
| 11 | What makes the Sun shine? (`sunshine`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why burning and shrinking can't power the Sun for long enough, and how fusing hydrogen into helium does. |
| 12 | Clusters as clocks (`clusters`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a star's mass decides how long it lives, what happens when its core runs out of hydrogen, and how a cluster of stars tells its own age. |
| 13 | Muons that live too long (`muons`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why light's speed is the same for everyone, why that makes moving clocks run slow, and how muons raining down a mountain prove it. |
| 14 | The Sun bends starlight (`bending`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How gravity slows time, why that makes things fall and bends light, and how Mercury, an eclipse and the satellites in your phone test it. |
| 15 | Stars that shouldn't exist (`dead-stars`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What holds up a dead star that has no fuel left, why a heavier white dwarf is smaller, and why no white dwarf can weigh more than about 1.4 Suns. |
| 16 | Little green men (`pulsars`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a graduate student found a clock in the sky, how she and her colleagues ruled out aliens, and why it had to be a spinning star made of neutrons. |
| 17 | Star stuff (`star-stuff`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How stars build the elements, why fusion stops at iron, how heavy stars explode, and where the carbon, calcium and gold around you were made. |
| 18 | Dark stars (`dark-stars`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why enough mass in a small enough space traps light, what a black hole's horizon is and isn't, and how one was found. |
| 19 | Island universes (`island`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How we found we are not at the centre of our galaxy, how the 1920 debate about the spiral nebulae was settled, and how a pulsing star measures distances to other galaxies. |
| 20 | Everything is running away (`running`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How the redshifts of galaxies showed the universe is expanding, why that doesn't put us at the centre, and how the expansion gives the universe an age. |
| 21 | Brighter than a galaxy (`quasars`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a faint blue 'star' turned out to outshine whole galaxies, why the engine must be a giant black hole, and how one was found at the centre of our own galaxy. |
| 22 | Why is the night sky dark? (`dark-night`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why the darkness of night means the universe had a beginning, how the Big Bang beat the Steady State, and how the afterglow of the hot young universe was found. |
| 23 | Unseen mass or a wrong law? (`missing-mass`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why galaxies and clusters seem to hold far more mass than we can see, the case for dark matter against a change in the law of gravity, and why the answer is still open. |
| 24 | The speeding universe (`speeding`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How exploding white dwarfs showed the expansion of the universe is speeding up, what dark energy is (and isn't known to be), and how it settled the puzzle of stars older than the universe. |
| 25 | Did time have a beginning? (`beginning`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What Einstein's theory says about the first moment, why it predicts its own failure there, and what is well tested about the Big Bang and what isn't. |
| N1 | Why is summer hot? (`december`) | The sky from home | planned, listed as coming |  | Tilt, not distance: the seasons, and Seattle’s dark Decembers. |
| N2 | The changing Moon (`phases`) | The sky from home | planned, listed as coming |  | Phases, and why eclipses don’t come every month. |
| N3 | The Sun over the Olympics (`sun-path`) | The sky from home | planned, listed as coming |  | The Sun’s path through the year at 48° N. |
| N4 | Two tides a day (`tides`) | The sky from home | planned, listed as coming |  | Why the far side of the Earth bulges too, and springs and neaps. |
| N5 | Aurora over Whidbey (`aurora`) | The sky from home | planned, listed as coming |  | The solar wind and the May 2024 storm. |
| N6 | Meteors and comets (`meteors`) | The sky from home | planned, listed as coming |  | Halley’s return, and where the Perseids come from. |
| T1 | Galileo’s spyglass (`spyglass`) | Telescopes and invisible light | planned, listed as coming |  | Lenses, mirrors and light grasp. |
| T2 | Beyond the rainbow (`invisible`) | Telescopes and invisible light | planned, listed as coming |  | Infrared, radio and X-rays: light the eye can’t see. |
| T3 | Why telescopes go to space (`windows`) | Telescopes and invisible light | planned, listed as coming |  | The atmosphere’s windows. |
| T4 | Why stars twinkle (`seeing`) | Telescopes and invisible light | planned, listed as coming |  | Turbulent air and adaptive optics. |
| G1 | Volcanoes predicted three days early (`io`) | Gas giants and their moons | planned, listed as coming |  | Tidal heating of Jupiter’s moon Io. |
| G2 | Stripes and a storm (`stripes`) | Gas giants and their moons | planned, listed as coming |  | Why Jupiter is banded. |
| G3 | Rings made of pebbles (`rings`) | Gas giants and their moons | planned, listed as coming |  | Maxwell, Keeler and the Roche limit. |
| G4 | The planet that glows (`glow`) | Gas giants and their moons | planned, listed as coming |  | Jupiter’s inner heat. |
| G5 | Oceans under ice (`ice-oceans`) | Gas giants and their moons | planned, listed as coming |  | Europa and Enceladus. |
| G6 | Methane rain (`titan`) | Gas giants and their moons | planned, listed as coming |  | Titan, a world with weather. |
| X1 | A planet that shouldn’t be there (`wobble`) | Exoplanets | planned, listed as coming |  | 51 Pegasi b and the wobble method. |
| X2 | The dip (`dip`) | Exoplanets | planned, listed as coming |  | Transits and the Kepler telescope. |
| X3 | Planets we don’t have (`sub-neptunes`) | Exoplanets | planned, listed as coming |  | The commonest planets, and the radius valley. |
| X4 | Hot Jupiters (`hot-jupiters`) | Exoplanets | planned, listed as coming |  | Giant planets that moved. |
| X5 | Goldilocks (`goldilocks`) | Exoplanets | planned, listed as coming |  | Habitable zones and TRAPPIST-1. |
| X6 | Reading an atmosphere (`atmospheres`) | Exoplanets | planned, listed as coming |  | Starlight through a planet’s air. |
| R1 | Where the planets came from (`nebula`) | Rocky planets | planned, listed as coming |  | Spinning discs and the snow line. |
| R2 | Venus and the greenhouse (`venus`) | Rocky planets | planned, listed as coming |  | Why the planet next door is hotter than an oven. |
| R3 | Canals on Mars (`canals`) | Rocky planets | planned, listed as coming |  | Lowell’s canals and Mariner’s craters. |
| R4 | Why only Earth still has plates (`cooling`) | Rocky planets | planned, listed as coming |  | Small planets cool first. |
| R5 | The faint young Sun (`faint-sun`) | Rocky planets | planned, listed as coming |  | Why the early Earth didn’t freeze. |
| L1 | The Pale Blue Dot (`blue-dot`) | Life and the long view | planned, listed as coming |  | Earth from six billion kilometres. |
| L2 | Looking for life (`life-search`) | Life and the long view | planned, listed as coming |  | Viking, a Martian meteorite and biosignatures. |
| L3 | Where is everybody? (`fermi`) | Life and the long view | planned, listed as coming |  | Fermi’s question, Drake’s factors and messages in bottles. |
| L4 | The long future (`future`) | Life and the long view | planned, listed as coming |  | What happens to the Sun, the galaxy and the universe. |
| B1 | The chirp (`chirp`) | Black holes and gravitational waves | planned, listed as coming |  | Gravitational waves. |
| B2 | Black holes ain’t so black (`hawking`) | Black holes and gravitational waves | planned, listed as coming |  | Bekenstein’s entropy and Hawking radiation. |
| B3 | The information paradox (`information`) | Black holes and gravitational waves | planned, listed as coming |  | What happens to what falls in. |
| B4 | Photographing a shadow (`shadow`) | Black holes and gravitational waves | planned, listed as coming |  | The Event Horizon Telescope. |
| B5 | Faster than light? (`superluminal`) | Black holes and gravitational waves | planned, listed as coming |  | Quasar jets that seem to break the speed limit. |
| C1 | The first three minutes (`three-minutes`) | Cosmic beginnings | planned, listed as coming |  | Helium and deuterium from the Big Bang. |
| C2 | Ripples in the afterglow (`ripples`) | Cosmic beginnings | planned, listed as coming |  | Spots on the microwave sky and the shape of space. |
| C3 | The dark ages and the first stars (`first-stars`) | Cosmic beginnings | planned, listed as coming |  | The quasar light that went missing. |
| C4 | Before the Big Bang? (`before`) | Cosmic beginnings | planned, listed as coming |  | The horizon problem and inflation. |
| C5 | Nothing north of the North Pole (`no-boundary`) | Cosmic beginnings | planned, listed as coming |  | Hartle and Hawking’s no-boundary proposal. |
| C6 | Why do we remember the past? (`arrow`) | Cosmic beginnings | planned, listed as coming |  | The arrow of time and a smooth beginning. |
| C7 | Just six numbers (`six-numbers`) | Cosmic beginnings | planned, listed as coming |  | The numbers that shape a universe, and why they might be as they are. |

## Ecology <a id="ecology"></a>

`courses/ecology`, version 0.3 (beta, 2026-11-28). Lessons 1-10 had a Haiku student read-through (3 Nov); lessons 11-19 and branches H, N, T, M, S and W were written 4 Nov, each read by a Haiku student. 22 of 26 parked photos fetched and restored 4 Nov; Hubbard Brook weir, Lake 226, the Muir Glacier pair and a BDFFP fragment are still parked in tools/pending-photos.json (no free photo found). No encyclopedia links yet.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | How many kinds are there? (`kinds`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How to estimate what you can’t count, and why no one knows how many species there are. |
| 2 | Why aren’t we knee-deep in elephants? (`elephants`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How populations grow, why growth compounds, and what brings it to a stop. |
| 3 | The reindeer of St Matthew Island (`reindeer`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why a population can shoot past its ceiling and crash when its food is slow to grow back. |
| 4 | The hare and the lynx (`lynx`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why predators and prey rise and fall in cycles, and why fishing both can help the prey. |
| 5 | A drought on Daphne Major (`finches`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What natural selection is, and how it was watched changing a population in a single year. |
| 6 | Gause’s bottles (`gause`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why two species can’t share one food in the same way, and how splitting it lets them live together. |
| 7 | The sea star experiment (`seastar`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How one predator can keep many species on a shore, and what a keystone species is. |
| 8 | Why is the world green? (`green`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a predator can protect plants it never eats, and why food chains flip in alternation. |
| 9 | The ants that guard a tree (`acacia`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What a mutualism is, what each partner pays, and how cheaters threaten it. |
| 10 | Why big fierce animals are rare (`pyramid`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How energy passes up a food chain, why most of it ends as heat, and why that keeps chains short and top predators few. |
| 11 | The planet breathes (`breathes`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Keeling’s curve, its yearly sawtooth and the carbon cycle as stocks and flows. |
| 12 | The forest that was cut on purpose (`hubbard`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Hubbard Brook, and how living plants hold a watershed’s nitrogen. |
| 13 | A curtain across a lake (`curtain`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Lake 226 and the nutrient that runs short. |
| 14 | Walking back in time (`glacier-bay`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Glacier Bay and how new ground fills with life. |
| 15 | Is a forest an organism? (`gaps`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Clements, Gleason and a forest grown gap by gap. |
| 16 | Boulders and fires (`fires`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why some disturbance keeps more kinds alive. |
| 17 | Humboldt’s mountain (`humboldt`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Chimborazo, climate zones and why they move. |
| 18 | Islands that refilled (`islands`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Mangrove islets, arrivals, losses and the species-area rule. |
| 19 | Half the Earth? (`half`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Habitat loss, extinction debt and how much to protect. |
| H1 | Eggs that broke (`eggs`) | People in the web | awaiting Gemini review (queued 2026-11-28) | Fact check | Peregrines, DDT and poisons that build up the food chain. |
| H2 | Arrivals (`arrivals`) | People in the web | awaiting Gemini review (queued 2026-11-28) | Fact check | Species carried to new places, and the few that take over. |
| H3 | The cod that didn’t come back (`cod`) | People in the web | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Harvesting a stock, and a fishery that collapsed. |
| N1 | Trails that fade (`trails`) | Ants and other societies | awaiting Gemini review (queued 2026-11-28) | Fact check | How ants find the shortest path with no one in charge. |
| N2 | Why work for someone else’s children? (`kin`) | Ants and other societies | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Hamilton’s rule and the sterile workers. |
| N3 | Farmers in the forest (`farmers`) | Ants and other societies | awaiting Gemini review (queued 2026-11-28) | Fact check | Leafcutter ants and their fungus gardens. |
| T1 | Stripes on the rocks (`stripes`) | Tide pools of the Salish Sea | awaiting Gemini review (queued 2026-11-28) | Fact check | Zones of a Salish Sea shore and what sets each edge. |
| T2 | The year the sea stars melted (`melted`) | Tide pools of the Salish Sea | awaiting Gemini review (queued 2026-11-28) | Fact check | Sea star wasting and the urchins that followed. |
| T3 | The otters came back (`otters`) | Tide pools of the Salish Sea | awaiting Gemini review (queued 2026-11-28) | Fact check | Sea otters on the outer coast of Washington. |
| M1 | Survivors under the snow (`under-snow`) | Mount St Helens | awaiting Gemini review (queued 2026-11-28) | Fact check | What lived through the 1980 blast at Mount St Helens. |
| M2 | Lupine on the pumice (`lupine`) | Mount St Helens | awaiting Gemini review (queued 2026-11-28) | Fact check | The first plants on the Pumice Plain. |
| M3 | Spirit Lake (`spirit-lake`) | Mount St Helens | awaiting Gemini review (queued 2026-11-28) | Fact check | A lake that went dead and came back. |
| S1 | Why no trees? (`no-trees`) | The dry side | awaiting Gemini review (queued 2026-11-28) | Fact check | The shrub-steppe of the dry side. |
| S2 | Cheatgrass and fire (`cheatgrass`) | The dry side | awaiting Gemini review (queued 2026-11-28) | Fact check | An annual grass that changed a fire cycle. |
| S3 | The prairie under the wheat (`palouse`) | The dry side | awaiting Gemini review (queued 2026-11-28) | Fact check | The Palouse prairie and what is left of it. |
| W1 | Salmon in the trees (`salmon-trees`) | Salmon and Lake Washington | awaiting Gemini review (queued 2026-11-28) | Fact check | Ocean nitrogen carried up rivers by salmon. |
| W2 | After the dams came down (`elwha`) | Salmon and Lake Washington | awaiting Gemini review (queued 2026-11-28) | Fact check | The Elwha River since 2014. |
| W3 | The lake Seattle saved (`lake-washington`) | Salmon and Lake Washington | awaiting Gemini review (queued 2026-11-28) | Fact check | Edmondson, sewage and a lake that cleared. |

## Botany <a id="botany"></a>

`courses/botany`, version 0.3 (beta, 2026-11-28). Lessons 1-10 had a Haiku student read-through (3 Nov); 11-21 and all branches (K, C, O) were written 4 Nov with one read-through each. No photos or encyclopedia links yet.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | The willow in the tub (`willow`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Where a plant's mass comes from: mostly the air, a little water, almost none from the soil. |
| 2 | Restoring the air (`air`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | That plants make oxygen only in light but breathe all the time, and how a leaf's balance sets where it can live. |
| 3 | Why leaves are green (`green`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Which colours of light leaves use, why they still look green, and what happens to the green in autumn. |
| 4 | Where the oxygen comes from (`oxygen`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | That the oxygen plants give off comes from splitting water, and how carbon dioxide is turned into sugar in a cycle. |
| 5 | Boxes full of water (`cells`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What plant cells are, how water moves into them by osmosis, and how its pressure holds a soft plant up. |
| 6 | Higher than a pump can lift (`xylem`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How trees lift water a hundred metres by pulling it, under tension, through dead pipes. |
| 7 | The pores on old herbarium sheets (`stomata`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How leaves trade water for carbon dioxide through their pores, and how a plant adjusts within its life. |
| 8 | Sour in the morning (`cam`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Rubisco's mistake with oxygen, and the two ways plants get round it: the C4 pump and CAM's night shift. |
| 9 | The ring around the trunk (`phloem`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How sugar moves through a plant in the phloem, pushed by osmotic pressure from where it's made to where it's used. |
| 10 | Peas in sterile sand (`peas`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What plants take from the soil, why fertiliser isn't food, and how peas get nitrogen from the air with the help of bacteria. |
| 11 | The plant with no green (`pale`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How root fungi trade phosphorus and water for a plant's sugar, and how some plants with no chlorophyll cheat on the trade. |
| 12 | The spiral in the pine cone (`spiral`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How plants grow longer only near their tips, and how one rule for placing each new leaf makes Fibonacci spirals. |
| 13 | The bending seedling (`bending`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a shoot bends toward light: the tip senses it, and a hormone, auxin, makes the shaded side grow faster. |
| 14 | The foolish seedling (`foolish`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Gibberellin, the hormone that lengthens stems, found through a rice disease, and the short wheat and rice of the Green Revolution. |
| 15 | The plant in the cupboard (`cupboard`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How plants keep time with an inner clock, time the night to know the season, and read red and far-red light to tell sun from shade. |
| 16 | Rings that tell time (`rings`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How the cambium under the bark makes a ring of wood each year, and how matching patterns of wide and thin rings dates old timber. |
| 17 | Plants without leaves (`rhynie`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How plants came onto land, what they had to solve there, and the two generations in the life of a moss, a fern and a pine. |
| 18 | The comet orchid (`orchid`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What flowers are for, how they make animals carry pollen, the double fertilisation that makes a seed and fruit, and a moth Darwin predicted forty years early. |
| 19 | Travelling and waiting (`seeds`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How seeds travel by wind, water and animals, why many wait in the soil for a cue, and why waiting pays when years are unpredictable. |
| 20 | The caterpillar’s menu (`menu`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How plants defend themselves with poisons, spines and toughness, what defence costs, and how specialist insects beat one family's poisons and use them to find their food. |
| 21 | Darwin’s abominable mystery (`abominable`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How quickly flowering plants spread, how their family tree is read from DNA and why it overturned some groupings by looks, Amborella, and telling monocots from eudicots. |
| K1 | Counting stamens (`stamens`) | Naming and keying plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Linnaeus's system of sorting plants by counting stamens, the two-word names that outlived it, how to read a plant's name, and why names and families still change. |
| K2 | Using a key (`key`) | Naming and keying plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How to name an unknown plant with a chain of either-or questions or a key you can enter anywhere, the words keys use, and what to note in a field notebook. |
| K3 | Ten families to know (`families`) | Naming and keying plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | The signatures of ten flowering-plant families that make up much of what grows in a temperate field or garden, and how to tell grasses, sedges and rushes apart. |
| K4 | The deadly look-alikes (`look-alikes`) | Naming and keying plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Camas and death camas, and poison hemlock, water hemlock and Queen Anne's lace: how botanists tell them apart, and why this course gives no advice on eating wild plants. |
| C1 | Mendel’s peas (`mendel`) | Crops and breeding | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How Gregor Mendel's counts of pea plants showed that traits are passed on as particles, one copy from each parent, why short plants vanish and come back in a quarter of the next generation, and what the short gene does. |
| C2 | Corn has no wild ancestor (`corn`) | Crops and breeding | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How maize was made from teosinte, a Mexican grass that looks nothing like it, how George Beadle and later DNA showed it, and how a few genes made the biggest changes. |
| C3 | Wheat on the Palouse (`wheat`) | Crops and breeding | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How eastern Washington grows high wheat yields without irrigation: winter wheat and its need for cold, Orville Vogel's short wheats, storing water in fallow fields, and the soil it has cost. |
| C4 | Every Red Delicious is one tree (`apples`) | Crops and breeding | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why an apple seed almost never grows the apple it came from, how grafting copies a tree by joining cambium to cambium, how rootstocks set a tree's size, and the apples of Washington. |
| O1 | Snap traps and sticky leaves (`traps`) | Odd plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why plants of nitrogen-poor bogs catch insects, how a sundew tells food from grit, and how a Venus flytrap counts touches and snaps shut faster than water can move. |
| O2 | Plants that steal (`steal`) | Odd plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Parasitic plants that tap other plants' xylem and phloem: dodder, which finds its host by smell, mistletoes that fire their seeds, and witchweed, which waits for a crop's root to call. |
| O3 | The heaviest living thing (`giant`) | Odd plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Pando, a grove of aspen that is one plant, what counts as one living thing, the other contenders for biggest, how tall a tree can grow, and why Pando is shrinking. |
| O4 | Flowers that make heat (`heat`) | Odd plants | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How skunk cabbage, the sacred lotus and titan arum burn sugar to warm their flowers, how a lotus flower holds its temperature like a thermostat, and what the warmth is for. |

## Synthesizers <a id="synthesizers"></a>

`courses/synthesizers`, version 0.4 (beta, 2026-11-28). Lessons are built on the live synth; its 28 photos of instruments and people were fetched and restored on 4 Nov. Student read-through of all 30 lessons and revisions done 7 Nov; all queued for a Gemini copy edit. For the fact check: bells says Stanford licensed FM to Yamaha in 1973 while its timeline says 1975.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | The clarinet and the flute (`timbre`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Timbre: a note is a stack of harmonics, and the wave's shape decides which ones. |
| 2 | The buzz in your throat (`vowels`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The filter: a bright buzz with harmonics taken away, as your mouth does to make vowels. |
| 3 | The bell with its start cut off (`tape`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The envelope: how a note starts, holds and ends shapes what instrument we think it is. |
| 4 | Why singers wobble (`vibrato`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The LFO: a slow oscillator that turns a knob for you, for vibrato, wah and tremolo. |
| 5 | Counting beats (`beats`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Two oscillators: beating, detune, thickness, and the intervals of music. |
| 6 | The accidental bell (`bells`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | FM: a vibrato so fast it becomes new harmonics, and why bells clang. |
| 7 | The torn speaker (`fuzz`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Drive: clipping a wave adds harmonics, and why distorted guitars play power chords. |
| 8 | Echoes on purpose (`echo`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Echo: the speed of sound, slapback, delay times in step with the beat, and repeats. |
| 9 | Does the order matter? (`order`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The signal chain: why filters and echoes can be swapped but drive can't (linearity). |
| 10 | The silent key (`silent`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Signal flow, gate and trigger, the blank patch, and what to turn first when a key makes no sound. |
| 11 | Wind from nothing (`noise`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Noise, and low-pass, band-pass and high-pass filters: surf, wind and a telephone voice. |
| 12 | A drum with no drum (`drums`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | An envelope sent to pitch instead of volume: a kick and a snare built from nothing. |
| 13 | The computer that burbles (`random`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | LFO shapes, sample-and-hold, tempo sync and retrigger. |
| 14 | The envelope that wouldn't stop (`cycle`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | A second envelope that loops: rise, fall, and once-a-note, looping or free-running modes. |
| 15 | The invisible patch cord (`matrix`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The modulation matrix: sources, destinations, amounts that go both ways, key tracking. |
| 16 | Leaning on a note (`pressure`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Velocity, pressure and the touch strip, and where each one is routed. |
| 17 | The slide (`glide`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Mono, legato, glide and retrigger: notes that slide into each other. |
| 18 | Four fingers, one filter (`voices`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Paraphonic and unison voices, voice stealing, and chords from one key. |
| 19 | One hand, many notes (`arp`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The arpeggiator: modes, octave range, rate, swing and hold. |
| 20 | The bass line nobody played (`sequencer`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The step sequencer: rests, ties, slide and accent, from Moroder to the TB-303. |
| 21 | Knobs that remember (`lanes`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Recorded knob moves in a sequence, and controlled randomness. |
| 22 | Same knob, different job (`macros`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Oscillator engines whose three knobs change meaning: morph, wavefolder and supersaw. |
| 23 | The blank patch (`blank`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Five sounds built from a blank patch, saved and recalled; what this course leaves out. |
| O1 | Scanning through tables (`tables`) | Other oscillators | awaiting Gemini review (queued 2026-11-28) | Fact check | Wavetables: a stack of waves scanned by an envelope or LFO. |
| O2 | Organs by telephone (`organ`) | Other oscillators | awaiting Gemini review (queued 2026-11-28) | Fact check | Additive synthesis: the Telharmonium, Hammond drawbars and a sound built from sines. |
| O3 | A string from a delay line (`pluck`) | Other oscillators | awaiting Gemini review (queued 2026-11-28) | Fact check | Physical models: Karplus and Strong’s plucked string, and struck bars and bells. |
| O4 | The talking synth (`vocoder`) | Other oscillators | awaiting Gemini review (queued 2026-11-28) | Fact check | Formants, speech engines and Homer Dudley’s vocoder. |
| O5 | Wagon wheels and aliasing (`samples`) | Other oscillators | awaiting Gemini review (queued 2026-11-28) | Fact check | Sampling, Nyquist and why a recording played faster turns into a chipmunk. |
| O6 | Crumbs of sound (`grains`) | Other oscillators | awaiting Gemini review (queued 2026-11-28) | Fact check | Granular synthesis: grain size, density and position. |
| S1 | Sabine’s lecture hall (`rooms`) | Around the synth | awaiting Gemini review (queued 2026-11-28) | Fact check | Reverb: how a room answers, and the plates and springs that fake one. |

## Money That Lasts <a id="finance"></a>

`courses/finance`, version 0.4 (beta, 2026-11-28). Money That Lasts. Outline v2: https://claude.ai/artifact/DET1mpVWYLfSQDCU9bWzsg. US federal rules for 2026, Washington and Portugal in branches; every lesson carries a not-personal-advice note with the rules year. All 32 lessons (trunk 1-14, P, W, T, E, C, H, S) written 4 Nov 2026; student read-through and revisions done 7 Nov, all queued for a Gemini copy edit. Fact check: every 2026 number marked 'check' in src/data/rules-2026.json against irs.gov, ssa.gov, dor.wa.gov and the Portuguese tables; above all the result of Initiative 645 (3 Nov 2026) on WA's tax on incomes over $1M, the 2026 WA gains deduction (2025's $278,000 used), whether the WA estate exclusion is indexed, the AMT 28 percent line, Portugal's treatment of Social Security and Roth IRAs, the household-model figures quoted in filling-brackets ($780,000 more to heirs) and capstone, Portugal's tax on a $32,200 pension (about $2,400 in portugal-residency), WA's March 2026 estate-rate law, and SECURE/Medicare details added in the read-through revisions.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why the savings rate beats the return (`savings-rate`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How the share of income saved sets the years until savings can cover spending, and why income and returns matter less. |
| 2 | Where 4 percent came from (`four-percent`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Bengen's rule and the Trinity study, run on every start since 1871, and what a success rate does and doesn't measure. |
| 3 | The same average, a different order (`sequence`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Sequence-of-returns risk: why the order of returns matters once you are spending, and why the first decade decides most of a retirement. |
| 4 | A fifty-year retirement (`long-retirement`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How the safe withdrawal rate falls as retirement lengthens, what most long retirements end with, and how much the price of shares at the start tells you. |
| 5 | Spending rules that bend (`flexible-spending`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Withdrawal rules that adjust spending to the markets (a share of the balance, guardrails, variable percentage withdrawal, a floor and ceiling) and what each trades away; floors from annuities and bond ladders. |
| 6 | Stocks, bonds and the glide path (`allocation`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | What bonds do in a portfolio that is being spent, why all-bond portfolios failed, how glide paths (falling, rising and the bond tent) fared in history, and the Japan warning. |
| 7 | How a federal return stacks (`brackets`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How the brackets fill from the bottom, why long-term gains stacked on top can be taxed at 0 percent, and why the rate on the next dollar can differ from the bracket. |
| 8 | Four buckets (`accounts`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Pre-tax, Roth, HSA and taxable accounts compared by the tax rate on the way in and on the way out, why pre-tax often wins for someone with low-income years ahead, and the 2026 limits. |
| 9 | Money before 59 and a half (`early-access`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The ways to reach retirement-account money before 59½ without the 10 percent penalty (Roth contributions, a Roth conversion ladder, the rule of 55, 72(t) payments, 457(b) plans) and how a taxable account bridges the gap. |
| 10 | Filling the low brackets (`filling-brackets`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why low-income years are worth using on purpose: Roth conversions and 0 percent gains up to the top of a bracket, how the two compete for the same space, and what filling saves over a lifetime. |
| 11 | Health insurance before 65 (`aca`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How ACA marketplace premium credits work as a tax on income, the 400 percent cliff in 2026, what counts as income for them, and how to plan income in the years before Medicare. |
| 12 | Which account to spend first (`withdrawal-order`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Withdrawal order over a whole retirement: why the textbook order can cost more, required withdrawals, the Social Security tax torpedo, Medicare's income surcharge and the survivor's single brackets. |
| 13 | Social Security, worked out (`social-security`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How the benefit is worked out from 35 years of earnings and the bend points, what stopping work early costs, how claiming age changes it, survivors' benefits, and delay as the cheapest inflation-linked income. |
| 14 | Build the plan (`capstone`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Putting the course together for one household: a spending rate, a bridge, a yearly income target, Social Security timing, and a test against every stretch of US history. |
| P1 | Becoming a Portuguese tax resident (`portugal-residency`) | Portugal | awaiting Gemini review (queued 2026-11-28) | Fact check | When Portugal taxes you, how its income tax is built and how steeply it climbs, and what replaced the old tax break for new residents. |
| P2 | Two tax systems on one income (`portugal-two-countries`) | Portugal | awaiting Gemini review (queued 2026-11-28) | Fact check | How the US and Portugal share the tax on an American living in Portugal, what happens to each kind of US account, and the paperwork that comes with money in two countries. |
| P3 | Health, homes and heirs in Portugal (`portugal-life`) | Portugal | awaiting Gemini review (queued 2026-11-28) | Fact check | What health care costs an American in Portugal and what happens to Medicare, the taxes on buying, owning and selling a home, and what heirs pay. |
| W1 | What Washington taxes instead (`wa-taxes`) | Washington | awaiting Gemini review (queued 2026-11-28) | Fact check | Washington's taxes on a household with no state income tax: sales and property tax, the 7 percent tax on long-term gains, the coming tax on incomes above $1 million, and what changes when you move states. |
| W2 | Apple Health and Cascade Care (`wa-health`) | Washington | awaiting Gemini review (queued 2026-11-28) | Fact check | Washington's health cover for people under 65: Apple Health below 138 percent of the poverty line with no asset test, the state's own premium help above it, and what the state can recover from an estate. |
| W3 | WA Cares and the estate tax (`wa-estate`) | Washington | awaiting Gemini review (queued 2026-11-28) | Fact check | Washington's payroll premium for long-term care and what it pays, and the state estate tax, which starts at $3 million and isn't shared between spouses. |
| T1 | Where to hold what (`asset-location`) | Taxable-account craft | awaiting Gemini review (queued 2026-11-28) | Fact check | Which investments belong in pre-tax, Roth and taxable accounts, why, and how much the right placement is worth. |
| T2 | Harvesting losses and gains (`harvesting`) | Taxable-account craft | awaiting Gemini review (queued 2026-11-28) | Fact check | Selling at a loss to bank a deduction, the wash-sale rule, choosing which lots to sell, and selling at a gain in years when the rate is 0 percent. |
| T3 | Giving and heirs (`giving-heirs`) | Taxable-account craft | awaiting Gemini review (queued 2026-11-28) | Fact check | The step-up in basis at death, why each kind of account is worth a different amount to an heir, giving appreciated shares, donor-advised funds and gifts from an IRA after 70 and a half. |
| E1 | The mega backdoor and the pro-rata rule (`mega-backdoor`) | Equity pay and big-company plans | awaiting Gemini review (queued 2026-11-28) | Fact check | How high earners put money into Roth accounts above the income limits: the backdoor Roth IRA, the pro-rata rule that can spoil it, and after-tax 401(k) contributions converted to Roth. |
| E2 | RSUs and ESPP (`rsus-espp`) | Equity pay and big-company plans | awaiting Gemini review (queued 2026-11-28) | Fact check | How restricted stock units are taxed when they vest, why the tax withheld often falls short, when to sell, and how an employee stock purchase plan's discount is taxed. |
| E3 | Options and the AMT (`options`) | Equity pay and big-company plans | awaiting Gemini review (queued 2026-11-28) | Fact check | How non-qualified and incentive stock options are taxed, the alternative minimum tax that incentive options can trigger, and the 83(b) election on early exercise. |
| C1 | Two people, one plan (`filing-status`) | Couples and heirs | awaiting Gemini review (queued 2026-11-28) | Fact check | When marriage raises or lowers a couple's tax, how unmarried partners are treated for tax and health credits, and the higher tax a survivor pays on the same savings. |
| C2 | Beneficiaries and inherited accounts (`beneficiaries`) | Couples and heirs | awaiting Gemini review (queued 2026-11-28) | Fact check | Why beneficiary forms override wills, the choices a surviving spouse has with an IRA, the ten-year rule for other heirs, and how to withdraw an inherited IRA with the least tax. |
| H1 | Medicare and IRMAA (`medicare`) | Health after 65 | awaiting Gemini review (queued 2026-11-28) | Fact check | What Medicare's parts cover and cost, when to enrol and the penalties for missing it, and the income surcharges set two years in advance. |
| H2 | Long-term care (`long-term-care`) | Health after 65 | awaiting Gemini review (queued 2026-11-28) | Fact check | How likely long-term care is and what it costs, what Medicare and Medicaid pay, and the choice between insurance and paying for it from savings. |
| S1 | Coast, part-time and partial (`coast`) | Other shapes | awaiting Gemini review (queued 2026-11-28) | Fact check | How a little earned income after leaving full-time work raises the spending a portfolio can sustain, the coast number that lets saving stop early, and what part-time pay does to taxes and health credits. |
| S2 | The house (`housing`) | Other shapes | awaiting Gemini review (queued 2026-11-28) | Fact check | Paying off a mortgage against investing, what a paid-off house does to taxes and health credits, the tax-free gain on selling a home, Washington's tax on sales, and drawing on the house late in life. |

## Fungi <a id="fungi"></a>

`courses/fungi`, version 0.4 (beta, 2026-11-28). Fungi: Threads in the dark. Outline: https://claude.ai/artifact/3um9m4dasG3fu9D8U2Vthh (approved by Rob 4 Nov 2026, with one lesson on parasites and no photos of disease). Lessons are being written from 4 Nov; figures are drawn, photos come later (iNaturalist allowed, including CC BY-NC).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | The ring in the meadow (`rings`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | A mushroom is only the fruit of a hidden net of threads; a fairy ring is one fungus spreading outward for centuries. |
| 2 | Closer to us than to plants (`kingdom`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why fungi are a kingdom of their own: chitin walls, digestion outside the body, and DNA that puts them beside animals. |
| 3 | Eating from the outside (`tips`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a hypha grows at its tip, digests food outside itself, and how a mycelium searches and moves food. |
| 4 | Seven trillion spores (`spores`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How fungi spread by spores, how gills launch them, and why most land close while a few cross oceans. |
| 5 | Twenty thousand sexes (`sexes`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Mating types, fused threads and the two-nucleus stage of a mushroom's life. |
| 6 | Sacs and clubs (`groups`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | The main groups of fungi told apart by how they make spores. |
| 7 | The yeast that wastes its sugar (`yeast`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Single-celled fungi, fermentation, and why yeast makes alcohol even with oxygen. |
| 8 | The gap in the coal (`rot`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How fungi rot wood, white rot and brown rot, and whether the late arrival of lignin-breaking fungi explains the age of coal. |
| 9 | Do trees share through fungi? (`network`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | The two kinds of root fungi and what the evidence shows about carbon passing between trees. |
| 10 | A lichen is two (or three) (`lichens`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | A fungus farming algae, and how drying out and waking lets lichens live on bare rock. |
| 11 | The spoiled plate (`mould`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why moulds make antibiotics, how penicillin was found and made into a medicine, and what fungi's other chemicals do. |
| 12 | Foxfire (`glow`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Fungi that glow in the dark: how the light is made, and the experiment that asked what it is for. |
| 13 | Fungi that hunt (`hunters`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Fungi that trap worms in soil and take over insects, and what happens when such a fungus reaches animals with no defence. |
| 14 | How big is one fungus? (`individual`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | What counts as one fungus, and how genetic markers revealed single fungi covering whole forests. |
| 15 | The trunk with no tree (`prototaxites`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Prototaxites, an eight-metre fossil from the first land ecosystems, and how its identity has been argued from clues for over 165 years. |
| 16 | A log's afterlife (`log`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How a fallen tree is taken apart by a succession of fungi over decades, and what the log gives the forest on the way. |
| L1 | The lichens that left the city (`bark`) | More lichens | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How lichens vanished from smoky cities, how they were used to map sulphur in the air, and how they came back once the smoke ended. |
| L2 | Dating a moraine by its lichens (`lichenometry`) | More lichens | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How the slow, steady growth of crust lichens is used to date rock laid bare by retreating glaciers. |
| L3 | Gardens in the canopy (`canopy`) | More lichens | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | The nitrogen-fixing lichens high in old Douglas-firs, what they add to the forest, and why young forests lack them. |
| N1 | The autumn flush (`flush`) | Northwest fungi | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Why Northwest mushrooms come up after the first soaking autumn rain and stop with hard frost, and how fruiting seasons are shifting. |
| N2 | Gophers on the pumice (`pumice`) | Northwest fungi | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How root fungi came back to the bare pumice of Mount St Helens after 1980, carried by gophers, wind and elk, and why plants waited for them. |
| N3 | The squirrel, the truffle and the owl (`truffles`) | Northwest fungi | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | Underground truffles, the flying squirrels that dig them up and spread their spores, and the owls that eat the squirrels. |
| M1 | A spore print and a microscope (`spore-print`) | Looking closely | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | How mycologists examine a fungus: spore prints, gills and spores under the microscope, and why they measure many spores. |
| M2 | Names written in DNA (`barcode`) | Looking closely | awaiting Gemini review (queued 2026-11-28) | Fact check | Naming fungi by a short DNA barcode, and how sequencing soil found whole groups of fungi that no one had seen. |
| M3 | How many kinds of fungi? (`how-many`) | Looking closely | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (no photos chosen yet) | About 150,000 kinds named against 2 to 4 million estimated, how that estimate is made, and where the unnamed fungi are. |

## Rivers and the Salish Sea <a id="rivers"></a>

`courses/rivers`, version 0.3 (beta, 2026-11-28). Rivers and the Salish Sea: why the water does what it does. Outline revised after a five-reader panel on 7 Nov 2026 (project files rivers/outline.md, reviews in rivers/review-2026-11-07/). Every lesson had one student read-through and a revision; the writers' uncertain facts are listed in rivers/writer-notes.md for the fact check. Photos are parked in tools/pending-photos.json.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Which sea does a raindrop reach? (`watershed`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Watersheds and divides, where rain goes once it lands, and snow as a reservoir. |
| 2 | The same storm, twice the flood (`floods`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Discharge, the river gauge and its hydrograph, rain on snow, and what a "100-year flood" means. |
| 3 | Where August's river comes from (`baseflow`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (2 photos parked in pending-photos.json) | Groundwater in the spaces between grains, Darcy's law, baseflow, and gaining and losing streams. |
| 4 | Why the river runs brown in November (`sediment`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | What a river carries, the speed a grain needs to move (Hjulström), and the Elwha's century of trapped sediment. |
| 5 | The river that changed its mind (`meanders`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why bends grow and cut off, braided and meandering rivers, log jams and avulsion. |
| 6 | Why the bottom of the lake stays cold (`lake`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Density and temperature, a lake's layers, Lake Washington's one winter mixing, and seiches. |
| 7 | What a wave knows about the wind (`waves`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Waves carry energy, not water; fetch and duration, chop and swell, wave speed in deep and shallow water, and waves against a current. |
| 8 | Two tides a day (`tides`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why the Moon raises two bulges, the Sun's share, and spring and neap tides. |
| 9 | Why one low tide is lower (`inequality`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | The Moon's tilt, the tide as a sum of regular waves, Kelvin's tide-predicting machine, and why summer's lowest tides come in daylight. |
| 10 | Why Olympia's tide is nearly twice Port Townsend's (`olympia`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (2 photos parked in pending-photos.json) | The tide as a long wave, its speed in shallow water, a basin that resonates, king tides and rising sea level. |
| 11 | Why Deception Pass runs at eight knots (`narrows`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Currents driven by a difference in level, and why slack water comes after high water. |
| 12 | Why the Sound stays cold in July (`estuary`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Salt and density, the two-layer exchange over the sills, renewal at neap tides, upwelling, and the salt wedge at a river mouth. |
| 13 | Why Hood Canal runs out of breath (`hoodcanal`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (2 photos parked in pending-photos.json) | A fjord's slow flushing, and how new ocean water lifts the old water to the surface. |
| 14 | Where the beach comes from (`beach`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Feeder bluffs, longshore drift and spits, what a bulkhead does, and the Elwha's sand returning. |
| 101 | The hill that drained a reservoir (`cedar`) | seattle | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Where Seattle's water comes from, and the Masonry Dam's leak through glacial gravel in 1918. |
| 102 | The summer Lake Washington fell (`lowering`) | seattle | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | The 1916 lowering, the vanished Black River, and the locks that keep the salt out. |
| 103 | Straightening the Duwamish (`duwamish`) | seattle | awaiting Gemini review (queued 2026-11-28) | Fact check | How a meandering estuary became a waterway, and the rivers that were moved away from it. |
| C1 | The falls that went under (`celilo`) | The Columbia | awaiting Gemini review (queued 2026-11-28) | Fact check | The Columbia turned into a stair of reservoirs, and Celilo Falls drowned in 1957. |
| C2 | The town behind the embankment (`vanport`) | The Columbia | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Vanport, 1948: levees, a snowmelt flood and a regulated river. |
| C3 | The bar at the mouth (`bar`) | The Columbia | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Where the Columbia meets the Pacific swell, and why the bar is one of the most dangerous in the world. |
| F1 | Reading a tide table and a current table (`tables`) | In the field | awaiting Gemini review (queued 2026-11-28) | Fact check | Planning a beach walk at a minus tide and a crossing at slack water. |
| F2 | Measuring a creek (`gauge`) | In the field | awaiting Gemini review (queued 2026-11-28) | Fact check | An orange, a stopwatch and a USGS gauge page: discharge measured by hand. |

## Bats <a id="bats"></a>

`courses/bats`, version 0.3 (beta, 2026-11-28). Bats: seeing with sound. Outline v2 (7 Nov 2026), revised after a biologist, teacher, explainer and student review: project files bats/outline.md and bats/review-2026-11-07/. All 15 lessons (trunk 1-10, branches L, N, P) written 7 Nov 2026 with live figures; student read-through and revisions done the same day; queued for Gemini. Photos are queued in tools/pending-photos.json with search hints (none verified); calls are synthesised from published parameters. Review pass 2 Dec 2026 (three reviewers, from knowledge, not sourced): one fact fix and prose polish; open doubts for a sourced fact check in project files bats/review-2026-12-02.md.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | How does a bat fly in the dark? (`dark`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Spallanzani's and Jurine's experiments, why nobody believed them for almost 150 years, and Pierce and Griffin hearing bats' calls in 1938. |
| 2 | A hand with skin between the fingers (`hand`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | What a bat is: a wing made of a hand, one mammal species in five, closer kin to horses and cats than to mice, and how wing shape sets where each bat hunts. |
| 3 | Why so high? (`ultrasound`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Wavelength against the size of an insect, why higher calls find smaller prey but carry less far, and the two shapes of call: sweeps and steady tones. |
| 4 | The feeding buzz (`buzz`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (2 photos parked in pending-photos.json) | Why a bat calls faster as it closes on prey (it waits for each echo), the buzz at 200 calls a second, and brain cells that read distance from delay. |
| 5 | Twenty million voices (`crowds`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | The Doppler shift and how horseshoe bats lower their call to keep the echo in their sharpest hearing, and how bats in a crowd avoid jamming each other, or jam on purpose. |
| 6 | The moth that hears the bat (`moths`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Moth ears with two cells, turning away and diving, tiger moths that click back and jam, and the bats that answer with whispers. |
| 7 | The winter fat budget (`winter`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (2 photos parked in pending-photos.json) | Torpor, how two grams of fat last a little brown bat the winter, why each waking costs so much, and how white-nose syndrome starves bats. |
| 8 | Long lives, slow births (`lives`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | Why bats live several times longer than mammals their size, one pup a year and slow recovery, and what bats and viruses really show. |
| 9 | Blood, nectar and fruit (`diets`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check; Photos (1 photo parked in pending-photos.json) | Why vampire bats feed hungry roost-mates, how bats live on blood, nectar, fruit, fish and meat, and what nectar and fruit bats do for plants. |
| 10 | The way home (`home`) |  | awaiting Gemini review (queued 2026-11-28) | Fact check | How Egyptian fruit bats find home from places they have never been, big brown bats' compass set by the sunset, and migrating tree bats and wind turbines. |
| L1 | Hearing the unhearable (`heterodyne`) | Listening in | awaiting Gemini review (queued 2026-11-28) | Fact check | How a heterodyne detector mixes a bat's call down into hearing, how to tune one, and how to build one on a breadboard. |
| L2 | Reading a sonogram (`sonograms`) | Listening in | awaiting Gemini review (queued 2026-11-28) | Fact check | Frequency division and time expansion, the parts of a sonogram, and telling Washington's bats apart by the shape and pitch of their calls. |
| N1 | Dusk at Green Lake (`green-lake`) | Northwest bats | awaiting Gemini review (queued 2026-11-28) | Fact check | Who comes out when over a Seattle lake, high flyers and water skimmers, what they eat, and the season. |
| N2 | Washington's fifteen (`washington`) | Northwest bats | awaiting Gemini review (queued 2026-11-28) | Fact check | Washington's fifteen species, where they live and roost, the dry-side bats, and what a bat house needs. |
| P1 | Bats and people (`people`) | Bats and people | awaiting Gemini review (queued 2026-11-28) | Fact check | The 1943 bat bomb, Austin's bridge colony, guano and gunpowder, what bats are worth to farms, and what to do about a bat in the house. |

## Systems at Scale <a id="systems"></a>

`courses/systems`, version 0.3 (beta, 2026-11-28). Systems at Scale. Outline (9 Nov 2026) planned by one reviewer wearing four hats (instructor, Torvalds, Carmack, Dean): project files systems/outline.md, writer-notes.md, fact-check-notes.md. All 35 lessons (trunk 1-24, branches M and D) written 9 Nov 2026 with live system diagrams (models/sysdiagram); a Haiku student read-through of every lesson and revisions, then a final Opus review (systems/review-2026-11-09/). Gemini 4 Argon copy edit of every lesson 10 Nov 2026, with extra guidance for conventional technical prose (explicit verbs, units, precise terms). No photos expected. Branch P (data and evaluation pipelines, 5 lessons), M5 rework, Phase 2 additions to six lessons, scenario questions in the studio quizzes and a drills page added 17 Nov 2026 (plan and reviews: systems/data-branch/, systems/review-2026-11-17/). Gemini 3.8 Flash (high effort) on the queued lessons 17 Nov 2026, with a tropes list in each report; about a third of its edits were reverted after review (wrong fact edits, invented specifics, jargon), and its new footnotes kept only where checked.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | How long is a nanosecond? (`nanosecond`) |  | awaiting Gemini review (queued 2026-11-28) |  | The latencies every design rests on (memory, disk, network, a trip across an ocean) and estimating in round numbers. |
| 2 | The link that took a website down (`slashdot`) |  | awaiting Gemini review (queued 2026-11-28) |  | Request latency, why queueing delay grows sharply as a server nears full utilisation, and Little's law. |
| 3 | A shorter link, a billion times (`tinyurl`) |  | awaiting Gemini review (queued 2026-11-28) |  | How to work out a system design on paper by defining requirements, estimating throughput and storage, specifying the API and data model, drawing the architecture, and generating short unique keys. |
| 4 | When the database can't keep up (`replicas`) |  | awaiting Gemini review (queued 2026-11-28) |  | Read replicas and replication lag, reading your own writes, and splitting users across databases. |
| 5 | A cache in spare memory (`memcached`) |  | awaiting Gemini review (queued 2026-11-28) |  | Caching in front of a database, hit-rate arithmetic, invalidation, and consistent hashing. |
| 6 | One master, a thousand disks (`gfs`) |  | awaiting Gemini review (queued 2026-11-28) |  | Splitting metadata from data, big blocks, and why one coordinator can be the right first design. |
| 7 | A disk dies every day (`chunks`) |  | awaiting Gemini review (queued 2026-11-28) |  | Replication and re-replication, leases that pick a primary, checksums, at-least-once appends, and erasure coding. |
| 8 | Rebuilding the index on machines that fail (`mapreduce`) |  | awaiting Gemini review (queued 2026-11-28) |  | Map, shuffle and reduce; moving computation to the data; re-executing failed tasks; backup execution for stragglers. |
| 9 | Why the slowest machine sets the pace (`tail`) |  | awaiting Gemini review (queued 2026-11-28) |  | Percentiles, how fanning out to many servers turns rare delays into common ones, and hedged requests. |
| 10 | A sorted map for the whole web (`bigtable`) |  | awaiting Gemini review (queued 2026-11-28) |  | Log-structured storage (memtable, SSTables, compaction, Bloom filters), splitting by key range, and choosing a row key. |
| 11 | Who is in charge? (`chubby`) |  | awaiting Gemini review (queued 2026-11-28) |  | Agreement by majority (Paxos and Raft), leader leases, fencing tokens, and keeping the agreeing part small. |
| 12 | A shopping cart that never says no (`dynamo`) |  | awaiting Gemini review (queued 2026-11-28) |  | Consistent hashing with virtual nodes, replicas along the ring, quorums (N, R, W), hinted handoff, and Merkle-tree repair. |
| 13 | The item that came back (`conflicts`) |  | awaiting Gemini review (queued 2026-11-28) |  | Versions and vector clocks, merging conflicting writes, CRDTs and collaborative editing, consistency models, and CAP and PACELC. |
| 14 | Who pays for a tweet? (`fanout`) |  | awaiting Gemini review (queued 2026-11-28) |  | Fan-out on write and on read, the hybrid for accounts with millions of followers, and IDs that sort by time. |
| 15 | When every cache misses at once (`leases`) |  | awaiting Gemini review (queued 2026-11-28) |  | Thundering herds and stale sets, leases, invalidation from the database's log, and caches across regions. |
| 16 | The log at the centre (`kafka`) |  | awaiting Gemini review (queued 2026-11-28) |  | Append-only partitioned logs, offsets and consumer groups, ordering by key, retention and replay, and why sequential disk I/O is fast. |
| 17 | Counting clicks that arrive late (`streams`) |  | needs student read-through | Gemini (queued 2026-11-28) | Event time and processing time, windows and watermarks, exactly-once effects by deduplication, and sketches for heavy hitters. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| 18 | Breaking things on purpose (`chaos`) |  | awaiting Gemini review (queued 2026-11-28) |  | Timeouts, retries with backoff and jitter, retry storms, circuit breakers, bulkheads, load shedding, and Chaos Monkey. |
| 19 | A third of the evening's internet (`edge`) |  | awaiting Gemini review (queued 2026-11-28) |  | Content delivery networks, caching at the edge, adaptive bitrate video, filling caches off-peak, and the cost of moving bytes. |
| 20 | A clock you can trust (`spanner`) |  | awaiting Gemini review (queued 2026-11-28) |  | Why wall clocks lie, two-phase commit and why it blocks, TrueTime's bounded uncertainty, and commit wait. |
| 21 | Who may see this file? (`zanzibar`) |  | awaiting Gemini review (queued 2026-11-28) |  | Permissions as relation tuples, the "new enemy" problem and consistency tokens, and answering ten million checks a second. |
| 22 | Charging a card exactly once (`payments`) |  | awaiting Gemini review (queued 2026-11-28) |  | The two generals problem, idempotency keys, a double-entry ledger, the outbox, and reconciliation. |
| 23 | One command, four hours (`outage`) |  | awaiting Gemini review (queued 2026-11-28) |  | Blast radius, cells and shuffle sharding, static stability, safe changes, and dependency loops. |
| 24 | The website nobody could see inside (`slo`) |  | needs student read-through | Gemini (queued 2026-11-28) | What "working" means (SLIs, SLOs, error budgets), the four golden signals, alerting on symptoms, and storing metrics. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| M1 | A map of the world in squares (`tiles`) | Maps and places | needs student read-through | Gemini (queued 2026-11-28) | Tile pyramids, tile counts across zoom levels, pre-rendering compared with rendering on demand, vector tiles, and versioned map updates. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| M2 | Finding the nearest car (`nearby`) | Maps and places | awaiting Gemini review (queued 2026-11-28) |  | Cells and space-filling curves (geohash, quadtrees, S2, H3), a stream of location updates held in memory, and sharding by cell. |
| M3 | Across a continent in a millisecond (`routing`) | Maps and places | awaiting Gemini review (queued 2026-11-28) |  | Dijkstra and A*, contraction hierarchies, and customisable route planning: precomputing the network structure to re-weight roads quickly. |
| M4 | Ninety-nine phones in a handcart (`traffic`) | Maps and places | awaiting Gemini review (queued 2026-11-28) |  | Turning phone positions into road speeds, map matching, windowing, privacy and spoofing, and predicting arrival times. |
| M5 | When the world changes (`changes`) | Maps and places | awaiting Gemini review (queued 2026-11-28) |  | Change detection: observations against a reference map, independent evidence, triage by risk, human review tiers, and safe publishing and rollback. |
| D1 | Saying no politely (`limiter`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | Rate limits and load shedding: token buckets, sliding windows, shared counters, and where the limiter sits. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| D2 | Half a billion people, a few dozen engineers (`chat`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | A chat service: long-lived connections, delivery and read receipts, ordering in a conversation, message storage, presence and push. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| D3 | From crawl to suggestion (`search`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | A web crawler (frontier, politeness, duplicates), an inverted index, and suggestions as you type. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| D4 | Fourteen million people, two million tickets (`tickets`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | Selling scarce inventory: virtual waiting rooms, expiring holds, preventing double-selling, and mitigating bots. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| D5 | More data than the network can carry (`sensors`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | Pipelines for instruments and fleets: filter at the source, upload or ship the disks, resumable chunked uploads, tiered storage, and a catalogue. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| D6 | Every night, all of history again (`replay`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | Deterministic replay, a job scheduler with leases and retries, a million tasks on a shared cluster (Borg), preemptible capacity, versioned datasets, and comparing results. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| D7 | One update, 8.5 million screens (`rollout`) | Design studio | needs student read-through | Gemini (queued 2026-11-28) | Shipping software and data to a fleet: staged rollouts behind health gates, A/B partitions that fall back, signed updates (TUF and Uptane), deltas and offline devices, compatible versions, and watching fleet health. *Additions or scenario questions of 17 Nov 2026 have had the Gemini pass but no student read-through.* |
| P1 | Is the new model better? (`evals`) | Data and evaluation pipelines | awaiting Gemini review (queued 2026-11-28) |  | An evaluation pipeline that gates model releases, covering held-out and golden sets, slices, paired comparisons and statistical noise, data leakage between training and evaluation, and release gates from offline evaluation to shadow mode. |
| P2 | A million labels, and which are wrong (`labels`) | Data and evaluation pipelines | awaiting Gemini review (queued 2026-11-28) |  | A labelling platform: the label record, guidelines and their versions, overlap and agreement, gold questions and audits, model pre-labels, and active learning. |
| P3 | A dataset everyone builds on (`datasets`) | Data and evaluation pipelines | awaiting Gemini review (queued 2026-11-28) |  | A versioned dataset from many sources: conflation and stable IDs, immutable versions and deltas, pinned consumers, lineage, deletion, and incremental updates checked by full rebuilds. |
| P4 | The numbers that quietly went wrong (`validation`) | Data and evaluation pipelines | awaiting Gemini review (queued 2026-11-28) |  | Checking data before it is published: contracts and control totals, invariant and statistical checks, quarantine, write-audit-publish, and data SLIs. |
| P5 | Training and serving from the same facts (`features`) | Data and evaluation pipelines | awaiting Gemini review (queued 2026-11-28) |  | Feature stores: training and serving skew, point-in-time joins on availability time, offline and online stores, and logging against backfilling. |

## Philosophy <a id="philosophy"></a>

`courses/philosophy`, version 0.4 (beta, 2026-12-20). Philosophy: What was Plato's Gig? Outline v3 (27 Nov 2026) in project files philosophy/outline.md. All 25 trunk lessons and 17 branch lessons written 27 Nov 2026, with student read-throughs and a full fact check (PhilPapers 2020 shares verified). Photos for lessons 1 to 4 are parked in tools/pending-photos.json; lessons 5 on have none picked yet.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why did Athens kill Socrates? (`socrates`) |  | done |  | What philosophy is, the Socratic method, the Euthyphro dilemma and the examined life. |
| 2 | What if everything you see is shadows? (`cave`) |  | done |  | Plato's Forms, the cave, why Plato distrusted the senses, and the branches of philosophy. |
| 3 | Would you be good if no one could see you? (`gyges`) |  | done |  | The ring of Gyges, Thrasymachus, whether morality is just opinion, and the Republic's ideal city. |
| 4 | Can you practise being good? (`aristotle`) |  | done |  | Virtue as habit, the mean, a life going well, Confucius on the same bet, and valid against sound. |
| 5 | How little do you need to be happy? (`epicurus`) |  | done |  | Epicurus's garden, pleasure as the absence of pain, sorting desires, "death is nothing to us", and Lucretius's symmetry argument. |
| 6 | What is up to you? (`stoics`) |  | done |  | Diogenes the Cynic, the Stoic dichotomy of control, emotions as judgements, and Stoicism in modern therapy. |
| 7 | Can you think God into existence? (`god`) |  | done |  | The problem of evil, Augustine's free-will answer, and Anselm's ontological argument with Gaunilo's perfect island. |
| 8 | Can reason overrule scripture? (`faith`) |  | done |  | Al-Ghazali's fire and cotton, Ibn Rushd's reply that truth cannot contradict truth, and Aristotle's road into Latin Europe. |
| 9 | Who counts as fully human? (`valladolid`) |  | done |  | The Valladolid debate of 1550: Sepúlveda's use of Aristotle's "natural slaves", Las Casas's reply, and natural law. |
| 10 | How do you know you're not dreaming? (`descartes`) |  | done |  | The method of doubt, "I think, therefore I am", Ibn Sina's floating man, and the problem of how a mind moves a body. |
| 11 | Why obey anyone? (`hobbes`) |  | done |  | Hobbes's state of nature and social contract, the prisoner's dilemma, and Locke on consent and rebellion. |
| 12 | Could you have done otherwise? (`spinoza`) |  | done |  | Spinoza's God or Nature and his determinism, freedom as understanding, compatibilism, and what Libet's experiment does and does not show. |
| 13 | Are you the person you were at ten? (`locke`) |  | done |  | Personal identity: the ship of Theseus, Locke's memory theory, Reid's brave officer, Nagasena's chariot, Hume's bundle and Parfit's teletransporter. |
| 14 | Why do you expect the sun to rise tomorrow? (`hume`) |  | done |  | Hume's empiricism, the problem of induction, cause as habit, and the gap between is and ought. |
| 15 | Can you lie to a murderer at the door? (`kant`) |  | done |  | Duty, the categorical imperative, Kant's exchange with Constant about lying, and Kant's answer to Hume. |
| 16 | Would you obey God if he told you to kill your son? (`leap`) |  | done |  | Faith without proof: Pascal's wager and the many-gods objection, Kierkegaard's Abraham, the knight of faith, and anxiety. |
| 17 | Is it better to be Socrates dissatisfied than a pig satisfied? (`mill`) |  | done |  | Bentham's utilitarianism, Mill's higher pleasures, the harm principle, and Nozick's experience machine. |
| 18 | Who killed God? (`nietzsche`) |  | done |  | The death of God, nihilism, master and slave morality, eternal recurrence, the Übermensch, and how his sister's editing let the Nazis claim him. |
| 19 | Are you condemned to be free? (`sartre`) |  | done |  | Existence before essence, the student's dilemma, anguish, bad faith and the café waiter, and why existentialism is not nihilism. |
| 20 | Is a woman born or made? (`beauvoir`) |  | done |  | The Second Sex, the Other, freedom in a situation, and Sor Juana and Wollstonecraft before her. |
| 21 | Should we imagine Sisyphus happy? (`camus`) |  | done |  | The absurd, revolt, and the 1952 quarrel with Sartre. |
| 22 | What rules would you pick before you knew who you'd be? (`rawls`) |  | awaiting photos/images (no photos chosen yet) |  | The veil of ignorance, the difference principle, Harsanyi and Nozick. |
| 23 | Would you ruin your clothes to save a drowning child? (`singer`) |  | awaiting photos/images (no photos chosen yet) |  | Singer's drowning child, the trolley problem as Foot meant it, and effective altruism. |
| 24 | What is it like to be a bat? (`bat`) |  | done |  | Consciousness: Nagel's bat, the Chinese room, and whether a chatbot could feel pain. |
| 25 | What do philosophers do now? (`gadfly`) |  | done |  | Philosophy today, what is still argued over and what was abandoned, and your verdicts read back. |
| E1 | What happens if you stop forcing it? (`dao`) | Elsewhere | done |  | Laozi and Zhuangzi on acting without strain, beside the Stoics. |
| E2 | Who wrote the first rules for a fair debate? (`nyaya`) | Elsewhere | awaiting photos/images (no photos chosen yet) |  | The Nyāya rules of argument and the Cārvāka sceptics of ancient India. |
| E3 | How do you keep your footing on slippery earth? (`nahua`) | Elsewhere | done |  | The Nahua (Aztec) sages on a world always in motion, and how we know what they said. |
| E4 | Are you a person through other people? (`ubuntu`) | Elsewhere | done |  | Ubuntu ethics and its use in South Africa's Truth and Reconciliation Commission. |
| P1 | Is it better to be feared than loved? (`machiavelli`) | Power | done |  | The Prince, read in its setting. |
| P2 | Does the general will ever get it wrong? (`rousseau`) | Power | done |  | Rousseau's social contract and the general will. |
| P3 | Is philosophy supposed to change things? (`marx`) | Power | done |  | Alienation, and Marx's diagnosis set apart from his failed predictions. |
| P4 | Should you hear out the other side? (`speech`) | Power | done |  | Mill on free speech, tested on echo chambers, experts and epistemic injustice. |
| P5 | Can ordinary people do great evil? (`arendt`) | Power | done |  | Arendt at the Eichmann trial and the banality of evil. |
| K1 | How to lose an argument (`fallacies`) | Tools and puzzles | done |  | Common fallacies, charity and steelmanning. |
| K2 | Can Achilles catch the tortoise? (`zeno`) | Tools and puzzles | done |  | Zeno's paradoxes and what infinite sums settle. |
| K3 | When does a heap stop being a heap? (`heap`) | Tools and puzzles | done |  | The sorites paradox and vague words. |
| K4 | The three pages that broke knowledge (`gettier`) | Tools and puzzles | awaiting photos/images (no photos chosen yet) |  | Justified true belief and Gettier's 1963 counterexamples. |
| K5 | How does science know it's wrong? (`science`) | Tools and puzzles | done |  | Popper's falsification, the Vienna Circle, and Kuhn's paradigm shifts. |
| K6 | Can you have a private language? (`wittgenstein`) | Tools and puzzles | done |  | Wittgenstein, language games and the beetle in the box. |
| K7 | Why does some philosophy sound like gibberish? (`gibberish`) | Tools and puzzles | awaiting photos/images (no photos chosen yet) |  | The analytic and continental split, and Heidegger in plain words. |
| K8 | What do we owe people who don't exist yet? (`future`) | Tools and puzzles | awaiting photos/images (no photos chosen yet) |  | Parfit's non-identity problem and duties to future generations. |

## Fabric & Form <a id="textiles"></a>

`courses/textiles`, version 0.3 (beta, 2026-11-28). Fabric & Form. Rob's outline v2 (27 Nov 2026) in project files textiles/outline-v2-rob.md. All 27 trunk lessons and branches M, K, W and F written 27 Nov 2026 with student read-throughs and a full fact check. Two Aral Sea photos are parked in tools/pending-photos.json; other lessons have none picked yet. Its catalog description waits for Gemini (queued 2026-11-27).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why did Neanderthals make string? (`string`) |  | done |  | The four layers of any cloth (fibre, yarn, structure, finish), why twist holds fibres together, S and Z twist, and plying. |
| 2 | Why does wool itch and silk shine? (`fibres`) |  | done |  | Flax, wool, cotton and silk; plant against animal fibre; staple length, crimp and scales; preparing fibre; how each was domesticated. |
| 3 | How long did it take to spin a sail? (`spinning`) |  | done |  | Drafting, the spindle and the wheel, yarn count, and why spinning was the slowest step and mostly women's work. |
| 4 | Why do jeans hold their shape while T-shirts stretch? (`structure`) |  | done |  | Woven and knitted cloth: warp and weft, plain, twill and satin weaves, the four-shaft loom, and why loops stretch. |
| 5 | Why does color wash out? (`dye`) |  | done |  | Why most dyes fade, mordants and madder, indigo's vat chemistry, and printing with mordants and resists. |
| 6 | Why was purple reserved for emperors? (`purple`) |  | done |  | Tyrian purple and its cost, and sumptuary laws from Rome and Byzantium to Ming China, Edo Japan, the Ottomans and late medieval and Tudor England. |
| 7 | How long did China keep silk to itself? (`silk`) |  | done |  | Sericulture; silk as Han and Tang currency and tribute; why the secret and the single road are myths; Sogdian merchants; land and sea routes. |
| 8 | How did Han weavers store a pattern? (`pattern`) |  | done |  | Pattern shafts as physical stored instructions; the Laoguanshan pattern looms; figured silk; drawlooms and the drawboy. |
| 9 | Why are so many cloth words Arabic and Persian? (`words`) |  | awaiting Gemini review (queued 2026-11-27) |  | Cotton's spread across the Islamic world and the Mediterranean; tiraz workshops; Damascus, Mosul, Fustat and Bursa; Turkey red. |
| 10 | How did sheep pay for a war? (`wool`) |  | awaiting Gemini review (queued 2026-11-27) |  | The medieval wool trade from England to Flanders and Florence; export duties and Edward III's wool scheme; the Calais staple; guilds; fulling mills and the debate over a medieval industrial revolution. |
| 11 | How did the Inca run an empire on cloth? (`inca`) |  | awaiting Gemini review (queued 2026-11-27) |  | Cloth as Inca state wealth; fine cumbi and everyday awasqa; labour tribute and qullqa storehouses; ritual burning and military reward; the khipu; Paracas and Wari before the Inca; Spanish obrajes and cochineal. |
| 12 | Why did England ban Indian cotton? (`calico`) |  | awaiting Gemini review (queued 2026-11-27) |  | India's lead in fine spinning and fast printed cotton; Indian cloth as the currency of the spice trade; monsoon trade cycles; the East India Company; consumer demand and the industrious revolution; the Calico Acts of 1700 and 1721 and their loopholes. |
| 13 | Why did African buyers decide what Manchester made? (`africa`) |  | done |  | West Africa's own textile industries; cloth currencies; buyers who made Gujarati and Manchester producers match local patterns; cloth as the largest good traded for enslaved people; the Atlantic markets behind British cotton. |
| 14 | Why did a faster shuttle cause a yarn famine? (`bottleneck`) |  | awaiting Gemini review (queued 2026-11-27) |  | Kay's flying shuttle and the spinning bottleneck; Paul and Wyatt's failure; Hargreaves's jenny, Arkwright's water frame and Crompton's mule, linked by drafting; the spinners' attacks on jennies. |
| 15 | What was a factory day like? (`mill`) |  | awaiting Gemini review (queued 2026-11-27) |  | Water power before steam; Lombe's silk mill and Arkwright's Cromford; shifts and locked gates; women and children as the early workforce; the power loom and the handloom weavers; the Luddites; the factory clock. |
| 16 | Why did the machines come to Lancashire and not Bengal? (`why-britain`) |  | awaiting Gemini review (queued 2026-11-27) |  | Why Britain mechanised cotton first: Allen's high wages and cheap coal, Humphries and Schneider on spinners' earnings, Pomeranz on coal and colonies, Parthasarathi on Indian competition and the British state, Mokyr on useful knowledge. |
| 17 | How did a machine to clean cotton expand slavery? (`gin`) |  | awaiting Gemini review (queued 2026-11-27) |  | Upland cotton's sticky seeds and Whitney's saw gin; Indian Removal and the domestic slave trade; climate as the limit and slavery as the labour system; the debate on slavery and industrial capitalism. |
| 18 | How did a loom learn to read? (`jacquard`) |  | awaiting Gemini review (queued 2026-11-27) |  | The drawloom's limits; Jacquard's punched-card attachment (shown 1801, completed 1804 to 1805) and its predecessors; how a Jacquard head works; the Lyon silk weavers' revolts of 1831 and 1834; what Babbage, Lovelace and Hollerith took from the cards, and why the loom stored control but did not compute. |
| 19 | Why didn't cotton save the Confederacy? (`king-cotton`) |  | awaiting photos/images (1 photo parked in pending-photos.json) |  | King Cotton diplomacy; the glut of 1860 and full Liverpool warehouses; the informal Southern embargo and the Union blockade; the Lancashire cotton famine and relief; historians disagree on Lancashire opinion; the shift to Indian, Egyptian and Brazilian cotton. |
| 20 | How did a failed malaria cure end natural dyes? (`mauve`) |  | awaiting Gemini review (queued 2026-11-27) | Photos (1 photo parked in pending-photos.json) | Perkin's mauveine (1856) and coal-tar chemistry; the German dye industry; synthetic alizarin and the end of madder growing; the Bengal Indigo Revolt and BASF's synthetic indigo (1897); from dyes to Ehrlich's Salvarsan and Domagk's Prontosil. |
| 21 | Why did Gandhi spin every day? (`khadi`) |  | awaiting Gemini review (queued 2026-11-27) |  | Bombay's Indian-owned mills and the survival of handloom weaving; historians disagree on how far India was deindustrialised; tariffs and the cotton excise; swadeshi (1905); the foreign-cloth bonfires of 1921; khadi as politics in a country with its own mill industry. |
| 22 | How did a loom company become Toyota? (`toyoda`) |  | awaiting Gemini review (queued 2026-11-27) |  | Raw silk as Meiji Japan's export engine; the Tomioka silk mill (1872) and the young women who worked in Japan's mills; Osaka's cotton spinning; Japan overtaking Britain in cotton cloth exports in the 1930s; Sakichi Toyoda's automatic loom (1924), the 1929 sale of its patent rights to Platt Brothers, and how that money helped start Toyota. |
| 23 | Why did 40,000 people queue for stockings? (`synthetics`) |  | awaiting Gemini review (queued 2026-11-27) |  | Rayon (viscose) as regenerated cellulose; what a polymer is; Carothers and nylon at DuPont (1935, on sale 15 May 1940); nylon at war; polyester, acrylic and spandex; why synthetics are now about two thirds of the world's fibre and why that is not simply a loss. |
| 24 | When did clothes start coming in sizes? (`sizes`) |  | awaiting Gemini review (queued 2026-11-27) |  | Sewing by hand; the sewing machine (Howe 1846, Singer 1851) and hire purchase; ready-made clothing; men's sizes from tailors' systems and uniforms; women's sizes and the 1939 to 1940 USDA survey; garment districts, sweatshops and the Triangle Shirtwaist fire of 1911. |
| 25 | Why is a T-shirt cheaper than a sandwich? (`fast`) |  | awaiting Gemini review (queued 2026-12-02) |  | The travels of one T-shirt from Texas to China to Tanzania; trade quotas under the Multi Fibre Arrangement (1974 to 2004) and their end in 2005; Bangladesh's garment industry; fast fashion and short production cycles; Rana Plaza (2013); why sewing wages are a tiny part of a garment's price. |
| 26 | Who decides where cotton is grown, and where clothes go to die? (`resources`) |  | done |  | Soviet irrigation and the Aral Sea; forced labour in Uzbek and Xinjiang cotton and import bans; Bt cotton in India; US subsidies, Brazil's WTO case and the Cotton-4; colonial cotton schemes in Sudan and Mozambique; second-hand clothing exports; microfibres; telling solid environmental figures from myths. |
| 27 | What does the label in your shirt not say? (`label`) |  | awaiting Gemini review (queued 2026-11-27) |  | The whole course applied to three garments: a shirt from your own wardrobe, a 1930s rayon dress and a West African wax-print shirt, read layer by layer (fibre, yarn, structure, finish) and step by step along the supply chain; the burn test for fibres. |
| M1 | Why does wool shrink in a hot wash? (`shrink`) | Your wardrobe | awaiting Gemini review (queued 2026-11-27) |  | Felting shrinkage against relaxation shrinkage; how superwash wool is made; why some wool itches and some does not; fibre diameter, merino and cashmere. |
| M2 | Why does linen wrinkle and polyester spring back? (`wrinkle`) | Your wardrobe | awaiting Gemini review (queued 2026-11-27) |  | Crease recovery; hydrogen bonds in cellulose and how an iron resets them; durable-press cross-linking; the glass transition of polyester and heat-set pleats; why steam takes creases out of wool. |
| M3 | What makes down and fleece warm? (`warm`) | Your wardrobe | awaiting Gemini review (queued 2026-11-27) |  | Still air as the insulator; loft and the clo; down and fill power; polyester fleece; wind; why wet cotton is cold, and how wicking and wool's absorbed moisture help. |
| M4 | What does thread count measure? (`thread-count`) | Your wardrobe | done |  | Thread count as warp plus weft per square inch; why yarn fineness limits it; how counting plies inflates it; percale and sateen; fibre length; pile cloths such as towelling, velvet and corduroy. |
| M5 | How does stretch fabric spring back? (`stretch`) | Your wardrobe | awaiting photos/images (1 photo parked in pending-photos.json) |  | Stretch from knitted loops against stretch from elastic fibre; how elastane is built and who made it; how much goes into jeans and swimwear; why stretch wears out; why blends are hard to recycle. |
| M6 | How can a jacket be waterproof and breathable? (`rain`) | Your wardrobe | awaiting Gemini review (queued 2026-11-27) | Photos (1 photo parked in pending-photos.json) | Rubberised cloth from Macintosh (1823) and vulcanised rubber; gabardine and waxed cotton; water-repellent finishes and PFAS; coated nylon; Gore-Tex's microporous membrane (1976) and its limits; Stephanie Kwolek and Kevlar. |
| M7 | What does recycled polyester fix? (`recycled`) | Your wardrobe | awaiting Gemini review (queued 2026-11-27) |  | Polyester from bottles and what it does and does not save; shoddy and Prato's recycled wool; why shredded fibre needs new fibre; chemical recycling; why blends, elastane and sorting keep clothes from becoming clothes. |
| K1 | How is felt made without spinning or weaving? (`felt`) | Other structures | awaiting Gemini review (queued 2026-11-27) | Photos (1 photo parked in pending-photos.json) | How wool felts under heat, water, soap and rubbing; Pazyryk felts and the felt tents of the steppe; fulling woven wool, from feet to water mills and waulking; felt hats and mercury; needle felting and modern non-wovens. |
| K2 | Why did lace cost as much as silk? (`lace`) | Other structures | awaiting Gemini review (queued 2026-11-27) |  | Needle lace and bobbin lace and how each is made; the cross and twist of bobbin lace; why lace took so many hours; Venice, Flanders and Colbert's royal workshops; lace schools; Heathcoat's bobbinet machine and the Nottingham lace trade. |
| K3 | Why is the Bayeux Tapestry not a tapestry? (`bayeux`) | Other structures | done |  | Tapestry weaving against embroidery; how the Bayeux hanging was stitched, in what, by whom and for whom; stem stitch and laid and couched work; English embroidery as a luxury export; great woven tapestries of the later Middle Ages. |
| K4 | Who built the first knitting machine? (`stocking-frame`) | Other structures | done |  | Hand knitting of stockings in Tudor England; William Lee's stocking frame (1589 by tradition) and the bearded needle; how framework knitting spread to the East Midlands; Strutt's rib attachment; frame rents, cut-ups and the Luddites of 1811 to 1812. |
| W1 | How is kente woven? (`kente`) | Cloth traditions | awaiting Gemini review (queued 2026-11-27) |  | The West African narrow-strip loom and why cloth was woven in strips; Asante and Ewe kente, unravelled silk, pattern names and royal patterns; kente after independence; Yoruba adire indigo resist dyeing with starch paste and tying. |
| W2 | Why is Japanese indigo so deep? (`aizome`) | Cloth traditions | awaiting Gemini review (queued 2026-11-27) |  | Aizome: Japanese indigo from the knotweed plant, sukumo composting in Tokushima and the fermentation vat; deep shades from many dips; cotton and indigo in Edo Japan under sumptuary rules; the kimono cut from one bolt; boro patching and sashiko stitching. |
| W3 | How did Navajo weavers make the churro blanket? (`navajo`) | Cloth traditions | awaiting Gemini review (queued 2026-11-27) |  | Diné (Navajo) weaving on the upright loom; churro sheep and their wool; chief's blankets and unravelled bayeta; the Long Walk; trading posts, Germantown yarn and the turn from blankets to rugs; livestock reduction and the revival of the churro. |
| W4 | How is a Persian carpet knotted? (`carpets`) | Cloth traditions | awaiting Gemini review (queued 2026-11-27) |  | Knotted pile: how a knot is tied around warp threads and cut; symmetric and asymmetric knots; knot density as resolution and the hours it costs; the Pazyryk carpet; Safavid court workshops and the Ardabil carpet; nomadic, village and city rugs; child labour and labelling. |
| W5 | How did a Kashmir shawl give Paisley its name? (`paisley`) | Cloth traditions | awaiting Gemini review (queued 2026-11-27) |  | Pashm from Himalayan goats; Kashmir twill tapestry (kani) shawls and the hours in them; the buta motif; the shawl craze in Europe around 1800; imitations at Norwich, Edinburgh, Lyon and Paisley on drawlooms and Jacquard looms; the collapse of the Kashmir trade; pashmina and shahtoosh today. |
| F1 | When did clothes start to fit the body? (`cut`) | Fashion and form | awaiting Gemini review (queued 2026-12-02) | Photos (1 photo parked in pending-photos.json) | Draped and loom-shaped clothing (peplos, toga, sari, Andean tunics); the T-tunic with gores; the 14th century turn to fitted, cut and buttoned clothing; the pourpoint of Charles de Blois; tailors and Alcega's pattern book of 1580; how much cloth fit costs; the bias cut. |
| F2 | How did workwear twill become denim? (`denim`) | Fashion and form | awaiting Gemini review (queued 2026-11-27) | Photos (1 photo parked in pending-photos.json) | Jean and denim and the towns they are named after; warp-faced 3/1 twill with an indigo warp and white weft; ring dyeing and why denim fades; Jacob Davis, Levi Strauss and the 1873 rivet patent; from miners' overalls to a global uniform; stonewashing and sandblasting. |
| F3 | How did Dutch wax prints become West African fashion? (`wax-print`) | Fashion and form | awaiting Gemini review (queued 2026-11-27) |  | Javanese batik and wax resist; Dutch attempts to machine-print batik for Java and why they failed there; the crackle; how the cloth reached the Gold Coast; West African women traders who chose and named the designs; wax print today, Chinese copies and questions of authenticity. |
| F4 | Why did men give up silk for wool? (`suit`) | Fashion and form | awaiting Gemini review (queued 2026-11-27) |  | The silk and embroidery of 18th century men's court dress; Beau Brummell and the dark wool coat; why fulled wool suits tailoring; the French Revolution and plain dress; the Great Male Renunciation; the lounge suit and ready-made suits; quiet fit as a new kind of status. |
| F5 | What do skeletons say about corsets? (`corsets`) | Fashion and form | awaiting Gemini review (queued 2026-11-27) |  | Stays and corsets as engineered garments: panels, boning, busk, eyelets and lacing; how much corsets reduced the waist; the crinoline cage and its fire risk; what skeletons show about rib shape and health; the rib-removal myth; dress reform. |
| F6 | Why did the state set the length of a hem? (`utility`) | Fashion and form | awaiting Gemini review (queued 2026-11-27) |  | British clothes rationing from June 1941 and the coupon system; the Utility scheme and the CC41 mark; the austerity orders that limited pleats, pockets, buttons and trouser turn-ups; London designers' utility collections; Make Do and Mend; what rationing showed about cloth as a strategic resource. |
| F7 | Why do styles change at all? (`styles`) | Fashion and form | awaiting Gemini review (queued 2026-11-27) |  | Sumptuary laws; Veblen's conspicuous consumption, leisure and waste; Simmel's trickle-down theory of imitation and distinction; trickle-across and trickle-up (bubble-up) from youth and street styles; Laver's timeline; why fast turnover depends on cheap cloth. |

## Light in the sky <a id="sky-light"></a>

`courses/sky-light`, version 0.1 (beta, 2026-12-01). Bridge between Clouds and Astronomy (catalog/map.json). Outline, reviews and read-throughs in project files bridges/sky-light/. Seven photos parked for Rob's PC; the course icon is a split of the Clouds and Astronomy icons, a stand-in.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why is the sky blue? (`blue`) |  | awaiting Gemini review (queued 2026-12-01) |  | Scattering by air molecules, why blue scatters most, why the sky is not violet, and why clouds and haze are white. |
| 2 | Red sunsets and the green flash (`sunset`) |  | awaiting Gemini review (queued 2026-12-01) |  | The long path through the air at sunset, clouds lit after the Sun has gone, refraction near the horizon and mirages, the green flash, and why an eclipsed Moon turns red. |
| 3 | Why is a rainbow always opposite the Sun? (`rainbow`) |  | awaiting Gemini review (queued 2026-12-01) |  | Light turned back inside raindrops, why the bow is a 42° circle round the point opposite the Sun, the second bow and the dark band between, and why there are no rainbows at noon in summer. |
| 4 | Halos, sundogs and arcs (`halos`) |  | awaiting Gemini review (queued 2026-12-01) | Photos (1 photo parked in pending-photos.json) | How the shape and tilt of ice crystals decide which halos appear: sundogs from flat plates, the 46° halo and the arcs round the zenith and along the horizon, pillars, and halo against corona round the Moon. |
| 5 | Why stars twinkle and planets don’t (`twinkle`) |  | awaiting Gemini review (queued 2026-12-01) | Photos (no photos chosen yet) | How turbulent air focuses starlight into moving patches on the ground, why a planet’s disc steadies it, why low stars twinkle in colour, and why the air limits telescopes on the ground. |

## Plants into cloth <a id="plants-cloth"></a>

`courses/plants-cloth`, version 0.1 (beta, 2026-12-01). A bridge between Botany and Fabric & Form, written 1 Dec 2026 from the outline in bridges/plants-cloth/ (project files). Its catalog description waits for Gemini (queued 2026-12-01).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Fibers from a stem (`flax`) |  | done |  | The long fiber cells outside a flax stem's phloem, how retting frees them by rotting the soft tissue around them, and why linen is strong and hardly stretches. |
| 2 | A seed's hairs (`cotton`) |  | done |  | How a cotton fiber grows as one cell from the seed coat, pumped up by turgor and then walled with cellulose, and what sets its length and its twist. |
| 3 | One molecule, from linen to rayon (`cellulose`) |  | done |  | How plant cells spin cellulose chains into microfibrils, why cotton and wood differ, and why rayon remade from the same molecule is weaker, especially wet. |
| 4 | Colours a plant makes (`dye-plants`) |  | awaiting Gemini review (queued 2026-12-01) |  | Madder roots and indigo leaves: why a plant makes these molecules, how it keeps them harmless with a sugar attached, and how dyers set them free. |

## Kitchen Theory <a id="cooking"></a>

`courses/cooking`, version 0.4 (beta, 2026-12-13). Kitchen Theory. Outline v3 (7 Dec 2026) in project files cooking/outline.md: 29 trunk lessons and launch branches T, C and L. All 29 trunk lessons written 7 Dec 2026; 1 to 6 revised by Rob with Gemini; figures are drawn stills and live figures, with no photos planned for now.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why does restaurant food taste better than mine? (`taste`) |  | done |  | The five tastes, richness, chilli heat and aroma; the tongue map myth; what restaurant cooks add; tasting a dish to find what it lacks. |
| 2 | When should you salt? (`salt`) |  | done |  | Osmosis and diffusion, why thick food takes so much longer, salting early or late, the 1 percent anchor and weighing your own pinch. |
| 3 | Why does a squeeze of lemon fix a heavy dish? (`acid`) |  | done |  | The pH scale, the kitchen's acids, sourness against sweetness and richness, acid at the end to brighten or early to keep things firm, quick pickles. |
| 4 | Why do spices go into hot oil first, and which fat do you use? (`fat`) |  | done |  | Fat as a solvent for aroma, blooming whole and ground spices, fat as richness, choosing a fat by heat and then by flavour, garlic stored in oil. |
| 5 | Why do kombu and shiitake taste stronger together? (`umami`) |  | done |  | Glutamate and the nucleotides, synergy against simply adding more, everyday sources of umami, and MSG. |
| 6 | How do you rescue a dish that is too hot? (`chilli`) |  | done |  | Capsaicin and the heat receptor, mustard, wasabi and Sichuan pepper, why water does not cool chilli and milk does, rescuing a dish and adding heat in stages. |
| 7 | Why do some herbs go in at the start, and why is crushed garlic sharper? (`aroma`) |  | done |  | Volatile aroma and heat, woody and tender herbs, whole and ground spices, toasting, and the enzyme reaction that makes cut garlic and onion sharp. |
| 8 | Why does a thick piece take so much longer? (`heat`) |  | done |  | Conduction, convection and radiation, how fast water, steam, oil and air deliver heat, the square law for thickness and where it bends, and carry-over cooking. |
| 9 | Why does food stick, and how hot is hot? (`pans`) |  | done |  | Hobs and pan materials, conductivity against heat capacity, seasoning, why food sticks and when it releases, and two pan heats with their cues: skating water for searing, foaming butter for gentle cooking. |
| 10 | Why do my mushrooms go grey, and how do onions go brown? (`browning`) |  | done |  | Water as the pan's thermostat, the Maillard reaction and its dependence on temperature and pH, crowding, when to salt, the fond and deglazing, and browning onions faster. |
| 11 | Why does one tray roast and another steam? (`roasting`) |  | done |  | How an oven heats by air, radiation and the tray, tray colour and material, rack position, fans and air fryers, why a crowded tray steams, and cutting vegetables to finish together. |
| 12 | Why does rice come out wet one day and burnt the next? (`water`) |  | done |  | Boiling, simmering and the 100 °C ceiling, where the water in a pot goes, rice by absorption plus evaporation, reducing, and how a rice cooker knows the rice is done. |
| 13 | How do you build a soup, stew or curry? (`pot`) |  | done |  | Building a wet dish in layers: aromatics in fat, spices and pastes fried until the oil separates, deglazing, simmering with the lid on or off, adding each ingredient when it needs, and finishing off the heat. |
| 14 | Why won't my beans soften? (`beans`) |  | done |  | Seed coats and pectin, old beans and hard water, soaking in salted water, acid and calcium keeping beans firm, baking soda, cooking kidney beans safely, and aquafaba. |
| 15 | How does a pressure cooker cook chickpeas in 40 minutes? (`pressure`) |  | done |  | Boiling point and pressure, how much faster food cooks at 115 to 121 °C, what pressure suits and what it does not, altitude, and using a pressure cooker safely. |
| 16 | Why does a stir-fry need a hot wok and small batches? (`wok`) |  | done |  | Heat capacity and recovery, burner power at home and in a restaurant, the wok's shape and zones, wok hei, cooking in batches with everything ready, and frying in a wok. |
| 17 | Why do custards curdle? (`eggs`) |  | done |  | How heat sets egg proteins, the temperatures at which white and yolk set, time as well as temperature, custards and their curdling point, water baths and tempering, and eggs cooked safely. |
| 18 | Why does broccoli go grey and soft? (`vegetables`) |  | done |  | Cell walls and pectin, chlorophyll turning olive with heat and acid, blanching and shocking, calcium and acid keeping vegetables firm, and potatoes that hold their shape. |
| 19 | Why is my sauce lumpy, or thin? (`starch`) |  | done |  | Starch granules swelling in hot liquid, flour, cornflour and potato starch, roux and slurries, why lumps form, what thins a sauce, and risotto's starch. |
| 20 | Why is my tofu soggy, and why does crisp go soft? (`crisp`) |  | done |  | Crispness as a dry, glassy surface, water moving from a wet centre into a crisp crust, thin starch coats, what tofu is, why marinades barely get in, and what does flavour tofu. |
| 21 | Why does mayonnaise hold, and how do you bring a split sauce back? (`emulsions`) |  | done |  | Oil and water, emulsifiers in egg yolk, mustard and tahini, droplet size and pouring rate, rescuing a split sauce, vinaigrette and tahini sauce. |
| 22 | Why does paneer hold its shape when mozzarella melts? (`cheese`) |  | done |  | Casein and calcium, cheeses set by acid and by rennet, which cheeses melt, stretch or hold, smooth cheese sauces with starch or sodium citrate, and yogurt in a hot curry. |
| 23 | Can you make bread without kneading? (`bread`) |  | done |  | Yeast and fermentation, gluten from flour and water, time doing the work of kneading, hydration, tenderness in cakes and pastry, and baking soda and powder. |
| 24 | Can you make a set dessert in an hour? (`dessert`) |  | done |  | What sets a dessert and how long each takes: agar, starch, chocolate, eggs and slow-setting fat; agar setting at room temperature; and what sugar does to a set. |
| 25 | How do you get everything done at once? (`weeknight`) |  | done |  | The critical path, hands-on time against cooking time, starting the longest task first, mise en place, and flavour bases kept ready in the freezer. |
| 26 | How do you change a recipe and still have it work? (`adapt`) |  | done |  | Scaling a recipe up or down, what does not scale with the weights, substituting an ingredient by the job it does, the swaps that fail, and fixing a dish as it cooks. |
| 27 | How do you cook once and eat well all week? (`meal-prep`) |  | done |  | Cooking components instead of whole meals, what keeps in the fridge or freezer and what must be made fresh, cooling and storing cooked food safely, and assembling something new each day. |
| 28 | Why does day-old rice make better fried rice? (`leftovers`) |  | done |  | Starch firming as it cools, why bread stales fastest in the fridge, heat reversing staling, re-crisping in dry heat, reheating leftovers safely, rice and Bacillus cereus, and turning leftovers into new dishes. |
| 29 | Can you cook without a recipe? (`no-recipe`) |  | done |  | A framework for any savoury dish (fat, aromatics, main ingredients, liquid, seasoning and a finish), choosing a direction by cuisine, ratios worth remembering, planning the order, and tasting before serving. |
| T1 | Why isn't food fried in hot oil greasy? (`frying`) | Tools | done |  | Steam pushing outward against oil, oil temperature and recovery, where the oil in fried food comes from, light batters, shallow and deep frying, and oil fires. |
| T2 | Why is a sharp knife safer? (`knife`) | Tools | done |  | What makes an edge sharp, honing and sharpening, holding a knife and the food, and how the cut changes the taste of onion and garlic. |
| T3 | Why does the microwave heat unevenly? (`microwave`) | Tools | done |  | How microwaves heat water, how deep they reach, hot and cold spots, why frozen food thaws unevenly, standing time, what a microwave does well and badly, and its hazards. |
| T4 | Why does pounded curry paste taste different from blended? (`blender`) | Tools | done |  | Crushing against cutting, what a mortar, a blender and a food processor each do to plant cells, the order of pounding, heat and liquid in a blender, and choosing the tool for the job. |
| T5 | Is your oven the temperature it says? (`thermometer`) | Tools | done |  | How an oven thermostat cycles, checking an oven and finding its hot spots, instant-read, oven and infrared thermometers and their limits, calibrating a probe, and the temperatures worth knowing. |
| T6 | How do you look after cast iron and carbon steel? (`cast-iron`) | Tools | done |  | Seasoning as oil hardened into a coating, rust, washing, acid, how iron heats, carbon steel and enamelled iron, and restoring a rusty pan. |
| C1 | How does a Thai dish balance four tastes at once? (`thai`) | Cuisines as systems | done |  | Sour, sweet, salty and hot and where each comes from, how the tastes temper one another, a meal balanced across its dishes, and seasoning at the end. |
| C2 | Why do Indian recipes add spices three times? (`indian`) | Cuisines as systems | done |  | How heat and time change a spice, whole spices at the start, ground spices in the masala, a fresh finish, and the southern habit of tempering first. |
| C3 | How does Italian cooking do so much with so little? (`italian`) | Cuisines as systems | done |  | A dish built around one ingredient, what each of a few ingredients does, parmesan as a seasoning, finishing pasta in its sauce, and cooking from the store cupboard. |
| C4 | Why toast a dried chilli before soaking it? (`mexican`) | Cuisines as systems | done |  | Dried chillies and their flavours, toasting without burning, soaking, blending and frying a chilli sauce, and salsas raw and roasted. |
| C5 | Why does so much Japanese food start with dashi? (`japanese`) | Cuisines as systems | done |  | Dashi in place of water, first and second dashi, one base of dashi, soy and mirin at different strengths, the order of seasoning in a simmered dish, and the drop lid. |
| C6 | Why is there no fish in fish-fragrant aubergine? (`sichuan`) | Cuisines as systems | done |  | Sichuan's named compound flavours, numbing and hot, buying and toasting Sichuan pepper, doubanjiang and red oil, and dry-frying. |
| L1 | How do you keep the flavour with less salt? (`less-salt`) | Lighter | done |  | How quickly taste adapts to less salt, salt where the tongue meets it, umami, acid and aroma in place of salt, salt substitutes, and the salt already in the cupboard. |
| L2 | How do you make a sauce creamy without cream? (`creamy`) | Lighter | done |  | What makes a sauce feel creamy, cashew cream, beans and starch, blended vegetables and the gluey potato, yogurt and silken tofu. |
| L3 | How do you get crisp with less oil? (`less-oil`) | Lighter | done |  | What oil does in frying and what replaces it, drying first, a thin film of oil, contact heat, pre-browned crumbs, and using an air fryer well. |
| L4 | What does sugar do in a dessert besides sweeten? (`less-sugar`) | Lighter | done |  | Sugar as a holder of water, a tenderiser, a browner, a foam and freezing aid and a preservative; which desserts take a cut and which do not; and sweetness from fruit, aroma and warmth. |
| L5 | How do you build a filling bowl? (`protein-bowl`) | Lighter | done |  | What makes a meal filling, how much protein common foods bring, pairing legumes and grains, and a bowl built to last the afternoon. |
| L6 | How do you make takeaway at home, lighter? (`takeaway`) | Lighter | done |  | Why takeaway food is rich, keeping the oil that does a job, onions softened under a lid, fat put where it is tasted, the oven in place of the fryer, and a lighter curry and sweet and sour. |

## Rocks & Minerals <a id="rocks"></a>

`courses/rocks`, version 0.4 (beta, 2026-12-07). Rocks & Minerals. Outline v3 (7 Dec 2026) in project files rocks/outline-v3.md: 21 trunk lessons and branches S, P, N, M, G, O and H. Specimens are drawn (models/specimens); Rob is not photographing, so photos come from Commons when picked. Its catalog description waits for Gemini (queued 2026-12-08).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why is diamond hard and graphite soft? (`carbon`) |  | done |  | How atoms and chemical bonds determine a mineral's properties, the difference between minerals and rocks, and why a wet or fresh surface matters. |
| 2 | Why did the diamond cutter need a hammer? (`hard`) |  | done |  | Hardness and the Mohs scale, pocket scratch bands, telling a true scratch from a powder trail, and toughness: why jade survives blows that chip diamond. |
| 3 | Why does a calcite crystal show two of everything? (`calcite`) |  | done |  | Cleavage and fracture, counting cleavage directions, the flash of cleavage faces, double refraction, and why most field stones lack crystal faces. |
| 4 | Why is the Black Prince's Ruby not a ruby? (`colour`) |  | done |  | Why colour misleads in the field yet prizes gems, how trace atoms colour ruby, sapphire, emerald, and amethyst, plus streak and lustre. |
| 5 | Is it gold? (`gold`) |  | done |  | Heft and specific gravity, how streams and gold pans concentrate heavy minerals, telling gold from pyrite, chalcopyrite, and mica, and using a magnet. |
| 6 | How did Meissen make porcelain? (`feldspar`) |  | done |  | Feldspar as the crust's commonest mineral group, telling it from quartz by its flash, potassium feldspar and plagioclase, the two micas, weathering to clay, and how kaolin, quartz, and feldspar make porcelain. |
| 7 | Why does labradorite flash blue? (`labradorite`) |  | done |  | Colour from structure rather than from atoms: labradorite's thin layers, moonstone's sheen and opal's stacked spheres; and anorthosite, the rock of plagioclase, on Earth and on the Moon. |
| 8 | How can a rock be woven into cloth? (`fibre`) |  | done |  | The silica tetrahedron and the structures it builds, why each breaks as it does, the dark minerals by shape, garnet and tourmaline, and asbestos with its dust warning. |
| 9 | Why did Stone Age toolmakers want flint? (`flint`) |  | done |  | Quartz too fine to see: flint, chert, chalcedony, agate and jasper, their waxy lustre, shell fracture and glowing edges, why they knap well, where they form, and petrified wood. |
| 10 | How does a hollow rock fill with crystals? (`geode`) |  | done |  | Crystals growing into open space, why slow growth makes large crystals, Steno's constant angles, why one mineral grows as cubes or octahedra, geodes, and amethyst heated into citrine. |
| 11 | Why is copper named after an island? (`copper`) |  | done |  | Old ocean floor on land, copper ore from sea-floor hot springs, the green rocks and minerals of altered ocean crust, serpentine against jade, and malachite and azurite. |
| 12 | Where did Stonehenge's stones come from? (`texture`) |  | done |  | Texture before composition: three questions (interlocking crystals, cemented grains, or aligned flakes and bands) that place most rocks in one of three families, and how a rock is matched to the place it came from. |
| 13 | How did Egypt quarry granite with stone tools? (`granite`) |  | awaiting Gemini review (queued 2026-12-08) |  | Coarse igneous rocks: crystal size from cooling, colour from the share of dark minerals, granite to gabbro, porphyry, pegmatite and its gems, kitchen granites, and why dolerite beats granite under a hammer. |
| 14 | Why did pumice float across an ocean? (`lava`) |  | awaiting Gemini review (queued 2026-12-08) |  | Fine-grained and glassy volcanic rocks named honestly at group level, gas bubbles and why pumice floats, scoria, amygdules, tuff, obsidian traced to its volcano, and the magnet on basalt. |
| 15 | Why did city sidewalks come from one kind of stone? (`sandstone`) |  | awaiting Gemini review (queued 2026-12-08) |  | Sedimentary rocks by grain size (the Wentworth scale) and feel, sorting and rounding, sand's journey from greywacke and arkose to quartz sandstone, why some sandstones split into flagstones, shale and argillite, and conglomerate against breccia. |
| 16 | Why did one limestone refuse to fizz? (`limestone`) |  | awaiting Gemini review (queued 2026-12-08) |  | The fizz test with vinegar, limestone in its forms (fossil limestone, chalk, coquina, travertine, stromatolites), dolomite and dolostone, caves, fluorite and its glow, and coal and salt in brief. |
| 17 | How did slate roof the world? (`slate`) |  | awaiting Gemini review (queued 2026-12-08) |  | Foliation and how squeezing makes it; slate, phyllite, schist and gneiss told apart by sheen and grain; slate against shale; what colours slate; schists named by their minerals; gneiss against granite; and garnet as an abrasive. |
| 18 | Why did Michelangelo go to Carrara? (`marble`) |  | awaiting Gemini review (queued 2026-12-08) |  | Metamorphic rocks without foliation: marble, quartzite (which breaks through its grains), hornfels, greenstone and serpentinite; why sculptors want marble; and the trade names that mix them up. |
| 19 | How did a trail of boulders lead to diamonds? (`cobbles`) |  | awaiting Gemini review (queued 2026-12-08) |  | Why gravel holds stones from far away; glaciers and rivers as carriers and sorters; erratics, boulder trains and indicator minerals pointing back to their source; reading a cobble bed; and the things that are not rocks. |
| 20 | How did Verneuil fool the jewellers? (`fake`) |  | awaiting Gemini review (queued 2026-12-08) |  | Synthetic, imitation and treated stones; flame-grown ruby and how its curved growth lines give it away; diamond and its imitations told apart by heft, a heat tester and doubled edges; treatments from heated amethyst to dyed howlite; and what makes a stone valuable. |
| 21 | Why do old marble gravestones blur? (`graves`) |  | awaiting Gemini review (queued 2026-12-08) |  | How building stones weather and why (marble dissolving, faster in smoky air; sandstone flaking; granite and slate lasting); a cemetery as a rock collection to name from the path; the final tray; and how to write a label. |
| 101 | How did a shower of stones convince the scientists? (`chladni`) |  | awaiting Gemini review (queued 2026-12-08) |  | Chladni's argument and the L'Aigle fall of 1803; stony, iron and stony-iron meteorites; fusion crust, thumbprints, metal flecks and chondrules; and the Widmanstätten pattern. |
| 102 | Meteorite or meteorwrong? (`meteorwrong`) |  | awaiting Gemini review (queued 2026-12-08) |  | How a meteorite hunter checks a candidate: heft, the magnet, streak and a look inside; the usual impostors (slag, iron concretions, magnetite and basalt); moissanite, a mineral first found in a meteorite crater; and what to do with a stone that might be from space. |
| 201 | Why are there Canadian stones on Seattle beaches? (`canadian-stones`) |  | awaiting Gemini review (queued 2026-12-08) |  | How the Puget lobe of the ice sheet carried stones from British Columbia into the Puget Lowland; Four Mile Rock, Wedgwood Rock and Big Rock; where the other stones on a Puget Sound beach come from; and how to sort a beach by source. |
| 202 | What are the Cascade volcanoes made of? (`cascades`) |  | awaiting Gemini review (queued 2026-12-08) |  | The ash of Mount St. Helens in 1980; andesite and dacite as the Cascades' main rocks, with basalt from smaller vents; pumice and tuff; and how to tell a lahar deposit from glacial till. |
| 203 | How did a forest end up under lava? (`vantage`) |  | awaiting Gemini review (queued 2026-12-08) |  | The petrified logs at Vantage and Washington's state gem; the Columbia River basalts and how to read a flow in a road cut; and how to recognise petrified wood in the hand. |
| 204 | Why is a mountain near Bellingham made of olivine? (`twin-sisters`) |  | awaiting Gemini review (queued 2026-12-08) |  | The Twin Sisters dunite, a slab of the Earth's mantle on the surface; why olivine weathers orange; serpentinite as mantle rock that met water; and how to recognise both in the Nooksack's gravel. |
| 205 | Where do the agates on Washington beaches come from? (`agates`) |  | awaiting Gemini review (queued 2026-12-08) |  | Thundereggs, Oregon's state rock; how agate fills holes in lava and ash; why agates turn up on Puget Sound and Pacific beaches; and how to hunt them with the low sun and tell them from beach glass. |
| 206 | What is the Capitol in Olympia made of? (`stone-walk`) |  | awaiting Gemini review (queued 2026-12-08) |  | Washington's three building sandstones, Wilkeson, Tenino and Chuckanut, and Index granite; how Seattle rebuilt in stone and brick after the fire of 1889; and how to name the stones of a city street, from local sandstone to imported marble, limestone and terra cotta. |
| 207 | Why is the beach at Ruston black and glassy? (`ruston`) |  | awaiting Gemini review (queued 2026-12-08) |  | The Asarco smelter at Ruston and its slag; what slag is and how a furnace makes it; the smelter's plume of arsenic and lead; and how to recognise slag and keep away from it. |
| 208 | Where may you collect rocks in Washington? (`wa-collecting`) |  | awaiting Gemini review (queued 2026-12-08) |  | Why a stone belongs to the owner of the land it lies on, from the Willamette meteorite case; who manages the land in Washington and what each allows; tidelands and beaches; and how to collect without harm. |
| 301 | What are the cabbage heads in Saratoga's limestone? (`sea-gardens`) |  | awaiting Gemini review (queued 2026-12-08) |  | The stromatolites of Lester Park and the Petrified Sea Gardens near Saratoga Springs; how James Hall named them and Winifred Goldring showed what built them; how microbial mats build layered domes; and how to recognise stromatolites and the limestone and dolostone around them. |
| 302 | Why do Saratoga's springs fizz? (`springs`) |  | awaiting Gemini review (queued 2026-12-08) |  | Saratoga's carbonated springs and the companies that pumped them dry; how salty, gas-charged water rises along a fault and loses its gas; tufa and travertine, the rock the springs build; and how to recognise them. |
| 303 | What is the Helderberg escarpment made of? (`helderbergs`) |  | awaiting Gemini review (queued 2026-12-08) |  | The Devonian limestones of the Helderberg escarpment at Thacher Park and their fossils; how slightly acid water dissolves limestone into caves, sinkholes and disappearing streams, from Hailes Cave to Howe Caverns; and how to read a fossil limestone in the hand. |
| 304 | Why is Albany built on clay and sand? (`lake-albany`) |  | awaiting Gemini review (queued 2026-12-08) |  | Glacial Lake Albany and its varved clays, counted year by year; the sand of the Mohawk's delta blown into the dunes of the Albany Pine Bush; the brickyards of the Hudson; and the erratics the ice left across the Capital District. |
| 305 | Why are Granville's roofs red, green and purple? (`slate-valley`) |  | awaiting Gemini review (queued 2026-12-08) |  | The coloured roofing slates of the Slate Valley on the New York and Vermont line: how oxygen on the old sea floor set each colour, why some slates fade on a roof and others do not, how the slates were made by Welsh and later immigrant quarrymen, and why the Taconic slates lie on younger rock. |
| 306 | Why are Herkimer diamonds so clear? (`herkimer`) |  | awaiting Gemini review (queued 2026-12-08) |  | The double-pointed quartz crystals of the Mohawk valley: how they grew loose and slowly in cavities of the Cambrian Little Falls dolostone long after the rock formed, what their specks of tar and moving bubbles record, how to tell them from diamond, glass and cubic zirconia, and how a fee dig works. |
| 307 | How did a mountain of garnet become sandpaper? (`gore`) |  | awaiting Gemini review (queued 2026-12-08) |  | Henry Hudson Barton and the garnet mine on Gore Mountain; why its garnets grew so large, deep in an old mountain belt; the black hornblende rims and the parting that makes crushed garnet cut; and the anorthosite and labradorite of the High Peaks. |
| 308 | Where may you collect rocks in New York? (`ny-collecting`) |  | awaiting Gemini review (queued 2026-12-08) |  | How New York's state survey of 1836 gathered the state's rocks into what became the State Museum; who manages the land in New York and what each allows, from state parks and the Forest Preserve to road cuts, streams and fee-dig mines; and how to collect without harm. |
| 401 | Why do crystals come in so few shapes? (`symmetry`) |  | awaiting Gemini review (queued 2026-12-08) |  | Symmetry as the repeat of a crystal's pattern; why a repeating pattern can turn only by a half, third, quarter or sixth of a turn; the seven crystal systems with a mineral for each; how a crystal's symmetry helps name it; and the quasicrystals that broke the rule. |
| 402 | How did X-rays photograph a crystal's atoms? (`laue`) |  | awaiting Gemini review (queued 2026-12-08) |  | Von Laue's 1912 experiment that showed X-rays are waves and crystals are regular lattices; the Braggs' rule for reflection from layers of atoms and the first crystal structures, salt and diamond; and X-ray diffraction as the way minerals are identified today, even on Mars. |
| 403 | What does a rock look like sliced thinner than paper? (`thin-sections`) |  | awaiting Gemini review (queued 2026-12-08) |  | How Henry Clifton Sorby ground rocks thin enough to see through and looked at them in polarised light; what a thin section shows of a granite, a sandstone and a schist; the fluid bubbles that record how hot a crystal grew; and Sorby's same method turned on steel. |
| 404 | Why does polarised light make crystals glow? (`polarised`) |  | awaiting Gemini review (queued 2026-12-08) |  | Malus's discovery of polarisation by reflection in 1808; what a polariser does and why crossed polarisers go black; how a doubly refracting crystal between them lets light through except at four positions a turn; why cubic minerals and glass stay dark; and where the bright colours come from. |
| 501 | Why does a well-cut diamond sparkle? (`cut-stone`) |  | awaiting Gemini review (queued 2026-12-08) |  | Marcel Tolkowsky's 1919 calculation of the round brilliant; refraction, the critical angle and total internal reflection; why diamond's high refractive index makes it forgiving to cut and glass is not; dispersion and fire; and how a stone's brightness, fire and sparkle are told apart. |
| 502 | How do diamonds reach the surface? (`kimberlite`) |  | awaiting Gemini review (queued 2026-12-08) |  | The Eureka diamond and the Kimberley rush; diamonds forming more than 150 km down under the old cores of continents; kimberlite, the fast, gassy magma that carries them up in pipes; why speed matters; and diamonds as samples of the deep Earth, from the Cullinan to a speck of water-bearing ringwoodite. |
| 503 | Can a gem be grown by an animal? (`organic-gems`) |  | awaiting Gemini review (queued 2026-12-08) |  | Pearls from natural to cultured, and the necklace that bought a Fifth Avenue mansion; why nacre shimmers; amber as fossil resin; jet and Victorian mourning; precious coral; and how each is told from its plastic and glass imitations without harming it. |
| 504 | How are gems graded? (`grading`) |  | awaiting Gemini review (queued 2026-12-08) |  | How the 4Cs and the D-to-Z colour scale gave diamonds a common language; colour, clarity, cut and carat weight, and why price climbs faster than size; how coloured stones are judged differently; and how grading labs tell natural, laboratory-grown and treated stones apart. |
| 601 | When is a rock an ore? (`cut-off`) |  | awaiting Gemini review (queued 2026-12-08) |  | Daniel Jackling's bet that low-grade copper could be mined at a profit, and the pit at Bingham Canyon; grade, cost and price, and the cut-off grade that divides ore from waste; why ore is an economic word, not a kind of rock; and what a mine leaves behind. |
| 602 | What did a Renaissance mine look like? (`agricola`) |  | awaiting Gemini review (queued 2026-12-08) |  | Georgius Agricola, a town doctor in the silver boom town of Joachimsthal, and his De re metallica of 1556; how sixteenth-century miners found veins, drained and aired their shafts and smelted their ore; the coin that named the dollar; and the miners' lung disease that turned out to be lung cancer from radon. |
| 603 | Why did the Bronze Age need tin? (`tin`) |  | awaiting Gemini review (queued 2026-12-08) |  | The Uluburun shipwreck and its ten tonnes of copper and one of tin; why bronze is copper with about a tenth tin; cassiterite, the heavy black ore of tin, and why it gathers in stream gravels below granite; tin streaming in Cornwall; and how the chemistry of ingots traces a Bronze Age trade across thousands of kilometres. |
| 604 | Where does iron ore come from? (`banded-iron`) |  | awaiting Gemini review (queued 2026-12-08) |  | Lang Hancock's flight down a red gorge in 1952 and the ban on exporting iron ore; banded iron formations, laid down on the sea floor between about 2.8 and 1.8 billion years ago; how oxygen from early life rusted the iron out of the sea; the Great Oxidation; rich hematite ore and Minnesota's taconite; and tiger iron in the rock shop. |
| 605 | Where will lithium come from? (`lithium`) |  | awaiting Gemini review (queued 2026-12-08) |  | Arfwedson's analysis of petalite in 1817 and the naming of lithium; pegmatites, the last watery melt of a granite, and the rare elements they gather; spodumene and lepidolite; lithium from hard rock, desert brines and clay; the rare earths, named from a Swedish quarry at Ytterby, and the magnets made from them; and why both are mined in so few places. |
| 701 | How do you start a collection? (`collection`) |  | awaiting Gemini review (queued 2026-12-08) |  | James Smithson, the chemist whose fortune founded the Smithsonian, and the fire that destroyed his minerals and notes; why a collection is the stones and their records together; numbering each stone and keeping a catalogue, with a copy kept elsewhere; choosing what to keep and how big; and trays, boxes and ways to arrange a collection. |
| 702 | How do you clean a specimen? (`cleaning`) |  | awaiting Gemini review (queued 2026-12-08) |  | Byne's disease, the white bloom on shells and calcite in old oak cabinets, blamed on bacteria in 1899 and traced to acid fumes from the wood; cleaning with water, soap and soft brushes; which stones water, heat, vinegar or vibration will harm; using vinegar to free quartz from calcite; and storing specimens away from damp, sunlight and acid fumes, with pyrite decay as a warning. |

## Xs and Os <a id="football"></a>

`courses/football`, version 0.6 (beta, 2026-12-20). Xs and Os. Rob's outline v2 (19 Dec 2026) in project files football/outline.md: 36 trunk lessons and launch branches P (greats before 1970), G (great plays) and L (Seattle). Play diagrams in the broadcast-turf style Rob chose (football/diagram-styles/b-broadcast-turf.png), drawn by models/playboard.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | The game that almost bored itself to death (`downs`) |  | awaiting Gemini review (queued 2026-12-21) | Fact check | The block games of 1880 and 1881, Walter Camp's downs, the kicker's era of scoring, and why early teams punted on early downs. |
| 2 | Human battering rams (`wedge`) |  | awaiting Gemini review (queued 2026-12-21) | Fact check | The flying wedge and the mass plays that replaced it, the deaths of 1905 and 1909, Roosevelt's White House meeting, and the rules of 1906 and 1910 that put seven men on the line. |
| 3 | A summer on the beach at Cedar Point (`pass`) |  | awaiting Gemini review (queued 2026-12-21) | Fact check | Why the early forward pass was a gamble, who may catch a pass and why, Dorais and Rockne's summer of practice, and Notre Dame's win at West Point in 1913. |
| 4 | What makes a formation legal? (`formation`) |  | awaiting Gemini review (queued 2026-12-20) |  | Seven on the line, eligible receivers, the positions, personnel groups and defensive packages, and reading Xs and Os. |
| 5 | Why does an offense count the defenders in the box? (`gaps`) |  | awaiting Gemini review (queued 2026-12-20) |  | Gaps and techniques, the box, and numbers, leverage and space in the run game. |
| 6 | Why do receivers run past the first-down marker? (`routes`) |  | awaiting Gemini review (queued 2026-12-20) |  | The route tree, the quarterback's drop and timing, stretching a defender, and how long protection holds. |
| 7 | How does a defense wall off every gap? (`fronts`) |  | awaiting Gemini review (queued 2026-12-20) |  | Even and odd fronts, one-gap and two-gap play, and the run fits: force, spill and alley. |
| 8 | What is Cover 2, and how does coverage hide space? (`shells`) |  | awaiting Gemini review (queued 2026-12-20) |  | Man and zone, Cover 0 to 4, one-high and two-high shells, and cornerback leverage. |
| 9 | Why was a field goal once worth more than a touchdown? (`kick`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | How scoring values changed, the drop kick, and the punt as a weapon. |
| 10 | How did Carlisle beat the big schools? (`wing`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Pop Warner's single wing, Jim Thorpe, and deception in the backfield. |
| 11 | How did defenses build a wall against the single wing? (`seven`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The 7-diamond, the 6-2 and the 5-3, and two-way players like Nagurski. |
| 12 | How did a college game become a professional league? (`pros`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Heffelfinger, the Canton founding, Red Grange, the 1933 rules, and the color ban. |
| 13 | How did the Bears win a championship 73 to 0? (`motion`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The modern T formation, the man in motion, and the quarterback at the center of the offense. |
| 14 | Why leave a defender unblocked on purpose? (`option`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The split T, the option read, the veer and the wishbone's triple option. |
| 15 | How did the Giants build the modern 4-3? (`fourthree`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Paul Brown's passing, reintegration in 1946, the umbrella defense and the middle linebacker. |
| 16 | Why could everyone see the Packers sweep coming? (`sweep`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Lombardi's power sweep, running to daylight, Jim Brown and Gale Sayers, and the I formation. |
| 17 | Why is the 1958 championship called the greatest game? (`tv`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Unitas and Berry, television, the AFL's passing game and Super Bowl III. |
| 18 | Why did kickers start kicking sideways? (`toe`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Straight-on and soccer-style kicking, the goalposts' move in 1974, and Groza, Gogolak and Blanda. |
| 19 | How did 1970s defenses choke the game down? (`seventies`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Landry's Flex, the Steel Curtain's Cover 2, Deacon Jones and the pass rush, and the nickel back. |
| 20 | Why did teams take a lineman off the field? (`threefour`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The 3-4 front, the nose tackle, and the disguised fourth rusher. |
| 21 | What changed when defenders had to let receivers run? (`rules78`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The 1978 contact and blocking rules, narrower hash marks, and the passing boom in the numbers. |
| 22 | Why did the Chargers call their passes by number? (`coryell`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Air Coryell, the numbered route tree, vertical stretches and the receiving tight end. |
| 23 | How did short passes become a running game? (`westcoast`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Bill Walsh's West Coast offense: short timed throws, reads tied to the drop, yards after the catch and the scripted start. |
| 24 | How did Lawrence Taylor and the 46 break pass protection? (`rush`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The edge rusher and the left tackle, Buddy Ryan's 46 front, counting rushers, and the hot receiver. |
| 25 | Why would a defensive lineman drop into coverage? (`zoneblitz`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Dick LeBeau's zone blitz: five rushers, three deep and three under, the lineman in the hot lane, and simulated pressure. |
| 26 | What if the receivers choose their routes after the snap? (`shoot`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The run and shoot, option routes read by receiver and quarterback together, and the Air Raid's Mesh and Four Verticals. |
| 27 | Why did a middle linebacker run 20 yards downfield? (`tampa`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Cover 2's open middle, the Tampa 2 and its four-man rush, and attacking the corner with Smash. |
| 28 | Why did the option come back in the shotgun? (`read`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The zone read: the unblocked backside end, the quarterback as the extra blocker, spread formations emptying the box, and the scrape exchange. |
| 29 | How does a run play work without a fixed hole? (`zone`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Zone blocking against gap blocking, the wide zone's aiming point and one cut, play-action bootlegs, and pre-snap motion. |
| 30 | How can one play be a run and a pass? (`rpo`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The run-pass option: the conflict defender, reading him after the snap, and the downfield blocking rule that limits it. |
| 31 | How did defenses stop choosing between man and zone? (`match`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Pattern-match coverage: numbering receivers, Cover 3 match, Quarters and its safeties' read, and Cover 6 against trips. |
| 32 | Why are modern defenses inviting teams to run? (`fangio`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | The two-high shell and the light box: giving up short runs to stop long passes, nickel as the base defense, the Tite front, creepers and the rotation after the snap. |
| 33 | What happens in the forty seconds before the snap? (`chess`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Who calls the play and how it reaches the field, from messenger guards to helmet radios; audibles, hard counts and disguise at the line; tendencies, self-scouting and stolen signals. |
| 34 | Why does the kickoff look so different now? (`kickoff`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Coverage lanes and return walls, how injuries and touchbacks emptied the kickoff, the 2024 kickoff from the XFL, onside kicks, and punt protection. |
| 35 | Why do coaches go for it on fourth down now? (`fourth`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Expected points from Carter and Machol to the play-by-play era, the choice between going for it, kicking and punting, win probability late in games, and two-point tries. |
| 36 | Can you call both sides of the ball? (`filmroom`) |  | awaiting Gemini review (queued 2026-12-20) | Fact check | Reading a snap from personnel and formation to the front, the shell and the key, across six plays from the course: the sweep, the veer, the fire zone, Smash, the RPO and Quarters. |
| P1 | Who could do everything on a football field? (`allrounders`) | Greats before 1970 | awaiting Gemini review (queued 2026-12-20) | Fact check | Jim Thorpe, Ernie Nevers and Sammy Baugh: running, passing, kicking and defending in the years when players went both ways. |
| P2 | What made the great runners hard to bring down? (`runners`) | Greats before 1970 | awaiting Gemini review (queued 2026-12-20) | Fact check | Steve Van Buren, Joe Perry, Hugh McElhenny, Ollie Matson and Lenny Moore: the backs who carried the NFL between Grange and Jim Brown. |
| P3 | How did the first great receivers get open? (`receivers`) | Greats before 1970 | awaiting Gemini review (queued 2026-12-20) | Fact check | Don Hutson, Tom Fears, Elroy Hirsch and Raymond Berry: deception, volume, the deep ball and practiced moves. |
| P4 | Who were the best players nobody watched? (`trenches`) | Greats before 1970 | awaiting Gemini review (queued 2026-12-20) | Fact check | Chuck Bednarik, the last sixty-minute man, Jim Parker and the pass block, and Forrest Gregg at right tackle. |
| P5 | Who were the defenders offenses planned around? (`defenders`) | Greats before 1970 | awaiting Gemini review (queued 2026-12-20) | Fact check | Gino Marchetti's pass rush, Larry Wilson and the safety blitz, Dick Butkus in the middle and Willie Wood's Super Bowl interception. |
| P6 | Who broke football's color line? (`pioneers`) | Greats before 1970 | awaiting Gemini review (queued 2026-12-20) | Fact check | Black players before and after the ban of 1934 to 1945: Follis, Pollard and Slater, Kenny Washington's long road to the Rams, and the fight over the quarterback position. |
| G1 | What really happened on the Immaculate Reception? (`immaculate`) | Great plays | awaiting Gemini review (queued 2026-12-20) | Fact check | Pittsburgh against Oakland, December 23, 1972: the scramble, the collision, the rule on deflected passes, and a call made by telephone. |
| G2 | How did a fumble change the rule book? (`holyroller`) | Great plays | awaiting Gemini review (queued 2026-12-20) | Fact check | The Holy Roller of September 1978, the officials' ruling, the fumble rule of 1979, and the Miracle at the Meadowlands that made the kneel-down routine. |
| G3 | Was the Music City Miracle a lateral? (`musiccity`) | Great plays | awaiting Gemini review (queued 2026-12-20) | Fact check | Tennessee against Buffalo, January 8, 2000: the Home Run Throwback, the rule on backward passes, and the replay review that let it stand. |
| G4 | How did the Helmet Catch happen? (`helmet`) | Great plays | awaiting Gemini review (queued 2026-12-20) | Fact check | Manning to Tyree in Super Bowl XLII: an 18 and 0 team, a broken pocket, a special-teams receiver, and the drive that ended a perfect season. |
| G5 | Why would a quarterback catch a pass in the Super Bowl? (`phillyspecial`) | Great plays | awaiting Gemini review (queued 2026-12-20) | Fact check | The Philly Special in Super Bowl LII: a backup quarterback, a fourth-down call, a trick play borrowed from other teams, and why it worked on that snap. |
| G6 | How did a last-second pass go all the way? (`minneapolis`) | Great plays | awaiting Gemini review (queued 2026-12-20) | Fact check | The Minneapolis Miracle, January 14, 2018: what each side needed with ten seconds left, the sideline throw, and the missed tackle that decided it. |
| L1 | How did the Legion of Boom play Cover 3? (`legion`) | Seattle | awaiting Gemini review (queued 2026-12-20) | Fact check | Pete Carroll's Seattle defense of 2011 to 2018: one deep safety, tall corners with the step-kick press, and the seam alert that answered Four Verticals. |
| L2 | Why did a run make the ground shake? (`beastquake`) | Seattle | awaiting Gemini review (queued 2026-12-20) | Fact check | Marshawn Lynch's 67-yard run against New Orleans on January 8, 2011: 17 Power, nine missed tackles, the seismometer across the street, and the crowd noise that shapes visiting offenses. |
| L3 | Why throw from the 1-yard line? (`xlix`) | Seattle | awaiting Gemini review (queued 2026-12-20) | Fact check | Second and goal in Super Bowl XLIX, February 1, 2015, from both sides: Seattle's clock and personnel reasoning, the stacked receivers, Browner's jam and Butler's break. |
| L4 | How did Washington win a national title? (`donjames`) | Seattle | awaiting Gemini review (queued 2026-12-20) | Fact check | Don James's Washington Huskies, from Kent State to the 1991 title: an organized program, Jim Lambright's 46 front and Steve Emtman, a split championship and a resignation in protest. |

## Clocks in living things <a id="clocks"></a>

`courses/clocks`, version 0.1 (beta, 2026-12-01). A bridge between Botany and Geology (catalog/map.json, bridge clocks). Outline and reviews in project files bridges/clocks/. Its catalog description waits for Gemini (queued 2026-12-01).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | The trees on the San Andreas (`fault-trees`) |  | awaiting Gemini review (queued 2026-12-01) | Photos (1 photo parked in pending-photos.json) | How a tree that survives an earthquake records it, and how trees on the fault at Wrightwood dated an earthquake to the winter of 1812. |
| 2 | The cedars that died in one winter (`ghost-cedars`) |  | awaiting Gemini review (queued 2026-12-01) | Photos (1 photo parked in pending-photos.json) | Reading the year and season of a tree’s death from its last ring, and how drowned cedars date the 1700 Cascadia earthquake. |
| 3 | Trees the ice ran over (`overridden`) |  | awaiting Gemini review (queued 2026-12-01) |  | Dating glacier advances from the trees the ice killed, and retreats from the oldest trees on the moraines it left. |
| 4 | When a living clock is wrong (`wrong-clock`) |  | awaiting Gemini review (queued 2026-12-01) |  | Missing rings, lost outer wood, the wait before seedlings, lichens above the trees, and how a date is checked against other clocks. |

## Shores that move <a id="shores"></a>

`courses/shores`, version 0.1 (beta, 2026-12-01). Shores that move, a bridge between Geology and Ecology (Rob chose it 2026-12-01). Outline, outline review and fact notes in project files bridges/shores/. All four lessons written 1 Dec 2026; three photos parked in tools/pending-photos.json. Its catalog description waits for Gemini (queued 2026-12-01).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Why the bands sit where they do (`bands`) |  | awaiting Gemini review (queued 2026-12-01) |  | The upper and lower edges of barnacles, mussels and kelp, and why they make a ruler for sea level. |
| 2 | A shore lifted overnight (`lifted`) |  | awaiting Gemini review (queued 2026-12-01) |  | What happens to the life of a shore raised by an earthquake, and why a small lift heals in a few years and a large one does not. |
| 3 | A marsh that sank (`sunk`) |  | awaiting Gemini review (queued 2026-12-01) |  | Salt water over a drowned meadow: how a sunken marsh turns to tideflat and builds back up. |
| 4 | A shore that will move again (`next`) |  | awaiting Gemini review (queued 2026-12-01) |  | What Washington's outer coast should expect from the next Cascadia earthquake, read from the last one. |

## The sky at 2000 mm <a id="big-zoom"></a>

`courses/big-zoom`, version 0.1 (beta, 2026-12-01). The sky at 2000 mm, the bridge between Out of Auto (photography) and Astronomy. Outline, review and fact check in project files bridges/big-zoom/. All four lessons written 1 Dec 2026; seven photos parked in tools/pending-photos.json. Its catalog description waits for Gemini (queued 2026-12-01).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Photographing the Moon (`moon`) |  | done |  | Exposing for a sunlit Moon, the terminator where craters show best, Galileo’s mountains, and why a full Moon looks flat. |
| 2 | The Moon on the horizon (`horizon`) |  | awaiting photos/images (1 photo parked in pending-photos.json) |  | Why the rising Moon looks huge to the eye but not to the camera, what the air does to a low Moon, and the change in size a camera can measure. |
| 3 | Star trails and the turning Earth (`trails`) |  | done |  | How far a star's image moves in one exposure, why stars streak in long ones, stacking short frames into trails, and the pole star that stays still. |
| 4 | Four moons in the viewfinder (`jupiter`) |  | awaiting Gemini review (queued 2026-12-01) |  | Finding Jupiter and its moons as Galileo did, exposing for the disc and for the moons, seeing them move from night to night, and weighing Jupiter by them. |

## From rock to soil <a id="rock-soil"></a>

`courses/rock-soil`, version 0.1 (beta, 2026-12-01). From rock to soil, the bridge between Geology and Dirt. Outline, reviews, read-through and fact check in /mnt/project-files/bridges/rock-soil/. All four lessons drafted 2026-12-01; eight photos parked in tools/pending-photos.json. Its catalog description waits for Gemini (queued 2026-12-01).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | How rock rots (`rot`) |  | awaiting photos/images (1 photo parked in pending-photos.json) |  | Weathering by water, ice, roots and acid, and why granite crumbles to sand. |
| 2 | Clay made from feldspar (`clay`) |  | done |  | How feldspar turns into the clay minerals that hold a soil's water and nutrients. |
| 3 | Soil that blew in (`loess`) |  | done |  | Wind-blown loess from the ice-age floods and glaciers, and the deep silt of the Palouse. |
| 4 | What the glaciers left (`till`) |  | awaiting Gemini review (queued 2026-12-01) |  | Glacial till and outwash in Puget Sound gardens: hardpan, gravel and why some beds drain too fast. |

## Old weather in the rocks <a id="old-weather"></a>

`courses/old-weather`, version 0.1 (beta, 2026-12-01). Bridge between Clouds and Geology (old-weather in catalog/map.json). Outline v2 and its reviews in project files bridges/old-weather/. Four lessons written 1 Dec 2026 with a student read-through and a fact check; seven photos parked in tools/pending-photos.json. Its catalog description waits for Gemini (queued 2026-12-01).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | Winds written in sand (`fossil-dunes`) |  | done |  | Reading an ancient wind's direction from the slopes of fossil dunes. |
| 2 | Rain shadows in stone (`shadow-stone`) |  | done |  | How the rise of a mountain range shows in the rocks and fossils downwind of it. |
| 3 | Ice-age winds (`ice-winds`) |  | awaiting photos/images (1 photo parked in pending-photos.json) |  | Dust and loess from the ice ages, and what they say about ice-age winds. |
| 4 | Climate in a lake's mud (`lake-mud`) |  | awaiting Gemini review (queued 2026-12-01) |  | Layers of mud laid down year by year, and the wet and dry centuries they record. |

## Building an oscillator <a id="oscillator"></a>

`courses/oscillator`, version 0.1 (beta, 2026-12-01). Bridge between Circuitry and Synthesizers (catalog/map.json). Outline, reviews and read-throughs in project files bridges/oscillator/. Three photos parked for Rob's PC (a 555, a Stylophone, a Moog modular).

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | A capacitor that fills and empties (`timer`) |  | done |  | A 555 timer charging and draining a capacitor, and why the resistor and capacitor set the pitch. |
| 2 | Square, saw and their harmonics (`shapes`) |  | done |  | Turning the timer's square wave into a ramp, and hearing and seeing the harmonics each one carries. |
| 3 | A filter made of two parts (`filter`) |  | done |  | A resistor and a capacitor as a low-pass filter on the square wave, and the corner frequency as the cutoff knob. |
| 4 | Pitch from a voltage (`voltage`) |  | awaiting Gemini review (queued 2026-12-01) |  | Controlling the pitch with a voltage instead of a knob, the idea behind every modular synth. |

## The rot under the forest <a id="forest-floor"></a>

`courses/forest-floor`, version 0.1 (beta, 2026-12-01). Bridge between Dirt and Fungi, written 1 Dec 2026. Outline, reviews and the read-through in /mnt/project-files/bridges/forest-floor/. Five photos parked for Rob's PC.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | What the rots leave behind (`two-rots`) |  | done |  | Which rot a piece of wood gets, what white, brown and soft rot each leave in the soil, and why brown-rot residue lasts so long. |
| 2 | The fungus that cooks for the mushroom (`heap`) |  | awaiting photos/images (1 photo parked in pending-photos.json) |  | Which fungi work at each stage of a compost heap, why none can live in its hottest core, and how turning and heat change who does the work. |
| 3 | Do wood chips steal nitrogen? (`mulch`) |  | awaiting photos/images (1 photo parked in pending-photos.json) |  | Why fresh wood mulch can starve plants beside it, how fungi pull nitrogen up into the chips, and how they pay it back. |
| 4 | Where humus comes from (`humus`) |  | awaiting Gemini review (queued 2026-12-01) |  | What is left when the fungi have finished, why the lasting part of soil is built mostly by microbes and roots, and how it holds water and nutrients. |

## Testing a theory <a id="testing"></a>

`courses/testing`, version 0.1 (beta, 2026-12-01). A bridge between Philosophy and Astronomy; student read-through notes in bridges/testing/read-through/.

| Code | Lesson | Branch | Status | Also waiting on | What it covers |
| --- | --- | --- | --- | --- | --- |
| 1 | A planet found and a planet that wasn't (`vulcan`) |  | awaiting Gemini review (queued 2026-12-01) |  | Why a failed prediction never says which assumption failed, and sixty years of fixes for Mercury that each broke something else. |
| 2 | A prediction that could have failed (`eclipse`) |  | awaiting Gemini review (queued 2026-12-01) |  | Popper's risky prediction, what the 1919 plates had to show and how the result was scored, and why an explained Mercury counted as much as a predicted eclipse. |
| 3 | Saving a theory (`saving`) |  | awaiting Gemini review (queued 2026-12-01) |  | Ad hoc rescues, Lakatos's progressive and degenerating research programmes, Pluto as a prediction that came true by luck, and the probability view of why Neptune was a good bet and Vulcan a poor one. |
| 4 | Unseen mass, again (`dark`) |  | awaiting Gemini review (queued 2026-12-01) |  | Dark matter and modified gravity scored as rival research programmes, the predictions each made before the data, and the tests that could settle it. |

## Encyclopedia

Waiting for the Gemini copy edit (`tools/encyclopedia-review-queue.json`):

- `encyclopedia/sky-light.json`: New encyclopedia for the Light in the sky bridge: five entries and the course page (queued 2026-12-01)

## Not started

| Course | What | Promise |
| --- | --- | --- |
| How a sensor counts light | bridge: Circuitry + Photography: Out of Auto | Photodiodes, gain and where noise comes from. |
| Photographing the sky | bridge: Clouds + Photography: Out of Auto | Exposing for clouds, polarisers, the light near sunset, time lapses. |
| People of the Salish Sea | candidate course (icon only) |  |
| Music Theory | candidate course (icon only) |  |
| PNW Forests | candidate course (icon only) |  |
| Water Life | candidate course (icon only) |  |
| The Home | candidate course (icon only) |  |
| The Bicycle | candidate course (icon only) |  |
| Radio | candidate course (icon only) |  |
| Cities | candidate course (icon only) |  |
