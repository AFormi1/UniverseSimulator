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

// above this rate rotation is slowed down so that nothing flickers
const MAX_EXACT_SPIN_RATE = 21600;
const SLOWED_SPIN_RATE = 12000;

export class Clock {
  spinTimeMs: number;

  constructor(timeMs: number) {
    this.spinTimeMs = timeMs;
  }

  // returns true when the time has just run into a limit of the range
  advance(state: AppState, deltaSeconds: number, range: TimeRange): boolean {
    const rate = Math.sign(state.rateIndex || 1) * RATES[Math.abs(state.rateIndex)].secondsPerSecond;
    let hasReachedLimit = false;
    if (state.isPlaying) {
      state.timeMs += deltaSeconds * 1e3 * rate;
      if (state.timeMs < range.minMs || state.timeMs > range.maxMs) {
        state.timeMs = Math.min(range.maxMs, Math.max(range.minMs, state.timeMs));
        state.isPlaying = false;
        hasReachedLimit = true;
      }
    }
    if (!state.isPlaying || Math.abs(rate) <= MAX_EXACT_SPIN_RATE) this.spinTimeMs = state.timeMs;
    else this.spinTimeMs += deltaSeconds * 1e3 * Math.sign(rate) * SLOWED_SPIN_RATE;
    return hasReachedLimit;
  }
}
