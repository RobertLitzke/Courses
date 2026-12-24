// The model of the bokeh figure: a bird on a branch with things nearer and
// farther, and the disc the P950 makes of a point of light at each distance.
// Thin-lens optics, from core/camera.ts; pure, no DOM, unit-tested.
//
// The one relation the figure is about. A lens with an opening D wide,
// focused at s, spreads a point at distance d over a disc c on the sensor
// (blurCircle). Things at s are drawn m = f / (s − f) times life size there.
// Divide one by the other and the lens drops out:
//
//     c / m = D · |d − s| / d
//
// so measured against whatever is in focus, the disc of a far light is as
// wide as the lens's own opening, D = f / N, and shaped like it.
//
// Left out: the cat's-eye squeeze of discs near the frame's edge, the brighter
// rims and rings a real lens gives them, focus breathing, and air shimmer.

import { P950, blurCircle, depthOfField, diffraction, fromEquivalent, sharpEnough, widestAperture, type Camera } from './camera';
import { magnification } from './stage';

/** The width of the lens's opening, mm: focal length over f-number. */
export const opening = (focal: number, n: number): number => focal / n;

/** The blades of the P950's iris (Nikon's specifications: "6-blade iris diaphragm"). */
export const BLADES = 6;

/**
 * How round the opening is, 0 (straight-sided) to 1. Wide open, the blades
 * are drawn back out of the lens's round barrel; a stop down, their edges
 * make the hole.
 */
export const roundness = (n: number, widest: number): number => {
  const stops = 2 * Math.log2(n / widest);
  return Math.max(0, Math.min(1, 1 - stops / 0.67));
};

/** The opening's half width toward angle `a`, as a share of its widest: 1 at a corner, less in the middle of a side. */
export function edgeAt(a: number, round: number, turn = 0.2): number {
  const step = (2 * Math.PI) / BLADES;
  const off = ((((a - turn) % step) + step) % step) - step / 2;
  const straight = Math.cos(step / 2) / Math.cos(off);
  // Even shut down, the blades' edges bow a little.
  return straight + (1 - straight) * Math.max(0.22, round);
}

/** A thing in the scene that stands at one distance, metres behind the bird (negative: in front of it). */
export interface Layer { id: 'sky' | 'far' | 'pines' | 'brush' | 'bird' | 'grass' | 'reeds'; behind: number; name: string }

/** Farthest first. */
export const LAYERS: readonly Layer[] = [
  { id: 'sky', behind: 3000, name: 'hills' },
  { id: 'far', behind: 110, name: 'far pines' },
  { id: 'pines', behind: 60, name: 'pines' },
  { id: 'brush', behind: 14, name: 'bushes' },
  { id: 'bird', behind: 0, name: 'bird' },
  { id: 'grass', behind: -1.2, name: 'grass' },
  { id: 'reeds', behind: -11, name: 'near grass' },
];

export interface Settings { eqFocal: number; n: number; /** Metres from the bird to what is in focus, + behind it. */ focus: number }

/** The bird and its branch take up a frame this tall and wide at the bird, metres, at every zoom: you step back as you zoom in. */
export const FRAME_WIDE = 0.4;

export interface Lens {
  focal: number; n: number; widest: number;
  /** The camera to the bird, and to what is in focus, metres. */
  stand: number; focusAt: number;
  /** The lens's opening, mm. */
  open: number;
  round: number;
}

export function lens(s: Settings, cam: Camera = P950): Lens {
  const focal = fromEquivalent(cam, s.eqFocal);
  const widest = widestAperture(cam, focal);
  const n = Math.min(cam.narrowest, Math.max(widest, s.n));
  const stand = focal / 1000 + (FRAME_WIDE * focal) / cam.sensor.w;
  return { focal, n, widest, stand, focusAt: Math.max(0.5, stand + s.focus), open: opening(focal, n), round: roundness(n, widest) };
}

/** Frame widths to a metre, at a distance `d` metres from the camera. */
export const scaleAt = (l: Lens, d: number, cam: Camera = P950): number => (magnification(l.focal, d) * 1000) / cam.sensor.w;

/** The disc a point `d` metres away makes, in frame widths, from defocus alone. */
export const discAt = (l: Lens, d: number, cam: Camera = P950): number => blurCircle(l.focal, l.n, l.focusAt, d) / cam.sensor.w;

/** The same with the softness diffraction puts on everything. */
export const blurAt = (l: Lens, d: number, cam: Camera = P950): number => Math.hypot(discAt(l, d, cam), diffraction(l.n) / cam.sensor.w);

/** The disc measured against what is in focus: how wide, in mm, a thing of its size would be there. */
export const discBeside = (l: Lens, d: number, cam: Camera = P950): number => (discAt(l, d, cam) / scaleAt(l, l.focusAt, cam)) * 1000;

/** Whether something `d` metres away looks sharp, by the lesson's limit. */
export const sharpAt = (l: Lens, d: number, cam: Camera = P950): boolean => blurCircle(l.focal, l.n, l.focusAt, d) <= sharpEnough(cam);

/** The near and far ends of what looks sharp, metres from the camera. */
export const sharpBand = (l: Lens, cam: Camera = P950) => depthOfField(cam, l.focal, l.n, l.focusAt);

/**
 * How bright a point of light's disc is, for each square frame width it
 * covers. The light collected goes with the opening's area over the distance
 * squared, and the camera sets the exposure for the scene, by N². A light no
 * wider than `size` metres is never spread thinner than its own image.
 */
export function discLight(l: Lens, d: number, size: number, cam: Camera = P950): { wide: number; bright: number } {
  const wide = Math.hypot(blurAt(l, d, cam), size * scaleAt(l, d, cam));
  return { wide, bright: ((l.focal * l.focal) / (d * d)) / (wide * wide) };
}
