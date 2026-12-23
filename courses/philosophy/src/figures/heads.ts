// The speakers of the dialogues as heads in profile, the way a vase painter
// draws them: one flat black shape with a few lines scratched into it. The face
// is shared; hair, beard, hat and collar are each person's own, in the dress of
// their own time. Drawn from memory of well-known portraits where there are any
// (Socrates, Kant, Descartes, Elisabeth, Constant, Menander's coins); the rest
// are plain types, and none is meant as a likeness.

import { svg } from 'didactics/dom';
import { CLAY, GLAZE } from './look';

interface Sitter {
  /** Shapes over the face: hair, beard, collar. */
  over: string[];
  /** Lines scratched in. */
  cut: string[];
  /** A shape in clay red, for a band or a robe. */
  band?: string[];
  /** The face's own outline, where it is not the shared one. */
  face?: string;
}

const FACE = 'M34,20 C44,8 62,8 68,20 C70,25 69,29 70,33 C71,37 74,41 79,47 C80,50 76,51 73,51 C73,54 76,55 75,58 C74,59 73,60 74,62 C75,64 74,66 72,67 C73,72 69,77 60,76 L57,78 C56,84 58,88 62,92 L70,100 L14,100 C20,94 28,92 31,84 C33,76 26,64 25,50 C24,38 27,28 34,20 Z';
/** Socrates: a flat, turned up nose and a high bare forehead. */
const SNUB = 'M34,20 C46,6 64,8 70,21 C72,27 70,31 69,35 C70,39 75,41 79,44 C80,49 76,50 72,50 C72,53 76,55 75,58 C74,59 73,60 74,62 C75,64 74,66 72,67 C73,72 69,77 60,76 L57,78 C56,84 58,88 62,92 L70,100 L14,100 C20,94 28,92 31,84 C33,76 26,64 25,50 C24,38 27,28 34,20 Z';
const EYE = 'M61,37.5 C63,35.5 66,35.5 68,37.5 M60,33 C63,30.5 66,30.5 69,32';
const EAR = 'M43,41 C48,38 51,43 48,47 C46,50 45,51 45,53';
const BEARD = 'M46,52 C52,58 60,56 66,54 C71,53 76,56 75,60 C80,70 74,84 64,90 C54,88 46,76 44,62 Z';
const LIPS = 'M66,60.5 L74,60';

