// The home page's picture (defineCourse `hero`): a field at night under
// stadium lights. A maroon sky fills the top, where the title sits; four
// light towers stand on the skyline with a soft glow round each bank. Below,
// the turf runs in mowed stripes with white yard lines drawn in perspective,
// converging toward the far end, and a goalpost stands at the far end zone.
// Chalk Xs and Os of a formation sit on the near turf. A phone sees the middle
// third (xMidYMax slice), a desktop the whole width.

const W = 1440;
const H = 520;
/** Where the far edge of the field meets the stands. */
const FAR = 300;

const C = {
  sky: '#451a24',
  skyLow: '#6a2b33',
  stands: '#2a1015',
  turf: '#3f7d3c',
  turf2: '#46853f',
  chalk: '#f4f1e6',
  tower: '#1f0a0e',
  light: '#fff3c8',
  post: '#f0b25a',
};

/** The field's x on the near edge (y = H) mapped toward the vanishing point at y = FAR. */
const persp = (x: number, y: number): number => {
  const vx = W / 2;
  const f = (y - FAR) / (H - FAR); // 0 at the far edge, 1 at the near edge
  return vx + (x - vx) * (0.35 + 0.65 * f);
};

/** The picture as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Light towers on the skyline, each a pole and a bank of lamps with a glow.
  for (const x of [170, 470, 970, 1270]) {
    parts.push(
      `<circle cx="${x}" cy="120" r="90" fill="url(#banner-glow)"/>`,
      `<rect x="${x - 4}" y="120" width="8" height="${FAR - 130}" fill="${C.tower}"/>`,
      `<rect x="${x - 34}" y="100" width="68" height="34" rx="3" fill="${C.tower}"/>`,
    );
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) parts.push(`<rect x="${x - 28 + i * 15}" y="${105 + j * 14}" width="11" height="9" rx="2" fill="${C.light}" opacity="0.9"/>`);
  }
  // The stands: a dark band along the far edge.
  parts.push(`<rect x="0" y="${FAR - 40}" width="${W}" height="40" fill="${C.stands}"/>`);
  // The turf in mowed stripes, each a trapezoid between two yard lines.
  const lines = 13;
  const xs = Array.from({ length: lines + 1 }, (_, i) => -200 + (i * (W + 400)) / lines);
  for (let i = 0; i < lines; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    parts.push(`<path d="M${persp(a, FAR)} ${FAR} L${persp(b, FAR)} ${FAR} L${b} ${H} L${a} ${H} Z" fill="${i % 2 ? C.turf : C.turf2}"/>`);
  }
  for (const x of xs) parts.push(`<line x1="${persp(x, FAR)}" y1="${FAR}" x2="${x}" y2="${H}" stroke="${C.chalk}" stroke-width="3" opacity="0.8"/>`);
  // Hash marks: short ticks across the field at two depths.
  for (const y of [360, 440]) for (let x = -200; x < W + 200; x += (W + 400) / (lines * 5)) {
    const px = persp(x, y);
    parts.push(`<line x1="${px}" y1="${y - 4}" x2="${px}" y2="${y + 4}" stroke="${C.chalk}" stroke-width="2" opacity="0.6"/>`);
  }
  // A goalpost at the far left end zone.
  const gx = persp(xs[1], FAR) - 10;
  parts.push(
    `<rect x="${gx - 2}" y="${FAR - 70}" width="4" height="74" fill="${C.post}"/>`,
    `<rect x="${gx - 2}" y="${FAR - 160}" width="4" height="92" fill="${C.post}" transform="translate(0 0)"/>`,
    `<rect x="${gx - 40}" y="${FAR - 72}" width="80" height="4" fill="${C.post}"/>`,
    `<rect x="${gx - 40}" y="${FAR - 160}" width="4" height="90" fill="${C.post}"/>`,
    `<rect x="${gx + 36}" y="${FAR - 160}" width="4" height="90" fill="${C.post}"/>`,
  );
  // Chalk Xs and Os on the near turf: a line of scrimmage and a T behind it.
  const o = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.chalk}" stroke-width="3" opacity="0.85"/>`;
  const xm = (x: number, y: number, r: number) => `<path d="M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}" stroke="${C.chalk}" stroke-width="3" stroke-linecap="round" opacity="0.85"/>`;
  for (let i = -3; i <= 3; i++) parts.push(o(720 + i * 34, 452, 11));
  parts.push(o(720, 482, 11), o(686, 508, 11), o(720, 508, 11), o(754, 508, 11));
  for (const i of [-3, -1, 1, 3]) parts.push(xm(720 + i * 36, 418, 9));
  for (const i of [-2, 0, 2]) parts.push(xm(720 + i * 40, 388, 9));
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky}"/><stop offset="0.55" stop-color="${C.skyLow}"/></linearGradient>
    <radialGradient id="banner-glow"><stop offset="0" stop-color="${C.light}" stop-opacity="0.35"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></radialGradient>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}`;
  return svg;
}
