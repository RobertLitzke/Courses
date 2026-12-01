import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite): the page with everything inlined,
// the same page again as dist/finance.html for Settings' download link, and a
// service worker entry. The course has no photos; its figures are all drawn.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5510,
    // One of several courses on the site, in its folder: the site's build
    // (tools/build-site.mjs at the repo's root) writes the one service worker.
    inSite: true,
    // The site's encyclopedia, shared by every course (didactics/encyclopedia),
    // and the bridges from the catalog's map, drawn in each course's tree.
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'finance.html',
    manifest: {
      name: 'Money That Lasts: saving, spending and paying less tax',
      short_name: 'Money',
      description: 'Illustrated lessons on how a portfolio is built, spent and taxed over a lifetime.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#3d1526',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
