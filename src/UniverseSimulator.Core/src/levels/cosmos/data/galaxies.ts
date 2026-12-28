import { LANDMARKS, type Landmark } from '../../milky-way/data/landmarks';

export const MILKY_WAY_ID = 'MilkyWay';
const ANDROMEDA_ID = 'M31';

export interface SpiralDisc {
  // unit vector in catalogue axes, the disc turns counterclockwise around it
  readonly spinAxis: readonly [toCenter: number, withRotation: number, north: number];
  readonly armCount: number;
  readonly pitchDeg: number;
  // share of the stars in a ring, and its radius as a share of the galaxy's
  readonly ringStrength: number;
  readonly ringRadius: number;
  // in light-years
  readonly bulgeRadius: number;
}

export interface CosmosTarget extends Landmark {
  // the galaxy it belongs to
  readonly hostId?: string;
  readonly disc?: SpiralDisc;
  // the picture comes from the Milky Way level or the catalogue of galaxies
  readonly isDrawnElsewhere?: boolean;
  // how far away the camera looks at it, in radii, instead of the usual distance
  readonly closeUpRadii?: number;
}

const MAGELLANIC_CLOUDS: readonly CosmosTarget[] = LANDMARKS.filter(({ id }) => id === 'LMC' || id === 'SMC').map(
  (landmark) => ({ ...landmark, hostId: MILKY_WAY_ID, isDrawnElsewhere: true }),
);

