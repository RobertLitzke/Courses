// The home page's picture (defineCourse `hero`): a stadium at night, seen
// from behind the offense. A maroon sky with four banks of floodlights sits
// over the stands, a dark crowd in tiers, where the title goes. Below, the
// turf runs away from the viewer: yard lines and hash marks cross the field
// left to right and close up toward the far end zone, the sidelines lean in
// toward a vanishing point, and the far end zone is painted in the course's
// maroon. On the near turf a chalk formation faces downfield: the offense's
// Os on the line of scrimmage with a backfield behind them, the defense's Xs
// beyond. A phone sees the middle third (xMidYMax slice), a desktop the whole
// width with the sidelines and yard numbers.

const W = 1440;
const H = 520;
/** The horizon the field's lines run toward. */
const HZ = 214;
/** Where the far end of the field meets the stands' wall. */
const FAR = 300;
/** How quickly the field closes up with distance, in yards. */
const D = 16;
/** Pixels per yard across the field at the near edge (distance 0). */
const K = 64;

const C = {
  sky: '#2a0f16',
  skyLow: '#451a24',
  stands: '#2c1117',
  standsHi: '#3a1820',
  wall: '#1d0a0f',
  turf: '#3d7a3a',
  turf2: '#44843f',
  endzone: '#5c2430',
  chalk: '#f4f1e6',
  tower: '#1a080c',
  light: '#fff3c8',
  crowd: ['#6a3a40', '#7d4a3e', '#5a3446', '#8a5a48', '#4a2a33'],
};

/** Scale of the field at a distance d yards from the near edge: 1 there, falling toward 0. */
const s = (d: number): number => D / (D + d);
/** Screen y of a point d yards downfield. */
const yAt = (d: number): number => HZ + (H - HZ) * s(d);
/** Screen x of a point u yards right of the field's centre, d yards downfield. */
const xAt = (u: number, d: number): number => W / 2 + u * K * s(d);
/** The distance at which the field meets the far wall. */
const DFAR = D * ((H - HZ) / (FAR - HZ) - 1);

