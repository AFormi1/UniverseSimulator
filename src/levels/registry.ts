import type { Level, RegionLink } from '../engine/level';
import { REGION_NAMES } from './shared/regions';

// ordered from the innermost to the outermost level
const LEVEL_LOADERS: Record<string, () => Promise<Level>> = {
  'solar-system': () => import('./solar-system').then((module) => module.createSolarSystem()),
  'milky-way': () => import('./milky-way').then((module) => module.createMilkyWay()),
};

export const REGION_LINKS: readonly RegionLink[] = [
  { id: 'everything', name: REGION_NAMES.everything, levelId: 'solar-system' },
  { id: 'solar-system', name: REGION_NAMES.solarSystem, levelId: 'solar-system' },
  { id: 'milky-way', name: REGION_NAMES.milkyWay, levelId: 'milky-way' },
];

const loadedLevels = new Map<string, Level>();

// a level is only built once and kept
export async function loadLevel(levelId: string): Promise<Level> {
  const level = loadedLevels.get(levelId) ?? (await LEVEL_LOADERS[levelId]());
  loadedLevels.set(levelId, level);
  return level;
}
