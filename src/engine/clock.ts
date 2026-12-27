import type { TimeRange } from './level';
import type { AppState } from './state';

export interface Rate {
  readonly label: string;
  readonly secondsPerSecond: number;
}

export const YEAR_SECONDS = 31557600;

export const REAL_TIME: Rate = { label: 'Echtzeit', secondsPerSecond: 1 };

export const CALENDAR_RATES: readonly Rate[] = [
  REAL_TIME,
  { label: '1 Minute', secondsPerSecond: 60 },
  { label: '1 Stunde', secondsPerSecond: 3600 },
  { label: '6 Stunden', secondsPerSecond: 21600 },
  { label: '1 Tag', secondsPerSecond: 86400 },
  { label: '1 Woche', secondsPerSecond: 604800 },
  { label: '1 Monat', secondsPerSecond: 2629800 },
  { label: '1 Jahr', secondsPerSecond: YEAR_SECONDS },
  { label: '5 Jahre', secondsPerSecond: 5 * YEAR_SECONDS },
];

// simulated seconds per real second, 0 while paused
export const timeRate = (state: AppState, rates: readonly Rate[]): number =>
  state.isPlaying ? Math.sign(state.rateIndex || 1) * rates[Math.abs(state.rateIndex)].secondsPerSecond : 0;

// starts over at the other end of the range so that the animation never stops, returns true when it has just done so
export function advanceTime(
  state: AppState,
  deltaSeconds: number,
  { range, rates }: { readonly range: TimeRange; readonly rates: readonly Rate[] },
): boolean {
  if (!state.isPlaying) return false;
  const timeMs = state.timeMs + deltaSeconds * 1e3 * timeRate(state, rates);
  const isInRange = timeMs >= range.minMs && timeMs <= range.maxMs;
  if (isInRange) state.timeMs = timeMs;
  else state.timeMs = timeMs > range.maxMs ? range.minMs : range.maxMs;
  return !isInRange;
}