/** A small seeded random number source, so the crowd is the same every load. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

/** The stadium as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  const top = 112;
  // Floodlights: a pole and a bank of lamps, with a glow, above the stands.
  for (const x of [170, 560, 880, 1270]) {
    parts.push(`<circle cx="${x}" cy="62" r="110" fill="url(#banner-glow)"/>`, `<rect x="${x - 3}" y="62" width="6" height="${top - 50}" fill="${C.tower}"/>`, `<rect x="${x - 40}" y="40" width="80" height="40" rx="4" fill="${C.tower}"/>`);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) parts.push(`<rect x="${x - 35 + i * 14.5}" y="${45 + j * 16}" width="11" height="12" rx="2" fill="${C.light}"/>`);
  }
  // The stands: tiers of a dark crowd, dimmer toward the top.
  parts.push(`<path d="M0 ${top + 14} Q${W / 2} ${top - 10} ${W} ${top + 14} V${FAR} H0 Z" fill="${C.stands}"/>`);
  const r = rng(7);
  const rows = Math.floor((FAR - 26 - top) / 13);
  for (let row = 0; row < rows; row++) {
    const y = top + 18 + row * 13;
    parts.push(`<rect x="0" y="${y + 6}" width="${W}" height="2" fill="${C.standsHi}"/>`);
    for (let x = 4 + (row % 2) * 6; x < W; x += 12) {
      if (r() < 0.12) continue;
      const col = C.crowd[Math.floor(r() * C.crowd.length)];
      parts.push(`<circle cx="${x + r() * 3}" cy="${y + r() * 2}" r="3.6" fill="${col}" opacity="${(0.18 + (0.3 * row) / rows).toFixed(2)}"/>`);
    }
  }
  parts.push(`<rect x="0" y="${FAR - 12}" width="${W}" height="12" fill="${C.wall}"/>`);
  // The turf: five-yard bands running across the field, alternate shades as mowed.
  const half = 160 / 6; // half the field's width, 53 1/3 yards
  const band = (d0: number, d1: number, fill: string, u = 60) =>
    `<path d="M${xAt(-u, d0)} ${yAt(d0)} L${xAt(u, d0)} ${yAt(d0)} L${xAt(u, d1)} ${yAt(d1)} L${xAt(-u, d1)} ${yAt(d1)} Z" fill="${fill}"/>`;
  for (let d = 0, i = 0; d < DFAR; d += 5, i++) parts.push(band(d, Math.min(d + 5, DFAR), i % 2 ? C.turf : C.turf2));
  // The far end zone, from the goal line to the wall, in maroon.
  const goal = DFAR - 10;
  parts.push(band(goal, DFAR, C.endzone, half));
  // Yard lines, every five yards, between the sidelines; the goal line heavier.
  for (let d = goal; d > 0; d -= 5) {
    parts.push(`<line x1="${xAt(-half, d)}" y1="${yAt(d)}" x2="${xAt(half, d)}" y2="${yAt(d)}" stroke="${C.chalk}" stroke-width="${(d === goal ? 6 : 3.5) * s(d)}" opacity="0.85"/>`);
  }
  // Sidelines, leaning in toward the vanishing point.
  for (const u of [-half, half]) parts.push(`<line x1="${xAt(u, 0)}" y1="${H}" x2="${xAt(u, DFAR)}" y2="${FAR}" stroke="${C.chalk}" stroke-width="5" opacity="0.85"/>`);
  // Hash marks every yard, in two rows near the middle and along each sideline.
  for (let d = goal - 1; d > 0; d--) {
    if (d % 5 === (goal % 5)) continue;
    for (const u of [-3.1, 3.1, -half + 1, half - 1]) {
      const w = 0.7 * K * s(d);
      parts.push(`<line x1="${xAt(u, d) - w / 2}" y1="${yAt(d)}" x2="${xAt(u, d) + w / 2}" y2="${yAt(d)}" stroke="${C.chalk}" stroke-width="${2.6 * s(d)}" opacity="0.7"/>`);
    }
  }
  // Yard numbers, painted beside each sideline on every ten-yard line.
  for (let d = goal - 10, n = 10; d > 0; d -= 10, n += 10) {
    const size = 2 * K * s(d);
    for (const u of [-half + 9, half - 9]) parts.push(`<text x="${xAt(u, d)}" y="${yAt(d) + size * 0.36}" font-size="${size}" font-family="Georgia, serif" font-weight="700" text-anchor="middle" fill="${C.chalk}" opacity="0.75" transform="translate(${xAt(u, d)} ${yAt(d)}) scale(1 0.5) translate(${-xAt(u, d)} ${-yAt(d)})">${n}</text>`);
  }
  // The formation. The ball sits on the line of scrimmage; the offense's Os on
  // the near side, the defense's Xs downfield. Each mark is flattened by the view.
  const los = 9;
  const o = (u: number, d: number) => `<ellipse cx="${xAt(u, d)}" cy="${yAt(d)}" rx="${0.5 * K * s(d)}" ry="${0.27 * K * s(d)}" fill="none" stroke="${C.chalk}" stroke-width="${5 * s(d)}"/>`;
  const x = (u: number, d: number) => {
    const [cx, cy, rx, ry] = [xAt(u, d), yAt(d), 0.45 * K * s(d), 0.26 * K * s(d)];
    return `<path d="M${cx - rx} ${cy - ry} L${cx + rx} ${cy + ry} M${cx + rx} ${cy - ry} L${cx - rx} ${cy + ry}" stroke="${C.chalk}" stroke-width="${5.5 * s(d)}" stroke-linecap="round"/>`;
  };
  const marks: string[] = [];
  for (let i = -3; i <= 3; i++) marks.push(o(i * 1.6, los - 1));
  marks.push(o(0, los - 3), o(0, los - 7), o(-9.5, los - 1), o(9.5, los - 2.2), o(6.6, los - 1.2));
  for (const u of [-3, -1, 1, 3]) marks.push(x(u, los + 2.4));
  marks.push(x(-5, los + 6), x(0, los + 7), x(5, los + 6), x(-9.5, los + 7), x(9.5, los + 7), x(-4, los + 14), x(4, los + 14));
  parts.push(`<g opacity="0.92">${marks.join('')}</g>`);
  // The ball on the line, a small brown oval.
  parts.push(`<ellipse cx="${xAt(0, los)}" cy="${yAt(los)}" rx="${0.28 * K * s(los)}" ry="${0.12 * K * s(los)}" fill="#7a3d22"/>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky}"/><stop offset="0.3" stop-color="${C.skyLow}"/></linearGradient>
    <radialGradient id="banner-glow"><stop offset="0" stop-color="${C.light}" stop-opacity="0.3"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></radialGradient>
    <radialGradient id="banner-pool" cx="0.5" cy="0.6" r="0.6"><stop offset="0" stop-color="#fff8d8" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/></radialGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 0.15  0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect y="${FAR}" width="${W}" height="${H - FAR}" fill="url(#banner-pool)"/><rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
