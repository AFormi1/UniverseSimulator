import type { RegionLink } from '../engine/level';
import type { AppState } from '../engine/state';
import { onButtonPick, onClick, query } from './dom';

interface RegionMenuOptions {
  regionLinks: readonly RegionLink[];
  selectRegion(regionId: string): void;
}

// not a select element: picking the current region again has to work too
export function createRegionMenu(options: RegionMenuOptions): {
  // the name stands for a region without an entry of its own
  refresh(state: AppState, regionName: string): void;
} {
  const toggle = query('#region-toggle');
  const menu = query('#region-menu');
  menu.innerHTML = options.regionLinks
    .map((region) => `<button role="menuitemradio" data-v="${region.id}">${region.name}</button>`)
    .join('');

  const setOpen = (isOpen: boolean): void => {
    menu.hidden = !isOpen;
    toggle.setAttribute('aria-expanded', String(isOpen));
  };
  onClick('#region-toggle', () => setOpen(!!menu.hidden));
  onButtonPick('#region-menu', (id) => {
    setOpen(false);
    options.selectRegion(id);
  });
  addEventListener('pointerdown', (event) => {
    if (!(event.target as Element).closest('#region')) setOpen(false);
  });
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.hidden) return;
    setOpen(false);
    toggle.focus();
  });

  return {
    refresh({ focusId, isTargetFocused, regionId }, regionName) {
      const current =
        options.regionLinks.find(({ targetId }) => isTargetFocused && targetId === focusId) ??
        options.regionLinks.find(({ id }) => id === regionId);
      query('#region-toggle span').textContent = current?.name ?? regionName;
      for (const button of menu.querySelectorAll('button')) {
        button.setAttribute('aria-checked', String(button.dataset.v === current?.id));
      }
    },
  };
}
