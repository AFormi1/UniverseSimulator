import type { Level, Timeline } from './level';
import { loadPlace, type Place } from './place';

// what stands still for a camera inside a body: the stars, the body itself or the horizon of a place on it
export type LookMode = 'stars' | 'body' | 'horizon';

// each timeline has its own
export interface Clock {
  timeMs: number;
  isPlaying: boolean;
  // index into Timeline.rates, negative runs backwards
  rateIndex: number;
}

export interface AppState extends Clock {
  // what the camera follows
  focusId: string;
  // false while the level is looked at as a whole
  isTargetFocused: boolean;
  // the body the camera is inside of
  insideTargetId: string | null;
  lookMode: LookMode;
  // lines and names of the constellations
  isSkyMapShown: boolean;
  place: Place;
  regionId: string;
  // what the info card shows, null hides it
  card: 'target' | 'region' | null;
  cardTargetId: string;
  // 0 is the default scale, others count from 1 in the order of Level.scaleModes
  scaleMode: number;
  dimension: 2 | 3;
}

export const createClock = ({ initialRateIndex }: Timeline): Clock => ({
  timeMs: Date.now(),
  isPlaying: true,
  rateIndex: initialRateIndex,
});

export const createState = ({ homeTargetId, homeRegionId, timeline }: Level): AppState => ({
  ...createClock(timeline),
  focusId: homeTargetId,
  isTargetFocused: false,
  insideTargetId: null,
  lookMode: 'stars',
  isSkyMapShown: false,
  place: loadPlace(),
  regionId: homeRegionId,
  card: null,
  cardTargetId: homeTargetId,
  scaleMode: 0,
  dimension: 3,
});
