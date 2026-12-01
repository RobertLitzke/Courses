import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite): the page with everything inlined,
// the same page again as dist/systems.html for Settings' download link, and
// a service worker entry. Photos sit in dist/photos/; the site's service
// worker keeps them for offline.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5560,
    // One of several courses on the site, in its folder: the site's build
    // (tools/build-site.mjs at the repo's root) writes the one service worker.
    inSite: true,
    // The site's encyclopedia, shared by every course (didactics/encyclopedia),
    // and the bridges from the catalog's map, drawn in each course's tree.
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'systems.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'Systems at Scale',
      short_name: 'Systems',
      description: 'Short illustrated lessons on how large computer systems are designed, told through the real ones.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#1c2a40',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
