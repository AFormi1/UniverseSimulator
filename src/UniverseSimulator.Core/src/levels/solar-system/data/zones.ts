import type { Fact, FocusTarget } from '../../../engine/level';

// a belt or cloud of countless small bodies all around the Sun
export interface Zone extends FocusTarget {
  readonly innerAu: number;
  readonly outerAu: number;
  // from the Sun to its name
  readonly labelDirection: readonly [x: number, y: number, z: number];
  readonly facts: readonly Fact[];
}

export const ASTEROID_BELT_ID = 'AsteroidBelt';
export const KUIPER_BELT_ID = 'KuiperBelt';
export const OORT_CLOUD_ID = 'OortCloud';

export const OORT_CLOUD: Zone = {
  id: OORT_CLOUD_ID, name: 'Oortsche Wolke', type: 'Kometenwolke (vermutet)', color: '#a9c8ec',
  innerAu: 2000, outerAu: 100000, labelDirection: [0.7, 0.35, -0.5], isAroundCenter: true, needsDefaultScale: true,
  description:
    'Eine riesige Hülle aus eisigen Brocken rund um das ganze Sonnensystem. Gesehen hat sie noch niemand: Jan Oort schloss 1950 aus den Bahnen langperiodischer Kometen auf sie.',
  facts: [
    { label: 'Abstand zur Sonne', value: 'rund 2 000 bis 100 000 AE' },
    { label: 'Körper', value: 'vermutlich Hunderte Milliarden' },
    { label: 'Voyager 1 erreicht sie', value: 'in rund 300 Jahren' },
    { label: 'Und verlässt sie', value: 'nach etwa 30 000 Jahren' },
  ],
};

export const ZONES: readonly Zone[] = [
  {
    id: ASTEROID_BELT_ID, name: 'Asteroidengürtel', type: 'Gürtel aus Asteroiden', color: '#c9b196',
    innerAu: 2.1, outerAu: 3.3, labelDirection: [0.321, 0, -0.947], isAroundCenter: true,
    description:
      'Gesteinsbrocken zwischen Mars und Jupiter, übrig von der Entstehung der Planeten. In Wahrheit liegen sie so weit auseinander, dass Raumsonden einfach hindurchfliegen.',
    facts: [
      { label: 'Abstand zur Sonne', value: 'rund 2,1 bis 3,3 AE' },
      { label: 'Größer als 1 km', value: 'geschätzt 1,1 bis 1,9 Mio.' },
      { label: 'Masse zusammen', value: 'weniger als der Mond' },
      { label: 'Größter Körper', value: 'Ceres' },
    ],
  },
  {
    id: KUIPER_BELT_ID, name: 'Kuipergürtel', type: 'Gürtel aus Eiskörpern', color: '#b9c4d6',
    innerAu: 30, outerAu: 50, labelDirection: [-0.947, 0, -0.321], isAroundCenter: true,
    description: 'Ein breiter Ring aus eisigen Körpern hinter Neptun. Pluto war der erste, den man dort fand.',
    facts: [
      { label: 'Abstand zur Sonne', value: 'rund 30 bis 50 AE' },
      { label: 'Bekannte Körper', value: 'über 2 000' },
      { label: 'Größer als 100 km', value: 'geschätzt Hunderttausende' },
      { label: 'Masse zusammen', value: 'höchstens ein Zehntel der Erde' },
    ],
  },
  OORT_CLOUD,
];
