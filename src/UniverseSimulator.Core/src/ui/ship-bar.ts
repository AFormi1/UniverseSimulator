import type { ShipInstruments, ShipView } from '../engine/ship-mode';
import { createCockpit } from './cockpit';
import { markPressed, onButtonPick, onClick, query } from './dom';
import { formatDistance, formatLightSpeed, formatPlace, formatSpeed } from './ship-format';

const KEYBOARD_HELP =
  'W Gas · S bremsen, rückwärts · Umschalttaste Turbo · Pfeile lenken · Q E rollen · X aufrichten · 2 Ziel im Fadenkreuz markieren · A D seitlich · + − Zeit · 4 Ansicht';
const GAMEPAD_HELP =
  'RT Gas · LT bremsen, rückwärts · RB Turbo · links Seitenruder und Nase · rechts Rollen und Höhenruder · LB aufrichten · Taste 2 (A) Ziel im Fadenkreuz markieren · Kreuz seitlich, Zeit · Y Ansicht';

interface ShipBarState {
  readonly view: ShipView;
  readonly hasGamepad: boolean;
  readonly isSoundOn: boolean;
  readonly timeText: string;
}

// takes the place of the dock while a ship is flown
export function createShipBar(options: {
  toggleView(): void;
  toggleSound(): void;
  changeTimeRate(step: 1 | -1): void;
  end(): void;
}): {
  // null hides it
  refresh(state: ShipBarState | null): void;
  // has to be called for every picture, noseY is the height of the middle of the view
  showInstruments(instruments: ShipInstruments, noseY: number): void;
} {
  const cockpit = createCockpit();
  let shownView: ShipView | null = null;
  onButtonPick('#ship-view', (view) => {
    if (view !== shownView) options.toggleView();
  });
  onClick('#ship-sound', options.toggleSound);
  onClick('#ship-slower', () => options.changeTimeRate(-1));
  onClick('#ship-faster', () => options.changeTimeRate(1));
  onClick('#ship-end', () => options.end());
  return {
    refresh(state) {
      shownView = state?.view ?? null;
      query('#ship').hidden = state === null;
      query('#nose').hidden = state === null;
      cockpit.refresh(shownView === 'cockpit');
      if (!state) return;
      query('#ship').classList.toggle('in-cockpit', shownView === 'cockpit');
      query('#ship p').textContent = state.hasGamepad ? GAMEPAD_HELP : KEYBOARD_HELP;
      query('#ship-time span').textContent = state.timeText;
      query('#ship-sound').setAttribute('aria-pressed', String(state.isSoundOn));
      markPressed('#ship-view', state.view);
    },
    showInstruments(instruments, noseY) {
      const { speedKmh, placeDistanceKm, isPlaceMarked, isAimed, isLookingAhead } = instruments;
      const nose = query('#nose');
      nose.style.top = `${noseY}px`;
      nose.classList.toggle('aimed', isAimed);
      nose.classList.toggle('marked', isPlaceMarked);
      nose.style.opacity = isLookingAhead ? '1' : '0';
      if (shownView === 'cockpit') {
        cockpit.showInstruments(instruments);
        return;
      }
      query('#ship-readout b').textContent = formatSpeed(speedKmh);
      const details = [`${formatPlace(instruments)} ${formatDistance(placeDistanceKm)}`, formatLightSpeed(speedKmh)];
      query('#ship-readout span').textContent = details.filter(Boolean).join(' · ');
    },
  };
}
