import type { JourneyState } from '../engine/journey';
import { onClick, query } from './dom';

interface JourneyBarOptions {
  togglePause(): void;
  skipStop(): void;
  end(): void;
}

// shown during a journey
export function createJourneyBar(options: JourneyBarOptions): { refresh(state: JourneyState | null): void } {
  onClick('#journey-pause', () => options.togglePause());
  onClick('#journey-skip', () => options.skipStop());
  onClick('#journey-end', () => options.end());
  return {
    refresh(state) {
      query('#journey').hidden = !state;
      if (!state) return;
      query('#journey b').textContent = state.stop.name;
      query('#journey span').textContent = `${state.stopIndex + 1} von ${state.stopCount}`;
      query('#journey-pause').textContent = state.isPaused ? 'Fortsetzen' : 'Pause';
    },
  };
}
