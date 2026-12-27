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
  // has the Milky Way in its middle
  cosmos: async () => {
    const { createCosmos } = await import('./cosmos');
    return createCosmos(await loadLevel('milky-way'));
  },
};

export const OUTERMOST_REGION_ID = 'everything';

// from small to large after the first one
export const REGION_LINKS: readonly RegionLink[] = [
  { id: OUTERMOST_REGION_ID, name: REGION_NAMES.everything, levelId: 'solar-system' },
  { id: 'solar-system', name: REGION_NAMES.solarSystem, levelId: 'solar-system' },
  { id: 'milky-way', name: REGION_NAMES.milkyWay, levelId: 'milky-way' },
  { id: 'andromeda', name: 'Andromeda', levelId: 'cosmos', targetId: 'M31' },
  { id: 'local-group', name: REGION_NAMES.localGroup, levelId: 'cosmos' },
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

// The Milky Way and the Local Group have true distances and lie in the middle of the solar system level, which is
// logarithmic there: zooming out leads through them and on to the rest of the universe. The ranges of the way in and
// the way out differ a little, which keeps the level from changing back and forth.
const GALAXY_MIN_VIEW = 10;
const GALAXY_MAX_VIEW = 300e3;
const LOCAL_GROUP_MAX_VIEW = 10e6;
const GALAXY_MIDDLE_VIEW = Math.sqrt(GALAXY_MIN_VIEW * GALAXY_MAX_VIEW);

// from the outside in where a fast zoom could skip a level
export const PASSAGES: readonly Passage[] = [
  {
    fromLevelId: 'solar-system', minLightYears: GALAXY_MIN_VIEW, maxLightYears: GALAXY_MIDDLE_VIEW,
    toLevelId: 'milky-way', toTargetId: 'Sonne', isInward: false,
  },
  {
    fromLevelId: 'solar-system', minLightYears: GALAXY_MAX_VIEW, maxLightYears: LOCAL_GROUP_MAX_VIEW,
    aroundTargetId: 'Sun', toLevelId: 'cosmos', toTargetId: 'MilkyWay', isInward: true,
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
    toLevelId: 'cosmos', toTargetId: 'MilkyWay', isInward: false,
  },
  {
    fromLevelId: 'cosmos', minLightYears: 0, maxLightYears: GALAXY_MAX_VIEW,
    aroundTargetId: 'MilkyWay', toLevelId: 'milky-way', toTargetId: 'Sonne', isInward: true,
  },
  {
    fromLevelId: 'cosmos', minLightYears: LOCAL_GROUP_MAX_VIEW * 1.2, maxLightYears: Infinity,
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
