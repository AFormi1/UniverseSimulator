import { onClick, query } from './dom';

interface ViewpointBarOptions {
  toggleCorotation(): void;
  leave(): void;
}

export interface ViewpointState {
  readonly name: string;
  readonly canCorotate: boolean;
  readonly isCorotating: boolean;
}

// shown while the camera is inside a body
export function createViewpointBar(options: ViewpointBarOptions): { refresh(state: ViewpointState | null): void } {
  onClick('#corotate', () => options.toggleCorotation());
  onClick('#leave', () => options.leave());
  return {
    refresh(state) {
      query('#viewpoint').hidden = !state;
      if (!state) return;
      query('#viewpoint span').textContent = `Blick von: ${state.name}`;
      query('#corotate').hidden = !state.canCorotate;
      query('#corotate').setAttribute('aria-pressed', String(state.isCorotating));
    },
  };
}