const SITTERS: Record<string, Sitter> = {
  Socrates: {
    face: SNUB, over: [BEARD, 'M26,42 C20,50 22,64 30,70 C40,72 46,62 46,52 C40,48 36,42 32,36 Z'],
    cut: [EYE, LIPS, 'M32,37 C36,44 41,49 46,52 C52,57 60,56 67,54', 'M52,62 C54,70 58,78 63,85', 'M59,62 C61,70 64,76 67,82', 'M66,64 C68,69 70,73 71,77', 'M28,50 C31,54 34,59 35,65', 'M22,100 C32,92 44,92 56,100'],
  },
  Euthyphro: {
    over: ['M70,24 C66,6 40,2 28,16 C18,28 20,52 28,68 C36,70 42,62 44,52 C48,44 54,34 58,26 C62,24 66,24 70,24 Z', 'M46,52 C52,58 60,56 66,54 C71,53 76,56 75,60 C77,68 72,77 62,79 C52,78 46,70 44,60 Z'],
    cut: [EYE, LIPS, 'M23,30 C38,24 54,22 71,23', 'M24,34 C38,28 54,26 71,27', 'M58,28 C54,36 48,46 46,52 C52,58 60,56 67,54', 'M28,40 C30,48 32,56 32,64', 'M36,38 C37,46 38,52 38,60', 'M54,63 C56,68 58,72 61,75', 'M63,64 C64,68 65,70 67,73', 'M20,100 C32,90 46,92 58,100'],
  },
  Constant: {
    over: ['M71,27 C70,12 54,4 40,8 C24,12 18,30 21,46 C20,60 24,72 32,80 C40,78 42,68 42,58 C44,46 50,36 56,28 C62,30 66,29 71,27 Z', 'M28,82 C36,72 50,76 62,80 L66,90 C56,96 40,96 26,94 Z'],
    cut: [EYE, LIPS, EAR, 'M57,28 C50,37 45,47 43,57', 'M30,24 C28,38 30,54 34,68', 'M40,16 C35,28 34,42 37,54', 'M52,13 C46,19 43,27 42,34', 'M29,84 C38,78 50,80 63,83', 'M31,90 C42,85 52,87 64,89', 'M50,95 L46,100 M58,94 L62,100'],
  },
  Kant: {
    over: ['M69,22 C64,8 42,6 32,16 C24,24 23,36 26,46 C22,50 24,58 32,58 C40,60 46,56 48,50 C50,42 56,32 60,24 C64,25 66,24 69,22 Z', 'M29,54 C22,60 18,74 15,92 C20,96 25,95 27,90 C30,78 34,68 35,58 Z', 'M22,56 L14,50 L15,63 Z M30,57 L36,52 L36,63 Z'],
    cut: [EYE, LIPS, 'M60,25 C55,34 50,42 48,50', 'M30,46 C36,43 42,43 48,46', 'M29,52 C35,49 41,49 47,52', 'M38,18 C33,25 32,33 33,40', 'M50,14 C44,20 41,28 41,38', 'M26,64 C23,72 21,80 20,88', 'M36,86 C44,80 54,82 60,85', 'M34,92 C44,86 54,88 62,91', 'M22,58 L30,58'],
  },
  Elisabeth: {
    over: ['M70,25 C66,10 46,4 34,12 C22,16 18,30 24,42 C32,46 42,42 50,34 C56,28 64,27 70,25 Z', 'M28,14 C20,8 12,14 14,24 C16,32 24,32 28,26 Z', 'M40,36 C34,44 36,52 34,58 C32,66 36,74 40,80 C46,82 52,78 50,70 C53,62 49,56 51,50 C53,44 50,38 47,34 Z'],
    cut: [EYE, LIPS, 'M69,26 C58,28 50,34 44,40', 'M37,48 C42,46 47,47 50,50', 'M36,57 C41,54 46,55 50,59', 'M36,66 C41,63 46,64 50,68', 'M39,75 C43,72 47,73 50,75', 'M44,14 C36,20 31,28 30,38', 'M18,18 C22,18 24,22 23,27', 'M20,98 C34,90 52,90 66,97'],
  },
  Descartes: {
    over: ['M71,29 C70,10 50,2 36,10 C20,18 16,40 18,60 C17,74 22,86 30,90 C40,92 46,82 45,70 C46,56 50,42 58,30 C64,31 68,31 71,29 Z', 'M66,56 C70,54 76,55 80,59 C76,61 70,60 66,59 Z M68,67 C70,70 72,74 69,80 C65,78 64,71 65,67 Z', 'M40,86 C50,82 58,82 66,88 L76,100 L30,100 Z'],
    cut: [EYE, 'M59,30 C51,42 47,56 46,70', 'M28,26 C24,44 25,62 30,80', 'M37,18 C32,34 32,54 37,74', 'M48,12 C42,24 40,38 41,52', 'M66,62 L73,62', 'M42,88 C50,85 58,86 65,90 L72,99', 'M54,86 L55,100'],
  },
  Nagasena: {
    over: [], band: ['M14,100 C18,90 30,86 38,88 C46,92 52,95 58,100 Z'],
    cut: [EYE, LIPS, 'M43,40 C49,37 52,43 49,48 C48,52 48,56 45,58 C42,54 43,46 43,40', 'M30,30 C38,22 50,20 60,22', 'M58,79 C52,80 46,78 42,74'],
  },
  'King Milinda': {
    over: ['M70,23 C64,8 44,4 32,14 C22,24 20,40 25,54 C32,60 40,56 44,48 C48,40 54,32 58,25 C62,24 66,24 70,23 Z', 'M26,27 C18,28 12,36 8,46 L13,47 C17,40 21,36 26,34 Z M24,32 C18,38 15,46 14,56 L19,56 C20,48 23,42 27,38 Z'],
    cut: [EYE, LIPS, EAR, 'M25,29 C40,20 56,18 70,21', 'M25,33 C40,25 56,23 70,25', 'M58,26 C53,33 48,41 45,47', 'M30,39 C31,45 33,49 35,53', 'M38,34 C38,40 39,45 41,49', 'M20,100 C32,90 46,90 60,99', 'M44,92 C47,88 53,88 55,93'],
  },
};
const PLAIN: Sitter = { over: SITTERS.Euthyphro.over, cut: SITTERS.Euthyphro.cut };

/** A speaker's head, 66 units high, facing right (1) or left (-1). */
export function head(name: string, face: 1 | -1): SVGElement {
  const s = SITTERS[name] ?? PLAIN;
  const node = svg('svg', { viewBox: '4 2 80 96', width: 58, height: 70, 'aria-hidden': 'true' },
    svg('g', face < 0 ? { transform: 'translate(88 0) scale(-1 1)' } : {},
      ...[s.face ?? FACE, ...s.over].map((d) => svg('path', { d, fill: GLAZE })),
      ...(s.band ?? []).map((d) => svg('path', { d, fill: CLAY.red })),
      svg('path', { d: s.cut.join(' '), fill: 'none', stroke: CLAY.pale, 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      svg('circle', { cx: 65.5, cy: 38.2, r: 1.5, fill: CLAY.pale })));
  (node as SVGElement).style.cssText = 'display:block;flex:none';
  return node;
}
