import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const LIST_NAME = 'site-files.json';

async function hashFiles(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  const paths = entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
  const hashes = await Promise.all(
    paths.map(async (path) => [
      relative(folder, path).split(sep).join('/'),
      createHash('sha256').update(await readFile(path)).digest('hex'),
    ]),
  );
  return Object.fromEntries(hashes.filter(([path]) => path !== LIST_NAME).sort(([a], [b]) => (a < b ? -1 : 1)));
}

// Lists every file of the finished site with its SHA-256. The Android app stores the site with it, see SiteStore.kt.
export function listSiteFiles() {
  let folder;
  return {
    name: 'list-site-files',
    apply: 'build',
    configResolved(config) {
      folder = join(config.root, config.build.outDir);
    },
    // public/ is copied by then too
    async closeBundle(error) {
      if (error) return;
      await writeFile(join(folder, LIST_NAME), JSON.stringify({ files: await hashFiles(folder) }));
    },
  };
}