export const GALAXIES: readonly CosmosTarget[] = [
  {
    id: MILKY_WAY_ID, name: 'Milchstraße', type: 'Spiralgalaxie', color: '#ffe2b0', look: 'elliptical', galactic: [0, 0, 0], radius: 52000,
    description: 'Unsere Heimat. Zoome hinein, dann geht es zurück zur Sonne.',
    facts: [
      { label: 'Durchmesser', value: 'rund 100 000 Lichtjahre' },
      { label: 'Sterne', value: '100 bis 400 Mrd.' },
    ],
    isDrawnElsewhere: true,
  },
  {
    id: ANDROMEDA_ID, name: 'Andromedagalaxie', type: 'Spiralgalaxie', color: '#ffe0b8', look: 'elliptical', galactic: [121.174, -21.573, 2.5e6],
    radius: 76000,
    description:
      'Die größte Galaxie der Lokalen Gruppe. In dunklen Nächten siehst du sie mit freiem Auge als blassen Fleck. Ihr Licht war 2,5 Mio. Jahre unterwegs.',
    distanceText: 'rund 2,5 Mio. Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 150 000 Lichtjahre' },
      { label: 'Sterne', value: 'rund 1 Billion' },
      { label: 'Kommt näher mit', value: 'rund 110 km/s' },
      { label: 'Zusammenstoß mit uns', value: 'möglich, in Mrd. Jahren' },
    ],
    // from position angle 38° and inclination 77.5°, the north-west is the near side
    disc: {
      spinAxis: [-0.4153, -0.7566, -0.505], armCount: 2, pitchDeg: 9, ringStrength: 0.8, ringRadius: 0.44, bulgeRadius: 11000,
    },
  },
  {
    id: 'M33', name: 'Dreiecksgalaxie', type: 'Spiralgalaxie', color: '#bcd0ff', look: 'elliptical', galactic: [133.61, -31.331, 2.73e6],
    radius: 30000,
    description: 'Die drittgrößte Galaxie der Lokalen Gruppe. In ihren lockeren Armen entstehen viele neue Sterne.',
    distanceText: 'rund 2,7 Mio. Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 60 000 Lichtjahre' },
      { label: 'Sterne', value: 'rund 40 Mrd.' },
    ],
    // from position angle 23° and inclination 54°
    disc: {
      spinAxis: [0.1667, 0.9725, -0.1626], armCount: 3, pitchDeg: 24, ringStrength: 0, ringRadius: 0.5, bulgeRadius: 2500,
    },
  },
  ...MAGELLANIC_CLOUDS,
  {
    id: 'M32', name: 'M32', type: 'Zwerggalaxie', color: '#ffd9a0', look: 'elliptical', galactic: [121.15, -21.976, 2.52e6], radius: 4000,
    hostId: ANDROMEDA_ID,
    description: 'Klein, rund und sehr dicht. Vermutlich hat Andromeda ihr die äußeren Sterne entrissen.',
    distanceText: 'rund 2,5 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Elliptische Zwerggalaxie' }],
  },
  {
    id: 'M110', name: 'M110', type: 'Zwerggalaxie', color: '#ffdcb0', look: 'elliptical', galactic: [120.718, -21.138, 2.73e6], radius: 8500,
    hostId: ANDROMEDA_ID,
    description: 'Begleiterin von Andromeda, im Fernrohr gleich neben ihr zu sehen.',
    distanceText: 'rund 2,7 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Elliptische Zwerggalaxie' }],
  },
  {
    id: 'NGC185', name: 'NGC 185', type: 'Zwerggalaxie', color: '#ffd8a8', look: 'elliptical', galactic: [120.792, -14.484, 2.12e6], radius: 5000,
    hostId: ANDROMEDA_ID,
    description: 'Kleine Begleiterin von Andromeda, aus fast nur alten Sternen.',
    distanceText: 'rund 2,1 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Zwerggalaxie' }],
  },
  {
    id: 'NGC147', name: 'NGC 147', type: 'Zwerggalaxie', color: '#ffd8a8', look: 'elliptical', galactic: [119.816, -14.254, 2.4e6], radius: 7000,
    hostId: ANDROMEDA_ID,
    description: 'Andromeda zieht an ihr: Ihre Sterne sind zu langen Schweifen auseinandergezogen.',
    distanceText: 'rund 2,4 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Zwerggalaxie' }],
  },
  {
    id: 'IC10', name: 'IC 10', type: 'Zwerggalaxie', color: '#a9c4ff', look: 'galaxy', galactic: [118.973, -3.341, 2.51e6], radius: 4000,
    hostId: ANDROMEDA_ID,
    description: 'Hier entstehen gerade ungewöhnlich viele Sterne. Von uns aus liegt sie hinter dem Staub der Milchstraße.',
    distanceText: 'rund 2,5 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Unregelmäßige Zwerggalaxie' }],
  },
  {
    id: 'Fornax', name: 'Fornax-Zwerggalaxie', type: 'Zwerggalaxie', color: '#ffd9ac', look: 'elliptical', galactic: [237.251, -65.663, 465000],
    radius: 4000, hostId: MILKY_WAY_ID,
    description: 'Begleiterin der Milchstraße. Obwohl sie so klein ist, hat sie eigene Kugelsternhaufen.',
    facts: [{ label: 'Art', value: 'Zwerggalaxie' }],
  },
  {
    id: 'Leo1', name: 'Leo I', type: 'Zwerggalaxie', color: '#ffd9ac', look: 'elliptical', galactic: [225.985, 49.11, 842000], radius: 2500,
    hostId: MILKY_WAY_ID,
    description: 'Eine der fernsten Begleiterinnen der Milchstraße.',
    facts: [{ label: 'Art', value: 'Zwerggalaxie' }],
  },
  {
    id: 'NGC6822', name: 'Barnards Galaxie', type: 'Zwerggalaxie', color: '#b4caff', look: 'galaxy', galactic: [25.351, -18.389, 1.86e6], radius: 6500,
    description: 'An ihr erkannte Edwin Hubble 1925, dass es außer der Milchstraße noch andere Galaxien gibt.',
    distanceText: 'rund 1,9 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Unregelmäßige Zwerggalaxie' }],
  },
  {
    id: 'IC1613', name: 'IC 1613', type: 'Zwerggalaxie', color: '#b4caff', look: 'galaxy', galactic: [129.738, -60.577, 2.38e6], radius: 6500,
    description: 'Sie enthält kaum Staub, deshalb lassen sich ihre Sterne besonders gut messen.',
    distanceText: 'rund 2,4 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Unregelmäßige Zwerggalaxie' }],
  },
  {
    id: 'WLM', name: 'WLM', type: 'Zwerggalaxie', color: '#b4caff', look: 'galaxy', galactic: [75.864, -73.624, 3.23e6], radius: 5000,
    description: 'Einsam am Rand der Lokalen Gruppe, weit weg von allen anderen Galaxien.',
    distanceText: 'rund 3,2 Mio. Lichtjahre',
    facts: [{ label: 'Art', value: 'Unregelmäßige Zwerggalaxie' }],
  },
];
