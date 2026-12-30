import { defineConfig } from 'vite';
import { listSiteFiles } from './scripts/site-files.mjs';

export default defineConfig({
  base: './',
  plugins: [listSiteFiles()],
});
