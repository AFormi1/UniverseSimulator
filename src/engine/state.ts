export interface AppState {
  timeMs: number;
  isPlaying: boolean;
  // index into RATES, negative runs backwards
  rateIndex: number;
  focusId: string;
  isCardOpen: boolean;
  scaleMode: number;
  dimension: 2 | 3;
}

export const createState = (homeTargetId: string): AppState => ({
  timeMs: Date.now(),
  isPlaying: true,
  rateIndex: 4,
  focusId: homeTargetId,
  isCardOpen: false,
  scaleMode: 0,
  dimension: 3,
});
