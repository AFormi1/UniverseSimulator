import { spawnSync } from 'node:child_process';
import { realpathSync, symlinkSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const LINK_PATH = join(homedir(), '.universe-simulator');

function readLinkedFolder() {
  try {
    return realpathSync(LINK_PATH);
  } catch {
    return undefined;
  }
}

// Vite cuts paths at "#", so a folder like "C#" is reached through a link without that character
function findSafeFolder(folder) {
  if (!folder.includes('#')) return folder;
  if (readLinkedFolder() !== realpathSync(folder)) {
    // the link may also point to a folder that was moved; a real folder is never deleted by this
    try {
      unlinkSync(LINK_PATH);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    symlinkSync(folder, LINK_PATH, 'junction');
  }
  return LINK_PATH;
}

const folder = findSafeFolder(join(import.meta.dirname, '..'));
// without these options Node.js would follow the link back to the real folder
const nodeOptions = ['--preserve-symlinks', '--preserve-symlinks-main'];
const vitePath = join(folder, 'node_modules', 'vite', 'bin', 'vite.js');
const { status } = spawnSync(process.execPath, [...nodeOptions, vitePath, ...process.argv.slice(2)], {
  cwd: folder,
  stdio: 'inherit',
});
process.exit(status ?? 1);
