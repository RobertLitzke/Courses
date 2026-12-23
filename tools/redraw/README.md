# Redrawing figures

Tools for the `redraw-figures` skill (kept in Didactics,
`.claude/skills/redraw-figures/SKILL.md`). They show each figure as it was and
as it is, side by side, from two checkouts of this repository.

```sh
git worktree add ../before <commit before the redraw>   # the originals, or BEFORE=<path>
(cd ../before && ln -s ../<this checkout>/node_modules node_modules)
npm run redraw -- <list>                      # serve the page on port 6350
npm run redraw -- <list> --build <folder>     # one self-contained index.html
npm run redraw:shots -- <list> <out folder> [key …]   # before and after sheets, phone width
```

A list, `lists/<list>.json`, names the figures and what each is for:

```json
{ "title": "…", "intro": "…", "items": [
  { "course": "rocks", "lesson": "gold", "id": "pan", "title": "Panning for gold",
    "purpose": "Work out why heavy grains stay in the pan while sand washes over the rim.",
    "was": "…", "now": "…", "nth": 0, "marquee": false,
    "states": ["set(0, 50)", "click('Swirl')"] } ] }
```

`purpose` is what the reader should be able to work out from the figure. It is
written first, shown on the page, and given to the reviewer. `nth` picks among
a lesson's blocks with the same id. `states` are further moments to picture:
`set(n, v)` moves the nth slider and `click('…')` presses a button by its words.
`was` and `now` may be left out until the figure is done.
