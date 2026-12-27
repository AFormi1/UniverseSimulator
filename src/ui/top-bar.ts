import type { Region } from '../engine/level';
import type { AppState } from '../engine/state';
import { markPressed, onButtonPick, onClick, query } from './dom';

interface TopBarOptions {
  regions: readonly Region[];
  scaleModes: readonly string[];
  // returns whether the music is on now
  toggleMusic(): boolean;
  setScaleMode(mode: number): void;
  setDimension(dimension: AppState['dimension']): void;
}

export function createTopBar(options: TopBarOptions): { refresh(state: AppState): void } {
  let activeScaleMode = 0;

  query('#scale').append(
    ...options.scaleModes.map((label, index) => {
      const button = document.createElement('button');
      button.dataset.v = String(index + 1);
      button.textContent = label;
      return button;
    }),
  );
  // a second click switches back to the default scale
  onButtonPick('#scale', (value) => {
    const mode = Number(value);
    options.setScaleMode(mode === activeScaleMode ? 0 : mode);
  });
  onClick('#music', () => query('#music').setAttribute('aria-pressed', String(options.toggleMusic())));
  onButtonPick('#dim', (value) => options.setDimension(value === '2' ? 2 : 3));

  return {
    refresh(state) {
      activeScaleMode = state.scaleMode;
      query('h1').textContent = options.regions.find((region) => region.id === state.regionId)!.name;
      markPressed('#dim', state.dimension);
      markPressed('#scale', state.scaleMode);
    },
  };
}
