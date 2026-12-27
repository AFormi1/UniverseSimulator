import type { Region } from '../../../engine/level';
import { REGION_NAMES } from '../../shared/regions';

export const HOME_REGION_ID = 'solar-system';

// radii in scene units at the logarithmic scale, see DisplayScale.distance()
export const REGIONS: readonly Region[] = [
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
];
