// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a circuit board that sings. A dark slate board fills the top,
// where the title sits, with copper traces running in from the edges. Below
// the title, the trace that leaves a 555 timer chip turns into a glowing
// square wave as it crosses the picture, rounding into a sine as it reaches a
// speaker at the right. A capacitor and resistors sit along the traces at the
// left. A phone sees the middle third (xMidYMax slice), the chip's wave; a
// desktop the parts at either end.

const W = 1440;
const H = 520;

const C = {
  boardTop: '#0c1218',
  board: '#141d24',
  trace: '#b8742a',
  pad: '#e0a050',
  chip: '#22262c',
  pin: '#c9c9c0',
  label: '#8a9aa6',
  wave: '#f0a040',
  sine: '#4fb3c9',
  cap: '#4fb3c9',
  res: '#d9c4a0',
  bands: ['#8a4a2a', '#1a1a1a', '#d9a441'],
  speaker: '#2f3a44',
  cone: '#5a6a76',
};

/** The board as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Copper traces from the edges, with round pads at their ends.
  const traces = ['M0 300 H120 L160 340 H250', 'M1440 300 H1340', 'M0 480 H60'];
  for (const d of traces) parts.push(`<path d="${d}" stroke="${C.trace}" stroke-width="6" fill="none" stroke-linejoin="round" opacity="0.7"/>`);
  for (const [x, y] of [[250, 340], [1340, 300]]) parts.push(`<circle cx="${x}" cy="${y}" r="9" fill="${C.pad}"/><circle cx="${x}" cy="${y}" r="3.5" fill="${C.board}"/>`);
  // The 555 chip at the left, with its pins.
  const cx = 300;
  const cy = 400;
  parts.push(`<rect x="${cx - 60}" y="${cy - 36}" width="120" height="72" rx="6" fill="${C.chip}"/><circle cx="${cx - 44}" cy="${cy - 20}" r="5" fill="${C.board}"/><text x="${cx}" y="${cy + 8}" font-family="ui-monospace, monospace" font-size="22" font-weight="700" fill="${C.label}" text-anchor="middle">555</text>`);
  for (let i = 0; i < 4; i++) parts.push(`<rect x="${cx - 48 + i * 30}" y="${cy - 48}" width="10" height="12" fill="${C.pin}"/><rect x="${cx - 48 + i * 30}" y="${cy + 36}" width="10" height="12" fill="${C.pin}"/>`);
  // A capacitor and two resistors on traces at the left.
  parts.push(`<path d="M80 440 H200" stroke="${C.trace}" stroke-width="6" opacity="0.7"/><rect x="100" y="410" width="44" height="60" rx="8" fill="${C.cap}"/><rect x="100" y="410" width="44" height="12" rx="6" fill="#8fd0e0"/>`);
  for (const [x, y] of [[100, 360], [140, 300]]) {
    parts.push(`<path d="M${x - 50} ${y} H${x + 50}" stroke="${C.pin}" stroke-width="3"/><rect x="${x - 26}" y="${y - 10}" width="52" height="20" rx="9" fill="${C.res}"/>`);
    C.bands.forEach((b, i) => parts.push(`<rect x="${x - 16 + i * 10}" y="${y - 10}" width="5" height="20" fill="${b}"/>`));
  }
  // The wave: square from the chip's output, smoothing into a sine toward the speaker.
  const start = cx + 60;
  const end = 1180;
  const mid = 400;
  const a = 34;
  const period = 110;
  const sq: string[] = [];
  const sn: string[] = [];
  for (let x = start; x <= end; x += 2) {
    const t = (x - start) / (end - start); // 0 at the chip, 1 at the speaker
    const ph = ((x - start) / period) * 2 * Math.PI;
    const s = Math.sin(ph);
    // Blend a sharp square toward a pure sine as it travels.
    const k = 1 + 18 * (1 - t) ** 2;
    const v = Math.tanh(k * s) / Math.tanh(k);
    (t < 0.6 ? sq : sn).push(`${x} ${(mid - a * v).toFixed(1)}`);
  }
  sn.unshift(sq[sq.length - 1]);
  parts.push(`<path d="M${sq.join(' L')}" stroke="${C.wave}" stroke-width="12" fill="none" opacity="0.25" stroke-linejoin="round"/>`, `<path d="M${sq.join(' L')}" stroke="${C.wave}" stroke-width="5" fill="none" stroke-linejoin="round"/>`);
  parts.push(`<path d="M${sn.join(' L')}" stroke="${C.sine}" stroke-width="12" fill="none" opacity="0.25"/>`, `<path d="M${sn.join(' L')}" stroke="${C.sine}" stroke-width="5" fill="none"/>`);
  // The speaker at the right.
  const sx = 1260;
  parts.push(`<circle cx="${sx}" cy="${mid}" r="70" fill="${C.speaker}"/><circle cx="${sx}" cy="${mid}" r="50" fill="${C.cone}"/><circle cx="${sx}" cy="${mid}" r="16" fill="${C.speaker}"/>`);
  for (let i = 1; i <= 3; i++) parts.push(`<path d="M${sx + 80 + i * 16} ${mid - 30 - i * 8} Q${sx + 96 + i * 20} ${mid} ${sx + 80 + i * 16} ${mid + 30 + i * 8}" stroke="${C.sine}" stroke-width="3" fill="none" opacity="${(0.8 - i * 0.2).toFixed(1)}" stroke-linecap="round"/>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.boardTop}"/><stop offset="0.6" stop-color="${C.board}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="17"/><feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.08  0 0 0 0 0.1  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
