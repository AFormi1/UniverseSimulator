import type { Level } from '../engine/level';

interface LevelEntry {
  load(): Promise<Level>;
}

// ordered from the innermost to the outermost level
export const LEVELS: readonly [LevelEntry, ...LevelEntry[]] = [
  {
    load: () => import('./solar-system').then((module) => module.createSolarSystem()),
  },
];
