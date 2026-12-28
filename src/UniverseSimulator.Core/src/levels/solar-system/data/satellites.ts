import type { FocusTarget } from '../../../engine/level';
import { EARTH_ID } from './bodies';

// a circle that turns slowly around the axis of the Earth, all angles at SATELLITE_EPOCH_MS
export interface SatelliteOrbit {
  // from the centre of the Earth
  readonly radiusKm: number;
  // from one crossing of the equator to the north to the next
  readonly periodDays: number;
  readonly inclinationDeg: number;
  readonly ascendingNodeDeg: number;
  readonly nodeDegPerDay: number;
  // how far it is past the ascending node
  readonly argumentDeg: number;
}

export interface Satellite extends FocusTarget {
  readonly parentId: string;
  readonly model: 'station' | 'telescope';
  // half of its largest extent
  readonly radiusKm: number;
  // see CelestialBody
  readonly overviewSize: number;
  readonly moonDistance: number;
  readonly orbit: SatelliteOrbit;
  readonly sizeText: string;
  readonly launchMs: number;
  // the end is planned or estimated
  readonly endMs: number;
}

export const SATELLITE_EPOCH_MS = Date.UTC(2026, 11, 27);

// has to name the time of SATELLITE_EPOCH_MS
const ACCURACY_NOTE =
  'Der genaue Ort stimmt nur rund um Ende Dezember 2026, auf wenige Tage. Davor und danach kann das Objekt auf seiner Bahn ganz woanders sein. Die Bahn selbst ändert sich nur langsam.';

// Orbits are mean values of the positions in JPL Horizons from 18 to 28 December 2026.
export const SATELLITES: readonly Satellite[] = [
  {
    id: 'ISS', name: 'ISS', type: 'Raumstation', color: '#ffe3b0',
    description: 'Seit November 2000 leben hier immer Menschen. In 24 Stunden geht die Sonne für sie rund 16-mal auf.',
    note: ACCURACY_NOTE,
    isInLowOrbit: true,
    parentId: EARTH_ID, model: 'station', radiusKm: 0.0545, overviewSize: 0.02, moonDistance: 1.12,
    orbit: {
      radiusKm: 6795.5, periodDays: 0.06447527, inclinationDeg: 51.78,
      ascendingNodeDeg: 65.458, nodeDegPerDay: -4.94454, argumentDeg: 44.26,
    },
    sizeText: '109 m breit',
    launchMs: Date.UTC(1998, 10, 20, 6, 40), endMs: Date.UTC(2031, 0, 1),
  },
  {
    id: 'Hubble', name: 'Hubble', type: 'Weltraumteleskop', color: '#b9d8ff',
    description: 'Fotografiert seit 1990 das Universum, ungestört von der Luft. Sein Spiegel ist 2,4 Meter groß.',
    note: ACCURACY_NOTE,
    isInLowOrbit: true,
    parentId: EARTH_ID, model: 'telescope', radiusKm: 0.0066, overviewSize: 0.014, moonDistance: 1.2,
    orbit: {
      radiusKm: 6850.2, periodDays: 0.06511334, inclinationDeg: 28.37,
      ascendingNodeDeg: 200.179, nodeDegPerDay: -6.87868, argumentDeg: 9.945,
    },
    sizeText: '13,2 m lang',
    launchMs: Date.UTC(1990, 3, 24, 12, 33), endMs: Date.UTC(2033, 11, 1),
  },
];

export const isInOrbit = ({ launchMs, endMs }: Satellite, timeMs: number): boolean =>
  timeMs >= launchMs && timeMs < endMs;
