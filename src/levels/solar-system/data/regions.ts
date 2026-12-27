import type { Region } from '../../../engine/level';
import { MILKY_WAY_FACTS, REGION_NAMES } from '../../shared/regions';

export const HOME_REGION_ID = 'solar-system';

// radii in scene units at the logarithmic scale, see DisplayScale.distance()
export const REGIONS: readonly Region[] = [
  {
    id: 'everything', name: REGION_NAMES.everything, radius: 200,
    description: 'Das beobachtbare Universum. Bisher sind hier nur Entfernungen von der Sonne eingezeichnet.',
    facts: [
      { label: 'Durchmesser', value: '93 Mrd. Lichtjahre' },
      { label: 'Alter', value: '13,8 Mrd. Jahre' },
    ],
  },
  {
    id: HOME_REGION_ID, name: REGION_NAMES.solarSystem, radius: 31,
    description: 'Die Sonne und alles, was um sie kreist.',
    facts: [
      { label: 'Planeten', value: '8' },
      { label: 'Alter', value: '4,6 Mrd. Jahre' },
      { label: 'Sonne bis Neptun', value: '30 AE' },
      { label: 'Licht bis Neptun', value: 'rund 4 h 10 min' },
    ],
  },
  {
    id: 'milky-way', name: REGION_NAMES.milkyWay, radius: 125,
    description: 'Unsere Heimatgalaxie, hier nur als Entfernungen von der Sonne. Zur Galaxie selbst führt „Milchstraße“ im Menü.',
    facts: MILKY_WAY_FACTS,
  },
];
