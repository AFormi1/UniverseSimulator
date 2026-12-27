import type { LevelAction } from '../engine/level';
import type { AppState } from '../engine/state';
import { markPressed, onButtonPick, onClick, query } from './dom';

interface TopBarOptions {
  title: string;
  scaleModes: readonly string[];
  action: LevelAction;
  runAction(): void;
  setScaleMode(mode: number): void;
  setDimension(dimension: AppState['dimension']): void;
}

export function createTopBar(options: TopBarOptions): { refresh(state: AppState): void } {
  query('h1').textContent = options.title;

  const actionButton = query('#action');
  actionButton.textContent = options.action.label;
  actionButton.title = options.action.title;
  onClick('#action', () => options.runAction());

  query('#scale').append(
    ...options.scaleModes.map((label, mode) => {
      const button = document.createElement('button');
      button.dataset.v = String(mode);
      button.textContent = label;
      return button;
    }),
  );
  onButtonPick('#scale', (value) => options.setScaleMode(Number(value)));
  onButtonPick('#dim', (value) => options.setDimension(value === '2' ? 2 : 3));

  return {
    refresh(state) {
      markPressed('#dim', state.dimension);
      markPressed('#scale', state.scaleMode);
    },
  };
}
