import type { Mood } from '../../../engine/level';
import type { CelestialBody, Surface } from './bodies';

const MAJOR_PENTATONIC = [0, 2, 4, 7, 9];
const MINOR_PENTATONIC = [0, 3, 5, 7, 10];
const LYDIAN = [0, 2, 4, 6, 7, 11];

const SOLAR_SYSTEM: Mood = { rootHz: 65.41, scale: MAJOR_PENTATONIC, brightnessHz: 700, bellSeconds: 4 };

const SURFACE_MOODS: Record<Surface, Mood> = {
  star: { rootHz: 73.42, scale: LYDIAN, brightnessHz: 1100, bellSeconds: 5 },
  earth: { rootHz: 82.41, scale: MAJOR_PENTATONIC, brightnessHz: 900, bellSeconds: 2.5 },
  rock: { rootHz: 73.42, scale: MINOR_PENTATONIC, brightnessHz: 550, bellSeconds: 5 },
  bands: { rootHz: 49, scale: MINOR_PENTATONIC, brightnessHz: 650, bellSeconds: 6 },
  gas: { rootHz: 61.74, scale: LYDIAN, brightnessHz: 600, bellSeconds: 4 },
};

export function moodFor(focusedBody: CelestialBody | null): Mood {
  return focusedBody ? SURFACE_MOODS[focusedBody.surface] : SOLAR_SYSTEM;
}
