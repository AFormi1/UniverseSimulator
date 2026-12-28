import type { FocusTarget, Level, Passage, RegionLink, SearchEntry } from '../engine/level';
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

export const OUTERMOST_REGION_ID = 'observable-universe';

// from small to large, the menu numbers them
export const REGION_LINKS: readonly RegionLink[] = [
  { id: 'earth', name: 'Erde', levelId: 'solar-system', targetId: 'Earth' },
  { id: 'solar-system', name: REGION_NAMES.solarSystem, levelId: 'solar-system', type: 'Planetensystem' },
  { id: 'milky-way', name: REGION_NAMES.milkyWay, levelId: 'milky-way', type: 'Spiralgalaxie' },
  { id: 'local-group', name: REGION_NAMES.localGroup, levelId: 'cosmos', type: 'Galaxiengruppe' },
  { id: 'virgo-supercluster', name: REGION_NAMES.virgoSupercluster, levelId: 'cosmos', type: 'Superhaufen' },
  { id: 'laniakea', name: 'Laniakea', levelId: 'cosmos', targetId: 'Laniakea' },
  { id: 'nearby-universe', name: REGION_NAMES.nearbyUniverse, levelId: 'cosmos' },
  { id: 'cosmic-web', name: REGION_NAMES.cosmicWeb, levelId: 'cosmos' },
  { id: OUTERMOST_REGION_ID, name: REGION_NAMES.observableUniverse, levelId: 'cosmos' },
];

// Everything that can be opened, from near to far. The levels themselves are not needed for that, only their lists.
export async function loadSearchEntries(): Promise<SearchEntry[]> {
  const [{ BODIES }, { SATELLITES }, { SITES }, { ZONES }, { MEMBERS }, { LANDMARKS }, { COSMOS_TARGETS }, { COSMOS_REGIONS }] = await Promise.all([
    import('./solar-system/data/bodies'),
    import('./solar-system/data/satellites'),
    import('./solar-system/data/sites'),
    import('./solar-system/data/zones'),
    import('./alpha-centauri/data'),
    import('./milky-way/data/landmarks'),
    import('./cosmos/data/targets'),
    import('./cosmos/data/regions'),
  ]);
  const listTargets = (levelId: string, targets: readonly FocusTarget[], parentName: string): SearchEntry[] =>
    targets.map(({ id, name, type, color, regionId }) => ({
      id, name, type, color, levelId, targetId: id,
      parentName: COSMOS_REGIONS.find((region) => region.id === regionId)?.name ?? parentName,
    }));
  const entries = [
    // links to a target are left to its level, which also knows its colour and region
    ...REGION_LINKS.filter(({ targetId }) => !targetId).map((link) => ({ ...link, parentName: '' })),
    ...listTargets('solar-system', [...BODIES, ...SATELLITES, ...SITES, ...ZONES], REGION_NAMES.solarSystem),
    ...listTargets('alpha-centauri', MEMBERS, REGION_NAMES.alphaCentauri),
    ...listTargets('milky-way', LANDMARKS, REGION_NAMES.milkyWay),
    ...listTargets('cosmos', COSMOS_TARGETS, REGION_NAMES.localGroup),
  ];
  // some are in two levels, the first one shows them better
  const names = new Set<string>();
  return entries.filter(({ name }) => !names.has(name) && names.add(name));
}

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

// Zooming out leads from the solar system to the Milky Way around the Sun and on to the galaxies around that. The
// ranges of the way in and the way out differ a little, which keeps the level from changing back and forth.
const GALAXY_MIN_VIEW = 10;
const GALAXY_MAX_VIEW = 300e3;

export const PASSAGES: readonly Passage[] = [
  {
    fromLevelId: 'solar-system', minLightYears: GALAXY_MIN_VIEW, maxLightYears: Infinity,
    toLevelId: 'milky-way', toTargetId: 'Sonne', isInward: false,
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
    fromLevelId: 'milky-way', minLightYears: 0, maxLightYears: 0.5,
    aroundTargetId: 'AlphaCen', toLevelId: 'alpha-centauri', toTargetId: 'center', isInward: true,
  },
  {
    fromLevelId: 'alpha-centauri', minLightYears: 0.8, maxLightYears: Infinity,
    toLevelId: 'milky-way', toTargetId: 'AlphaCen', isInward: false,
  },
];
