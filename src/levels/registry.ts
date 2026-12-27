import type { Level, Passage, RegionLink } from '../engine/level';
import { REGION_NAMES } from './shared/regions';

const LEVEL_LOADERS: Record<string, () => Promise<Level>> = {
  'solar-system': () => import('./solar-system').then((module) => module.createSolarSystem()),
  'milky-way': () => import('./milky-way').then((module) => module.createMilkyWay()),
  // drawn into the Milky Way
  'alpha-centauri': async () => {
    const { createAlphaCentauri } = await import('./alpha-centauri');
    return createAlphaCentauri(await loadLevel('milky-way'));
  },
};

export const REGION_LINKS: readonly RegionLink[] = [
  { id: 'everything', name: REGION_NAMES.everything, levelId: 'solar-system' },
  { id: 'solar-system', name: REGION_NAMES.solarSystem, levelId: 'solar-system' },
  { id: 'alpha-centauri', name: REGION_NAMES.alphaCentauri, levelId: 'alpha-centauri' },
  { id: 'milky-way', name: REGION_NAMES.milkyWay, levelId: 'milky-way' },
];

const levels = new Map<string, Promise<Level>>();

// a level is only built once and kept
export function loadLevel(levelId: string): Promise<Level> {
  const known = levels.get(levelId);
  if (known) return known;
  const level = LEVEL_LOADERS[levelId]();
  levels.set(levelId, level);
  // the next call tries again
  level.catch(() => levels.delete(levelId));
  return level;
}

// The Milky Way has true distances and lies in the middle of the solar system level, which is logarithmic there:
// zooming out leads through it and on to the rest of the universe. The ranges of the way in and the way out differ a
// little, which keeps the level from changing back and forth.
const GALAXY_MIN_VIEW = 10;
const GALAXY_MAX_VIEW = 300e3;
const GALAXY_MIDDLE_VIEW = Math.sqrt(GALAXY_MIN_VIEW * GALAXY_MAX_VIEW);

export const PASSAGES: readonly Passage[] = [
  {
    fromLevelId: 'solar-system', minLightYears: GALAXY_MIN_VIEW, maxLightYears: GALAXY_MIDDLE_VIEW,
    toLevelId: 'milky-way', toTargetId: 'Sonne', isInward: false,
  },
  {
    fromLevelId: 'solar-system', minLightYears: GALAXY_MIDDLE_VIEW, maxLightYears: GALAXY_MAX_VIEW,
    aroundTargetId: 'Sun', toLevelId: 'milky-way', toTargetId: 'Sonne', isInward: true,
  },
  {
    fromLevelId: 'milky-way', minLightYears: 0, maxLightYears: GALAXY_MIN_VIEW / 1.2,
    aroundTargetId: 'Sonne', toLevelId: 'solar-system', toTargetId: 'Sun', isInward: true,
  },
  {
    fromLevelId: 'milky-way', minLightYears: GALAXY_MAX_VIEW * 1.2, maxLightYears: Infinity,
    toLevelId: 'solar-system', toTargetId: 'Sun', isInward: false,
  },
  {
    fromLevelId: 'milky-way', minLightYears: 0, maxLightYears: 0.5,
    aroundTargetId: 'AlphaCen', toLevelId: 'alpha-centauri', toTargetId: 'center', isInward: true,
  },
  {
    fromLevelId: 'alpha-centauri', minLightYears: 0.8, maxLightYears: Infinity,
    toLevelId: 'milky-way', toTargetId: 'AlphaCen', isInward: false,
  },
];
