import type { Region } from '../../../engine/level';

export const HOME_REGION_ID = 'solar-system';

// radii in scene units at the logarithmic scale, see DisplayScale.distance()
export const REGIONS: readonly Region[] = [
  {
    id: 'everything', name: 'Alles', radius: 200,
    description: 'Das beobachtbare Universum. Bisher sind hier nur Entfernungen von der Sonne eingezeichnet.',
    facts: [
      { label: 'Durchmesser', value: '93 Mrd. Lichtjahre' },
      { label: 'Alter', value: '13,8 Mrd. Jahre' },
    ],
  },
  {
    id: HOME_REGION_ID, name: 'Unser Sonnensystem', radius: 31,
    description: 'Die Sonne und alles, was um sie kreist.',
    facts: [
      { label: 'Planeten', value: '8' },
      { label: 'Alter', value: '4,6 Mrd. Jahre' },
      { label: 'Sonne bis Neptun', value: '30 AE' },
      { label: 'Licht bis Neptun', value: 'rund 4 h 10 min' },
    ],
  },
  {
    id: 'milky-way', name: 'Milchstraße', radius: 125,
    description: 'Unsere Heimatgalaxie. Bisher sind hier nur Entfernungen von der Sonne eingezeichnet.',
    facts: [
      { label: 'Durchmesser', value: 'rund 100 000 Lichtjahre' },
      { label: 'Sterne', value: '100 bis 400 Mrd.' },
      { label: 'Sonne bis Zentrum', value: 'rund 26 700 Lichtjahre' },
      { label: 'Umlauf der Sonne', value: 'rund 230 Mio. Jahre' },
    ],
  },
];
