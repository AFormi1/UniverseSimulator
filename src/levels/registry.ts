import type { Level } from '../engine/level';

interface LevelEntry {
  readonly name: string;
  load(): Promise<Level>;
}

// ordered from the innermost to the outermost level
export const LEVELS: readonly [LevelEntry, ...LevelEntry[]] = [
  {
    name: 'Sonnensystem',
    load: () => import('./solar-system').then((module) => module.createSolarSystem()),
  },
];
