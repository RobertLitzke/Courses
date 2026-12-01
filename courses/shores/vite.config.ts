import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite): the page with everything inlined,
// the same page again as dist/shores.html for Settings' download link, and
// a service worker entry. Photos sit in dist/photos/; the site's service
// worker keeps them for offline.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5590,
    // One of several courses on the site, in its folder: the site's build
    // (tools/build-site.mjs at the repo's root) writes the one service worker.
    inSite: true,
    // The site's encyclopedia, shared by every course (didactics/encyclopedia),
    // and the bridges from the catalog's map, drawn in each course's tree.
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'shores.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'Shores that move',
      short_name: 'Shores',
      description: 'Four lessons on the life of shores that earthquakes lift and drop, from Alaska and Chile to the Washington coast.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#17403a',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
