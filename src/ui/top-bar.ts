import type { Level } from '../engine/level';
import type { AppState } from '../engine/state';
import { markPressed, onButtonPick, onClick, query } from './dom';

interface TopBarOptions {
  // returns whether the music is on now
  toggleMusic(): boolean;
  setScaleMode(mode: number): void;
  setDimension(dimension: AppState['dimension']): void;
}

export interface TopBar {
  showLevel(level: Level): void;
  refresh(state: AppState): void;
}

export function createTopBar(options: TopBarOptions): TopBar {
  let activeScaleMode = 0;
  let regions: Level['regions'] = [];

  // a second click switches back to the default scale
  onButtonPick('#scale', (value) => {
    const mode = Number(value);
    options.setScaleMode(mode === activeScaleMode ? 0 : mode);
  });
  onClick('#music', () => query('#music').setAttribute('aria-pressed', String(options.toggleMusic())));
  onButtonPick('#dim', (value) => options.setDimension(value === '2' ? 2 : 3));

  return {
    showLevel(level) {
      regions = level.regions;
      const scaleButtons = level.scaleModes.map((label, index) => {
        const button = document.createElement('button');
        button.dataset.v = String(index + 1);
        button.textContent = label;
        return button;
      });
      query('#scale').replaceChildren(...scaleButtons);
      query('#scale').hidden = !scaleButtons.length;
    },
    refresh(state) {
      activeScaleMode = state.scaleMode;
      query('h1').textContent = regions.find((region) => region.id === state.regionId)!.name;
      markPressed('#dim', state.dimension);
      markPressed('#scale', state.scaleMode);
    },
  };
}
