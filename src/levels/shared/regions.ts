import type { Fact } from '../../engine/level';

export const REGION_NAMES = {
  everything: 'Alles',
  solarSystem: 'Unser Sonnensystem',
  milkyWay: 'Milchstraße',
  alphaCentauri: 'Alpha Centauri',
  localGroup: 'Lokale Gruppe',
};

export const MILKY_WAY_FACTS: readonly Fact[] = [
  { label: 'Durchmesser', value: 'rund 100 000 Lichtjahre' },
  { label: 'Sterne', value: '100 bis 400 Mrd.' },
  { label: 'Sonne bis Zentrum', value: 'rund 26 700 Lichtjahre' },
  { label: 'Umlauf der Sonne', value: 'rund 230 Mio. Jahre' },
];
