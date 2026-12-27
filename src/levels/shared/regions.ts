import type { Fact } from '../../engine/level';

export const REGION_NAMES = {
  solarSystem: 'Sonnensystem',
  milkyWay: 'Milchstraße',
  alphaCentauri: 'Alpha Centauri',
  localGroup: 'Lokale Gruppe',
  virgoSupercluster: 'Virgo-Superhaufen',
  nearbyUniverse: 'Nahes Universum',
  cosmicWeb: 'Kosmisches Netz',
  observableUniverse: 'Beobachtbares Universum',
};

export const MILKY_WAY_FACTS: readonly Fact[] = [
  { label: 'Durchmesser', value: 'rund 100 000 Lichtjahre' },
  { label: 'Sterne', value: '100 bis 400 Mrd.' },
  { label: 'Sonne bis Zentrum', value: 'rund 26 700 Lichtjahre' },
  { label: 'Umlauf der Sonne', value: 'rund 230 Mio. Jahre' },
];
