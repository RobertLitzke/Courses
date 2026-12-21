// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a river winding out of forested hills into the Salish Sea at
// sunset. A deep teal sky fills the top, where the title sits, warming to
// orange behind a low sun at the right. Blue mountains, then green hills
// dark with firs, run across the middle; a river comes out of them below the
// title, widening as it bends toward the viewer, and meets a sea of wave
// lines along the foot. A phone sees the middle third (xMidYMax slice), a
// desktop the sun and the hills to each side.

const W = 1440;
const H = 520;

const C = {
  skyTop: '#0a2a36',
  sky: '#0c3a48',
  dusk: '#c0603a',
  sun: '#f0b04a',
  mountain: '#2f5a6a',
  hillFar: '#2f6a46',
  hillNear: '#3f7a3a',
  fir: '#1a3a26',
  river: '#5ab0c0',
  riverLight: '#8fd0d8',
  sea: '#1e6a80',
  wave: '#cfe6dc',
};

/** A fir: a narrow triangle `h` tall, its base at (x, y). */
const fir = (x: number, y: number, h: number) => `<path d="M${x - h * 0.22} ${y} L${x} ${y - h} L${x + h * 0.22} ${y} Z"/>`;

/** The river mouth as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  parts.push(`<circle cx="1110" cy="300" r="110" fill="${C.sun}" opacity="0.18"/>`, `<circle cx="1110" cy="300" r="52" fill="${C.sun}"/>`);
  // Mountains, then two ranges of hills with firs along their crests.
  parts.push(`<path d="M0 310 L120 250 L240 300 L380 230 L520 300 L640 270 L760 310 L900 240 L1040 312 L1240 250 L1440 300 V${H} H0 Z" fill="${C.mountain}"/>`);
  parts.push(`<path d="M0 330 C160 300 340 320 520 336 C640 346 700 348 760 344 C900 334 1080 300 1260 316 C1340 322 1400 330 1440 326 V${H} H0 Z" fill="${C.hillFar}"/>`);
  const firs: string[] = [];
  for (let x = 0, i = 0; x < W; x += 22, i++) {
    if (x > 640 && x < 800) continue;
    const y = x < 720 ? 336 - Math.sin(x / 200) * 14 : 320 + Math.sin(x / 180) * 10;
    firs.push(fir(x, y + 4, 26 + ((i * 17) % 14)));
  }
  parts.push(`<g fill="${C.fir}">${firs.join('')}</g>`);
  parts.push(`<path d="M0 380 C200 360 420 370 600 384 C660 388 700 390 720 388 C860 376 1100 352 1440 372 V${H} H0 Z" fill="${C.hillNear}"/>`);
  // The river: out of the gap in the hills, bending and widening toward the sea.
  parts.push(
    `<path d="M712 340 C700 352 690 360 700 372 C716 390 740 398 720 414 C690 436 560 444 560 470 L900 470 C880 444 790 432 780 414 C770 398 760 384 740 370 C732 362 724 352 728 340 Z" fill="${C.river}"/>`,
    `<path d="M716 360 C712 372 722 384 732 394 M700 430 C660 440 620 448 610 462 M800 440 C830 448 850 456 860 464" stroke="${C.riverLight}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>`,
  );
  // The sea along the foot, in rows of waves.
  parts.push(`<rect y="460" width="${W}" height="${H - 460}" fill="${C.sea}"/>`);
  for (let row = 0; row < 4; row++) {
    const y = 470 + row * 14;
    let d = `M${-20 + (row % 2) * 20} ${y}`;
    for (let x = -20 + (row % 2) * 20; x < W + 40; x += 40) d += ` q10 -6 20 0 t20 0`;
    parts.push(`<path d="${d}" stroke="${C.wave}" stroke-width="2.4" fill="none" opacity="${0.75 - row * 0.12}"/>`);
  }
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.38" stop-color="${C.sky}"/><stop offset="0.62" stop-color="${C.dusk}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="6"/><feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.1  0 0 0 0 0.12  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
