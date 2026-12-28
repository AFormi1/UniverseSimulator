import { stopKeyOf, type Journey } from '../engine/journey';
import { loadSearchEntries } from './registry';

interface JourneyPlan {
  readonly name: string;
  readonly description: string;
  // see stopKeyOf
  readonly stopKeys: readonly string[];
}

const HOME_TO_EDGE = [
  'solar-system/Earth',
  'solar-system/solar-system',
  'milky-way/milky-way',
  'cosmos/local-group',
  'cosmos/virgo-supercluster',
  'cosmos/Laniakea',
  'cosmos/cosmic-web',
  'cosmos/observable-universe',
];

const JOURNEY_PLANS: readonly JourneyPlan[] = [
  {
    name: 'Von der Erde bis zum Rand',
    description: 'Hinaus durch alle Bereiche, bis zum Ende dessen, was man sehen kann.',
    stopKeys: HOME_TO_EDGE,
  },
  {
    name: 'Vom Rand nach Hause',
    description: 'Derselbe Weg zurück, bis zur Erde.',
    stopKeys: [...HOME_TO_EDGE].reverse(),
  },
  {
    name: 'Alle Planeten',
    description: 'Von der Sonne bis zu Neptun, der Reihe nach.',
    stopKeys: ['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map(
      (id) => `solar-system/${id}`,
    ),
  },
  {
    name: 'Spuren der Menschen',
    description: 'Von der ISS zu den Fußspuren auf dem Mond und weiter zu den Rovern auf dem Mars.',
    stopKeys: [
      'Earth', 'ISS', 'Hubble', 'Moon', 'Apollo11', 'Apollo17', 'Lunokhod1', 'Change4', 'Mars', 'Viking1', 'Opportunity',
      'Curiosity', 'Perseverance',
    ].map((id) => `solar-system/${id}`),
  },
  {
    name: 'Leben und Tod der Sterne',
    description: 'Von der Sternfabrik über sterbende Riesen bis zu dem, was übrig bleibt.',
    stopKeys: ['M42', 'M45', 'Betelgeuse', 'Helix', 'M57', 'CasA', 'M1', 'VelaPulsar', 'CygX1'].map(
      (id) => `milky-way/${id}`,
    ),
  },
];

export async function loadJourneys(): Promise<Journey[]> {
  const entries = new Map((await loadSearchEntries()).map((entry) => [stopKeyOf(entry), entry]));
  return JOURNEY_PLANS.map(({ name, description, stopKeys }) => ({
    name,
    description,
    stops: stopKeys.map((key) => {
      const stop = entries.get(key);
      if (!stop) throw new Error(`Unknown stop: ${key}`);
      return stop;
    }),
  }));
}
