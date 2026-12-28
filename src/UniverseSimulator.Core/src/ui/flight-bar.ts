import type { FlightState, FlightView } from '../engine/flight';
import { onButtonPick, onClick, markPressed, query } from './dom';

interface FlightBarOptions {
  togglePause(): void;
  seek(seconds: number): void;
  skip(step: number): void;
  setView(view: FlightView): void;
  end(): void;
}

// takes the place of the dock during a flight
export function createFlightBar(options: FlightBarOptions): {
  refresh(state: FlightState | null, date: string): void;
} {
  const slider = query<HTMLInputElement>('#flight-progress');
  slider.addEventListener('input', () => options.seek(Number(slider.value)));
  onClick('#flight-pause', () => options.togglePause());
  onClick('#flight-back', () => options.skip(-1));
  onClick('#flight-next', () => options.skip(1));
  onClick('#flight-end', () => options.end());
  onButtonPick('#flight-view', (view) => options.setView(view as FlightView));
  return {
    refresh(state, date) {
      query('#flight').hidden = !state;
      if (!state) return;
      const { stop, nextStop, plan } = state;
      query('#flight b').textContent = stop?.name ?? `Nächste Station: ${nextStop.name}`;
      query('#flight-date').textContent = date;
      query('#flight p').textContent = stop?.description ?? plan.description;
      const pausedText = state.seconds < state.totalSeconds ? 'Weiter' : 'Von vorn';
      query('#flight-pause').textContent = state.isPaused ? pausedText : 'Pause';
      slider.max = String(state.totalSeconds);
      slider.value = String(state.seconds);
      markPressed('#flight-view', state.view);
    },
  };
}
