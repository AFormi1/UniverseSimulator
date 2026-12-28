import type { FlightPlan } from '../../../engine/flight';
import type { FocusTarget } from '../../../engine/level';
import { SUN_ID } from './bodies';
import type { TrajectoryPoint } from '../trajectory';
import voyager1Path from './voyager-1.json';

export interface SpaceProbe extends FocusTarget {
  readonly path: readonly TrajectoryPoint[];
  readonly flight: Omit<FlightPlan, 'levelId' | 'targetId'>;
}

const MINUTE = 60;
const DAY = 86400;

// only drawn during their flights
export const PROBES: readonly SpaceProbe[] = [
  {
    id: 'Voyager1',
    name: 'Voyager 1',
    type: 'Raumsonde',
    color: '#ffe08a',
    description:
      'Seit 1977 unterwegs und weiter von uns entfernt als alles andere, was Menschen gebaut haben. An Bord ist eine goldene Schallplatte mit Grüßen von der Erde.',
    isOnlyInFlight: true,
    path: voyager1Path as unknown as readonly TrajectoryPoint[],
    flight: {
      name: 'Voyager 1',
      description: 'Vom Start 1977 an Jupiter und Saturn vorbei bis dorthin, wo sie heute ist.',
      stops: [
        {
          name: 'Start',
          description: 'Eine Stunde nach dem Start in Florida entfernt sich Voyager 1 schon von der Erde.',
          timeMs: Date.UTC(1977, 8, 5, 14), lookAtId: 'Earth', secondsPerSecond: 12 * MINUTE, travelSeconds: 36,
        },
        {
          name: 'Jupiter',
          description: 'Voyager 1 entdeckt tätige Vulkane auf dem Mond Io. Jupiters Schwerkraft macht sie schneller.',
          timeMs: Date.UTC(1979, 2, 5, 12, 5), lookAtId: 'Jupiter', secondsPerSecond: 30 * MINUTE, travelSeconds: 36,
        },
        {
          name: 'Saturn',
          description: 'Erst am Mond Titan vorbei, dann an den Ringen. Danach geht es aus der Ebene der Planeten hinaus.',
          timeMs: Date.UTC(1980, 10, 12, 23, 45), lookAtId: 'Saturn', secondsPerSecond: 30 * MINUTE, travelSeconds: 28,
        },
        {
          name: 'Blick zurück',
          description: 'Ihr letztes Foto zeigt die Erde als blassen blauen Punkt, aus rund 6 Milliarden Kilometern.',
          timeMs: Date.UTC(1990, 1, 14), lookAtId: SUN_ID, secondsPerSecond: 10 * DAY, travelSeconds: 24,
        },
        {
          name: 'Zwischen den Sternen',
          description: 'Voyager 1 verlässt als erste Sonde die Blase aus Sonnenwind und erreicht den interstellaren Raum.',
          timeMs: Date.UTC(2012, 7, 25), lookAtId: SUN_ID, secondsPerSecond: 20 * DAY, travelSeconds: 20,
        },
        {
          name: 'Heute',
          description: 'Sie fliegt immer weiter. Ein Funksignal braucht rund einen Tag bis zu uns.',
          timeMs: Date.now(), lookAtId: SUN_ID, secondsPerSecond: 20 * DAY, travelSeconds: 0,
        },
      ],
    },
  },
];
