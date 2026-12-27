export interface AppState {
  timeMs: number;
  isPlaying: boolean;
  // index into RATES, negative runs backwards
  rateIndex: number;
  // what the camera follows
  focusId: string;
  // false while the level is looked at as a whole
  isTargetFocused: boolean;
  // the body the camera is inside of
  insideTargetId: string | null;
  // whether the camera turns with that body
  isCorotating: boolean;
  regionId: string;
  // what the info card shows, null hides it
  card: 'target' | 'region' | null;
  cardTargetId: string;
  // 0 is the default scale, others count from 1 in the order of Level.scaleModes
  scaleMode: number;
  dimension: 2 | 3;
}

export const createState = (homeTargetId: string, homeRegionId: string): AppState => ({
  timeMs: Date.now(),
  isPlaying: true,
  rateIndex: 4,
  focusId: homeTargetId,
  isTargetFocused: false,
  insideTargetId: null,
  isCorotating: false,
  regionId: homeRegionId,
  card: null,
  cardTargetId: homeTargetId,
  scaleMode: 0,
  dimension: 3,
});
