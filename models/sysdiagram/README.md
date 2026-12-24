# sysdiagram

System diagrams for live lesson figures: machines with a window for each
request they work on at once, joined by square-cornered roads, requests big
enough to follow going out in one lane and back in the other, queues that
can be counted, and parts and links that the reader can fail with a tap. Beside it,
a message timeline for protocols between nodes, a consistent-hashing ring,
queueing formulas, the numbers for estimates, and a small live line chart.
Used by Systems at Scale; it names no course, and a course passes in its
own colours.

- `model.ts`: the simulation (`System`), no DOM. Parts (`PartSpec`) have a
  `kind` (how they are drawn), a number of `servers` working at once, a
  mean `serviceMs`, an optional `queue` limit, and a `policy` for passing a
  request on: `serve` (answer it), `spread` (round robin, random or least
  loaded over the parts behind), `hash` (by key, `key mod n` or a ring
  function), `failover` (first target that is up), `cache` (answer a share
  `hit` of requests, or those `hot(key)` says are held, and pass the rest
  on), `aside` (ask its first link, a cache, and on a miss its second, the
  store; the cache's "nothing here" comes back gray), `fanout` (ask every target, answer once `need` have answered: a
  quorum or a scatter and gather) and `async` (answer at once, pass a copy
  on: a queue or log). A client part has `rps`, `keys` and Zipf `skew`,
  `timeoutMs`, `retries` and `backoffMs`. A part with `health: true` skips
  targets that are down; without it, it keeps sending to them and the
  requests time out. Links have a one-way delay `ms`. `setUp`, `setLink`
  and `setRate` change it while it runs; `run(ms)` steps the clock;
  `stats(windowMs)` gives goodput, error share and p50/p99 latency;
  `hooks.serve` and `hooks.done` let a course count what it needs (writes
  per replica, stale reads).
- `view.ts`: `systemView(sys, svgOrGroup, { colors, … })` draws it and
  returns `draw()`. `colors` is a palette for a light ground, or a dark one
  (`dark: true`), with `fill` for what a kind of machine is made of.
  `names` puts a part's name below, above, left or right; `sub` adds a line
  to it, in a colour if wanted; `mark` colours a request by what it carries;
  `absent` leaves a part as an empty plot until it is built; `tap: 'parts' |
  'links' | 'both'` lets a tap fail and restore. `animateSystem` steps and
  redraws while the figure is on screen, in slow motion.
- `block.ts`: the machines (blocks, drums for stores, a ring for a balancer,
  two blank blocks for clients). `route.ts`: the roads and their lanes.

Laying one out (400 wide):

- A machine is 46 by 30 round its `x`, `y` unless it has a `w` and `h`. Rows
  with names to the right stand 52 apart; with a name and a line below, 78.
- Leave 45 or more between machines along a road, and 60 or more before one
  whose queue matters: squares stand in rows beside the last stretch, nearest
  the door first, and past what fits the number is written.
- A road turns near the part it fans out from or gathers into. `turn` moves
  the corner, `via` gives every corner. Two roads side by side: turns 22
  apart, so they run as one wide street.
- Requests are 16 long, so keep 5 or fewer on a road at once: lower the rate
  and say the scale in the caption. Marks travel at about 280 units a second:
  the view's `pace` works out how fast the system's clock must run for that,
  and `level()` shares the links' delays out by the length of their roads, so
  every mark goes at one speed.
- `sequence.ts`: `sequenceView` draws lanes for nodes and messages as
  arrows down the page in time, drawn up to a moment `now`, so a protocol
  plays out step by step; lost messages stop half way with a cross; marks
  note what a node did. A label or a mark's words that land on another line
  move with `at` and `side`. The course works out the messages (Raft, two-phase
  commit, a quorum read); this only draws them.
  Messages in flight are drawn by `traffic`, with trails. A lane's label and a
  mark may take a second line after `\n`; a mark's `drop` moves its words down,
  and a message's `wide` sets its line's width.
- `ring.ts`: `Ring` (consistent hashing with virtual nodes: `owner`,
  `replicas`, `shares`), `moved` and `modulo` to compare how many keys move.
- `queueing.ts`: M/M/1 and M/M/c times, Erlang C, Little's law, and the
  chance a fan-out of n hits a slow reply.
- `numbers.ts`: rough costs of operations (`COSTS`, in nanoseconds), and
  `bytes`, `duration`, `count`, `rate` for readouts.
- `chart.ts`: `lineChart` (axes, ticks, series, dashed marks) and `History`
  (the last n samples of a few numbers).

## What it models, and what it leaves out

Requests arrive at random (Poisson) and service times are exponential
around their mean unless `exact` is set, so queues behave like real ones
and the tail grows as a part nears full load. A request is worked on once
at each part, then passed on or answered; an answer travels back along the
same links. A failed part drops what it holds and answers nothing, so
callers find out only by timing out, unless they check health. Answers
from a fan-out are counted as they come; a part that waits too long gives
up after its own `timeoutMs`.

It leaves out bandwidth (a link is a delay, not a pipe that fills), CPU
shared between parts, connection set-up, and any data: a request is a key,
not a payload. A course that needs stored values, versions or a log keeps
them itself through the hooks. Times are the system's own milliseconds;
figures run them slowed down and say so.

## Tests

`npm test` here (vitest; the view tests use happy-dom).
