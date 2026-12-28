import type { FocusTarget } from '../../../engine/level';

export interface KeplerElements {
  readonly semiMajorAxisAu: number;
  readonly eccentricity: number;
  readonly inclinationDeg: number;
  readonly ascendingNodeDeg: number;
  readonly perihelionArgumentDeg: number;
  readonly perihelionDate: string;
}

export type JupiterMoonName = 'io' | 'europa' | 'ganymede' | 'callisto';

export type Orbit =
  | { readonly source: 'fixed' }
  | { readonly source: 'planet' }
  | { readonly source: 'kepler'; readonly elements: KeplerElements }
  | { readonly source: 'earth-moon' }
  | { readonly source: 'jupiter-moon'; readonly moon: JupiterMoonName };

// periods are sidereal
export type Spin =
  // pole and meridian come from Astronomy Engine
  | { readonly source: 'engine'; readonly periodDays: number }
  // pole and meridian at J2000 as published by the IAU
  | {
      readonly source: 'iau';
      readonly periodDays: number;
      readonly poleRightAscensionDeg: number;
      readonly poleDeclinationDeg: number;
      readonly meridianDeg: number;
    };

// a locked moon always shows the same side to its parent
export type Rotation = Spin | { readonly source: 'locked' };

export type Surface = 'rock' | 'bands' | 'gas' | 'earth' | 'star';

export interface CelestialBody extends FocusTarget {
  // the id of a planet or the Earth's moon is its name in Astronomy Engine
  readonly id: string;
  readonly radiusKm: number;
  // radius in scene units when bodies are enlarged
  readonly overviewSize: number;
  readonly periodDays?: number;
  readonly orbit: Orbit;
  readonly rotation?: Rotation;
  readonly surface: Surface;
  readonly palette: readonly [string, string, string];
  readonly patternScale: number;
  readonly hasPolarCap?: boolean;
  readonly hasGreatSpot?: boolean;
  readonly hasRings?: boolean;
  readonly hasTail?: boolean;
  readonly parentId?: string;
  // distance to the parent in parent radii when bodies are enlarged
  readonly moonDistance?: number;
}

export const SUN_ID = 'Sun';
export const EARTH_ID = 'Earth';

