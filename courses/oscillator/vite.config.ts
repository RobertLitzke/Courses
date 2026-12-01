import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite): the page with everything inlined,
// the same page again as dist/oscillator.html for Settings' download link, and
// a service worker entry.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5610,
    // One of several courses on the site, in its folder: the site's build
    // (tools/build-site.mjs at the repo's root) writes the one service worker.
    inSite: true,
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'oscillator.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'Building an oscillator',
      short_name: 'Oscillator',
      description: 'A bridge between Circuitry and Synthesizers: a 555 timer, a capacitor and a speaker, simulated and played as you read.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#141d24',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
