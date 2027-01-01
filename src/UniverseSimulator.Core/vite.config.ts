import { defineConfig } from 'vite';
import { listSiteFiles } from './scripts/site-files.mjs';

export default defineConfig({
  base: './',
  // the folder can be a link, see run-vite.mjs
  resolve: { preserveSymlinks: true },
  plugins: [listSiteFiles()],
});
