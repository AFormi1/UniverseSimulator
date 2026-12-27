import type { RegionLink } from '../engine/level';
import { onButtonPick, onClick, query } from './dom';

interface RegionMenuOptions {
  regionLinks: readonly RegionLink[];
  selectRegion(regionId: string): void;
}

// not a select element: picking the current region again has to work too
export function createRegionMenu(options: RegionMenuOptions): { refresh(regionId: string): void } {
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
    refresh(regionId) {
      for (const button of menu.querySelectorAll('button')) {
        const isCurrent = button.dataset.v === regionId;
        button.setAttribute('aria-checked', String(isCurrent));
        if (isCurrent) query('#region-toggle span').textContent = button.textContent;
      }
    },
  };
}
