import type { Place } from '../engine/place';
import type { LookMode } from '../engine/state';
import { onClick, query } from './dom';

interface ViewpointBarOptions {
  toggleLookMode(mode: LookMode): void;
  toggleSkyMap(): void;
  choosePlace(): void;
  leave(): void;
}

export interface ViewpointState {
  readonly name: string;
  readonly place: Place;
  readonly lookMode: LookMode;
  readonly canCorotate: boolean;
  readonly hasSky: boolean;
  readonly hasSkyMap: boolean;
  readonly isSkyMapShown: boolean;
}

const formatDegrees = (degrees: number): string => `${Math.abs(degrees).toFixed(1).replace('.', ',')}°`;

const formatPlace = ({ latitudeDeg, longitudeDeg }: Place): string =>
  `${formatDegrees(latitudeDeg)} ${latitudeDeg < 0 ? 'S' : 'N'}, ${formatDegrees(longitudeDeg)} ${longitudeDeg < 0 ? 'W' : 'O'}`;

// shown while the camera is inside a body
export function createViewpointBar(options: ViewpointBarOptions): { refresh(state: ViewpointState | null): void } {
  const showToggle = (selector: string, isAvailable: boolean, isOn: boolean): void => {
    query(selector).hidden = !isAvailable;
    query(selector).setAttribute('aria-pressed', String(isOn));
  };
  onClick('#corotate', () => options.toggleLookMode('body'));
  onClick('#my-sky', () => options.toggleLookMode('horizon'));
  onClick('#sky-map', () => options.toggleSkyMap());
  onClick('#choose-place', () => options.choosePlace());
  onClick('#leave', () => options.leave());
  return {
    refresh(state) {
      query('#viewpoint').hidden = !state;
      if (!state) return;
      const isSky = state.lookMode === 'horizon';
      query('#viewpoint span').textContent = isSky ? formatPlace(state.place) : `Blick von: ${state.name}`;
      showToggle('#corotate', state.canCorotate && !isSky, state.lookMode === 'body');
      showToggle('#my-sky', state.hasSky, isSky);
      showToggle('#sky-map', state.hasSkyMap, state.isSkyMapShown);
      query('#choose-place').hidden = !isSky;
    },
  };
}
