// What the pan of mushrooms says about itself, for mushroom-pan.ts.

import { BURNT, GOLD, type Face, type Pan } from './pan-heat';
import type { Piece } from './pan-pieces';

/** The last thing the reader did: when, how hot the iron was, and the face it turned up. */
export interface Deed { kind: 'add' | 'turn' | 'turnAll' | 'push'; at: number; was: number; face?: Face }

export interface Scene { pan: Pan; list: readonly Piece[]; started: boolean; deed: Deed | null; good: number; wanted: number; resting: boolean }

const deg = (c: number) => `${Math.round(c)}\u00a0°C`;

export function say({ pan, list, started, deed, good, wanted, resting }: Scene): string {
  const mean = pan.mean();
  if (!started) return `Eight cold slices on iron at ${deg(mean)}. Tap one to turn it over, drag to push slices about, or add a handful. Then the cooking starts, ten times faster than on a stove.`;
  const since = pan.seconds - (deed?.at ?? 0);
  const down = list.map((p) => p.faces[p.down]);
  const lying = list.filter((p) => p.touch > 0.4).length;
  const off = list.length - lying;
  const pool = pan.pool();
  const burnt = list.filter((p) => Math.max(p.faces[0].brown, p.faces[1].brown) >= BURNT).length;
  const ready = down.filter((f) => f.brown >= GOLD && f.brown < BURNT).length;

  if (good >= wanted) return `${good} slices lie golden side up after ${Math.round(pan.seconds / 60)} minutes. Each had its own patch of hot metal for long enough to boil its juice away and climb past 140\u00a0°C.`;
  if (resting) return `The clock has stopped with the iron at ${deg(mean)}. Touch a slice or add a handful to cook on.`;
  if (deed?.face && since < 50) {
    const { brown, temp } = deed.face;
    const one = deed.kind === 'turn';
    if (brown < 0.35 && temp < 90) return `Turned too soon. ${one ? 'This face had' : 'Most of these faces had'} only warmed to ${deg(temp)}, and browning needs about 140\u00a0°C.`;
    if (brown < 0.35) return `${one ? 'Turned too soon. This face is' : 'Turned too soon. Most of these faces are'} still pale, because ${one ? 'its' : 'their'} juice held ${one ? 'it' : 'them'} at about ${deg(Math.min(100, temp))}. ${one ? 'The other side starts from wet now' : 'The other sides start from wet now'}.`;
    if (brown < GOLD) return `Nearly. ${one ? 'This face had' : 'Most of these faces had'} dried and reached ${deg(temp)}, and needed a little longer on the metal to turn golden.`;
    if (brown < BURNT) return `Golden. ${one ? 'This face' : 'Most of these faces'} had boiled dry and reached ${deg(temp)}. ${good} of ${wanted} lie golden side up.`;
    return `Burnt. With its juice gone the face reached ${deg(temp)}, and browning ran on to black. Turn sooner, or turn the burner down.`;
  }
  if (pool > 14) return `${Math.round(pool)} g of juice stands in the pan. Boiling it takes the burner’s heat and holds the wet iron near 100\u00a0°C, so slices lying in it stay pale.${off > 5 ? ` ${off} slices lie on others and only steam.` : ''}`;
  if (deed?.kind === 'add' && since < 45) return `The cold handful has pulled the iron from ${deg(deed.was)} to ${deg(mean)}.${off > 3 ? ` ${off} slices are not flat on the metal. Drag through the heap to spread it.` : ' Every slice lies on the metal.'}`;
  if (burnt > 2) return `${burnt} slices have burnt. Dry iron climbs past 200\u00a0°C, where a golden face turns black in under a minute. Turn the burner down, turn the slices sooner, or start over.`;
  if (ready > list.length * 0.3) return `${ready} undersides have turned golden, and the iron under them is still climbing: ${deg(mean)} on average. Turn them before they go too far.`;
  const hot = down.filter((_, i) => list[i].touch > 0.4).map((f) => f.temp);
  const face = hot.reduce((a, x) => a + x, 0) / (hot.length || 1);
  if (off > 6 && off > lying * 0.4) return `${off} of ${list.length} slices lie on others, off the metal. Steam from below holds them near 100\u00a0°C, where they soften and stay pale. Spread them out if there is room.`;
  if (face < 92) return `The undersides are at ${deg(face)} and warming. As their cells give way, juice runs out onto the metal and boils.`;
  if (face < 112) return `The undersides are held at about 100\u00a0°C while juice still reaches the metal. A slice turned now shows a pale face.`;
  if (face < 140) return `The undersides are drying and have climbed to ${deg(face)}. Browning is slow below 140\u00a0°C.`;
  return `The undersides are dry and at ${deg(face)} on average, browning faster with every degree. Watch the edges for gold.`;
}