export const BODIES: readonly CelestialBody[] = [
  {
    id: SUN_ID, name: 'Sonne', type: 'Stern', color: '#ffd27a', radiusKm: 695700, overviewSize: 1.9,
    orbit: { source: 'fixed' },
    rotation: { source: 'engine', periodDays: 25.38 },
    surface: 'star', palette: ['#ff8a1f', '#ffd97a', '#fff3cf'], patternScale: 5,
    description: 'Unser Stern. In ihr stecken 99,8 % der Masse des ganzen Systems.',
  },
  {
    id: 'Mercury', name: 'Merkur', type: 'Planet', color: '#b9a797', radiusKm: 2439.7, overviewSize: 0.2, periodDays: 87.969,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 58.6462 },
    surface: 'rock', palette: ['#5f554d', '#a79788', '#d9cbbb'], patternScale: 4,
    description: 'Der schnellste Planet: Ein Jahr dauert nur 88 Tage.',
  },
  {
    id: 'Venus', name: 'Venus', type: 'Planet', color: '#f0d49a', radiusKm: 6051.8, overviewSize: 0.34, periodDays: 224.701,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 243.0185 },
    surface: 'gas', palette: ['#c99a55', '#efd9a4', '#fff2d0'], patternScale: 2.2,
    description: 'Heißester Planet, rund 465 °C unter dichten Wolken.',
  },
  {
    id: EARTH_ID, name: 'Erde', type: 'Planet', color: '#6fb4ff', radiusKm: 6371, overviewSize: 0.36, periodDays: 365.256,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 0.99727 },
    surface: 'earth', palette: ['#3d7fd6', '#ffffff', '#ffffff'], patternScale: 3,
    description: 'Zuhause. Tag, Nacht und Drehung entsprechen dem gewählten Zeitpunkt.',
  },
  {
    id: 'Mars', name: 'Mars', type: 'Planet', color: '#ff8a5c', radiusKm: 3389.5, overviewSize: 0.26, periodDays: 686.98,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 1.02596 },
    surface: 'rock', palette: ['#6e3320', '#c8683a', '#eeb283'], patternScale: 2.6, hasPolarCap: true,
    description: 'Der Rote Planet. Etwa alle 26 Monate kommt er uns besonders nahe.',
  },
  {
    id: 'Ceres', name: 'Ceres', type: 'Zwergplanet', color: '#a8a39c', radiusKm: 470, overviewSize: 0.13, periodDays: 1680,
    orbit: {
      source: 'kepler',
      elements: {
        semiMajorAxisAu: 2.766, eccentricity: 0.0785, inclinationDeg: 10.59,
        ascendingNodeDeg: 80.27, perihelionArgumentDeg: 73.6, perihelionDate: '2022-12-07',
      },
    },
    rotation: { source: 'iau', periodDays: 0.37809, poleRightAscensionDeg: 291.418, poleDeclinationDeg: 66.764, meridianDeg: 170.65 },
    surface: 'rock', palette: ['#4b4844', '#87827a', '#c9c4ba'], patternScale: 4,
    description: 'Größter Körper im Asteroidengürtel, ein Zwergplanet.',
  },
  {
    id: 'Jupiter', name: 'Jupiter', type: 'Planet', color: '#e6b78a', radiusKm: 69911, overviewSize: 1.15, periodDays: 4332.6,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 0.41354 },
    surface: 'bands', palette: ['#a4683f', '#e8cfae', '#fbf0dc'], patternScale: 9, hasGreatSpot: true,
    description: 'Der Riese. Seine vier großen Monde sah schon Galilei 1610.',
  },
  {
    id: 'Saturn', name: 'Saturn', type: 'Planet', color: '#ecd59c', radiusKm: 58232, overviewSize: 0.95, periodDays: 10759,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 0.44401 },
    surface: 'bands', palette: ['#c3a067', '#ead7a6', '#f8ecca'], patternScale: 6, hasRings: true,
    description: 'Seine Ringe bestehen fast ganz aus Wassereis.',
  },
  {
    id: 'Uranus', name: 'Uranus', type: 'Planet', color: '#a2e4e6', radiusKm: 25362, overviewSize: 0.6, periodDays: 30687,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 0.71833 },
    surface: 'gas', palette: ['#7cc9d0', '#a9e6e8', '#d3f7f5'], patternScale: 0.8,
    description: 'Er rollt auf der Seite: Seine Achse ist um 98° gekippt.',
  },
  {
    id: 'Neptune', name: 'Neptun', type: 'Planet', color: '#6d8dff', radiusKm: 24622, overviewSize: 0.58, periodDays: 60190,
    orbit: { source: 'planet' },
    rotation: { source: 'engine', periodDays: 0.67125 },
    surface: 'gas', palette: ['#2c4fc4', '#4f78ee', '#a9c1ff'], patternScale: 1.6,
    description: '1846 gefunden, weil man seine Position vorher berechnet hatte.',
  },
  {
    id: 'Pluto', name: 'Pluto', type: 'Zwergplanet', color: '#d9bfa2', radiusKm: 1188.3, overviewSize: 0.17, periodDays: 90560,
    orbit: {
      source: 'kepler',
      elements: {
        semiMajorAxisAu: 39.48, eccentricity: 0.2488, inclinationDeg: 17.14,
        ascendingNodeDeg: 110.3, perihelionArgumentDeg: 113.76, perihelionDate: '1989-09-05',
      },
    },
    rotation: { source: 'engine', periodDays: 6.38723 },
    surface: 'rock', palette: ['#6b4a38', '#c4a588', '#f3e6d3'], patternScale: 2,
    description: 'Zwergplanet auf einer stark geneigten, ovalen Bahn.',
  },
  {
    id: 'Halley', name: 'Halley', type: 'Komet', color: '#9fe8ff', radiusKm: 5.5, overviewSize: 0.1, periodDays: 27563,
    orbit: {
      source: 'kepler',
      elements: {
        semiMajorAxisAu: 17.834, eccentricity: 0.96714, inclinationDeg: 162.26,
        ascendingNodeDeg: 58.42, perihelionArgumentDeg: 111.33, perihelionDate: '1986-02-09T11:00Z',
      },
    },
    surface: 'rock', palette: ['#444444', '#888888', '#bbbbbb'], patternScale: 4, hasTail: true,
    description: 'Der Komet kehrt etwa alle 76 Jahre zurück, das nächste Mal 2061.',
  },
  {
    id: 'Moon', name: 'Mond', type: 'Mond', color: '#d5d2cc', radiusKm: 1737.4, overviewSize: 0.1,
    orbit: { source: 'earth-moon' },
    rotation: { source: 'engine', periodDays: 27.32166 },
    surface: 'rock', palette: ['#5c5a57', '#a5a29d', '#dedbd5'], patternScale: 2.4,
    parentId: EARTH_ID, moonDistance: 2.6,
    description: 'Rund 384 400 km entfernt, das Licht braucht dafür 1,3 Sekunden.',
  },
  {
    id: 'io', name: 'Io', type: 'Mond', color: '#f3dc6b', radiusKm: 1821.6, overviewSize: 0.09,
    orbit: { source: 'jupiter-moon', moon: 'io' },
    rotation: { source: 'locked' },
    surface: 'rock', palette: ['#b5762e', '#ecd260', '#fff4b0'], patternScale: 3,
    parentId: 'Jupiter', moonDistance: 1.6,
    description: 'Der vulkanisch aktivste Körper im Sonnensystem.',
  },
  {
    id: 'europa', name: 'Europa', type: 'Mond', color: '#e9ddc8', radiusKm: 1560.8, overviewSize: 0.08,
    orbit: { source: 'jupiter-moon', moon: 'europa' },
    rotation: { source: 'locked' },
    surface: 'rock', palette: ['#a5805f', '#e2d6c2', '#ffffff'], patternScale: 3,
    parentId: 'Jupiter', moonDistance: 2,
    description: 'Unter ihrer Eiskruste liegt vermutlich ein Ozean.',
  },
  {
    id: 'ganymede', name: 'Ganymed', type: 'Mond', color: '#b8a994', radiusKm: 2631.2, overviewSize: 0.11,
    orbit: { source: 'jupiter-moon', moon: 'ganymede' },
    rotation: { source: 'locked' },
    surface: 'rock', palette: ['#5d5246', '#a29480', '#d8cdbb'], patternScale: 3,
    parentId: 'Jupiter', moonDistance: 2.5,
    description: 'Der größte Mond überhaupt, größer als Merkur.',
  },
  {
    id: 'callisto', name: 'Kallisto', type: 'Mond', color: '#8f8577', radiusKm: 2410.3, overviewSize: 0.1,
    orbit: { source: 'jupiter-moon', moon: 'callisto' },
    rotation: { source: 'locked' },
    surface: 'rock', palette: ['#3c352d', '#73695c', '#c1b6a4'], patternScale: 5,
    parentId: 'Jupiter', moonDistance: 3.1,
    description: 'Eine der am dichtesten mit Kratern bedeckten Oberflächen.',
  },
];
