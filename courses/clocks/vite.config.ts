import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite), as in every course on the site.
// Clocks is a bridge between Botany and Geology (catalog/map.json, bridge
// "clocks"): a short course of its own, on no shelf of its own.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5730,
    inSite: true,
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'clocks.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'Clocks in living things',
      short_name: 'Clocks',
      description: 'Tree rings and lichens that date earthquakes and glaciers to the year.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#3b3128',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
