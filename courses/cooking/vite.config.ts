import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite): the page with everything inlined,
// the same page again as dist/cooking.html for Settings' download link, and a
// service worker entry. Photos sit in dist/photos/.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5770,
    inSite: true,
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'cooking.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'Kitchen Theory',
      short_name: 'Kitchen Theory',
      description: 'Why recipes work: taste, heat, texture and planning.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#3d4521',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
