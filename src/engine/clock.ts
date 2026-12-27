import type { TimeRange } from './level';
import type { AppState } from './state';

export const RATES: readonly { label: string; secondsPerSecond: number }[] = [
  { label: 'Echtzeit', secondsPerSecond: 1 },
  { label: '1 Minute', secondsPerSecond: 60 },
  { label: '1 Stunde', secondsPerSecond: 3600 },
  { label: '6 Stunden', secondsPerSecond: 21600 },
  { label: '1 Tag', secondsPerSecond: 86400 },
  { label: '1 Woche', secondsPerSecond: 604800 },
  { label: '1 Monat', secondsPerSecond: 2629800 },
  { label: '1 Jahr', secondsPerSecond: 31557600 },
  { label: '5 Jahre', secondsPerSecond: 157788000 },
];

export const MAX_RATE_INDEX = RATES.length - 1;

// simulated seconds per real second, 0 while paused
export const timeRate = (state: AppState): number =>
  state.isPlaying ? Math.sign(state.rateIndex || 1) * RATES[Math.abs(state.rateIndex)].secondsPerSecond : 0;

// returns true when the time has just run into a limit of the range
export function advanceTime(state: AppState, deltaSeconds: number, range: TimeRange): boolean {
  if (!state.isPlaying) return false;
  const timeMs = state.timeMs + deltaSeconds * 1e3 * timeRate(state);
  state.timeMs = Math.min(range.maxMs, Math.max(range.minMs, timeMs));
  if (state.timeMs === timeMs) return false;
  state.isPlaying = false;
  return true;
}
