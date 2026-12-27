export interface AppState {
  timeMs: number;
  isPlaying: boolean;
  // index into RATES, negative runs backwards
  rateIndex: number;
  focusId: string;
  regionId: string;
  // what the info card shows, null hides it
  card: 'target' | 'region' | null;
  // 0 is the default scale, others count from 1 in the order of Level.scaleModes
  scaleMode: number;
  dimension: 2 | 3;
}

export const createState = (homeTargetId: string, homeRegionId: string): AppState => ({
  timeMs: Date.now(),
  isPlaying: true,
  rateIndex: 4,
  focusId: homeTargetId,
  regionId: homeRegionId,
  card: null,
  scaleMode: 0,
  dimension: 3,
});
