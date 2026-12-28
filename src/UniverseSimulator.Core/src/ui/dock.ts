import type { Level, RegionLink, Timeline } from '../engine/level';
import { prefersReducedMotion } from '../engine/motion';
import type { AppState } from '../engine/state';
import { markPressed, onButtonPick, onClick, query } from './dom';
import { createRegionMenu } from './region-menu';

interface DockOptions {
  regionLinks: readonly RegionLink[];
  outermostRegionId: string;
  selectTarget(targetId: string): void;
  selectRegion(regionId: string): void;
  showAll(): void;
  togglePlay(): void;
  jumpToNow(): void;
  jumpToToday(): void;
  setRate(rateIndex: number): void;
  changeRate(step: number): void;
  openTimeDialog(): void;
}

export interface Dock {
  showLevel(level: Level): void;
  refresh(state: AppState, isAtTarget: boolean): void;
  showTime(timeMs: number): void;
}

const PAUSE_ICON = 'M6 4h4v16H6zM14 4h4v16h-4z';
const PLAY_ICON = 'M7 4l14 8-14 8z';

function describeRate({ rates }: Timeline, rateIndex: number): string {
  const { label } = rates[Math.abs(rateIndex)];
  return rateIndex ? `${label} pro Sekunde${rateIndex < 0 ? ', rückwärts' : ''}` : label;
}

export function createDock(options: DockOptions): Dock {
  const chips = query('#chips');
  let level: Level;
  let chipsRegionId: string | null = null;
  onButtonPick('#chips', (id) => options.selectTarget(id));
  onClick('#all', () => options.showAll());
  const regionMenu = createRegionMenu({
    regionLinks: options.regionLinks,
    selectRegion: (id) => options.selectRegion(id),
  });

  const rateSlider = query<HTMLInputElement>('#rate');
  rateSlider.addEventListener('input', () => options.setRate(Number(rateSlider.value)));
  onClick('#play', () => options.togglePlay());
  onClick('#now', () => options.jumpToNow());
  onClick('#today', () => options.jumpToToday());
  onClick('#slower', () => options.changeRate(-1));
  onClick('#faster', () => options.changeRate(1));
  onClick('#date', () => options.openTimeDialog());

  // only what belongs to the shown region, without the many landing sites
  function showChips(regionId: string): void {
    if (regionId === chipsRegionId) return;
    chipsRegionId = regionId;
    scrolledToChip = undefined;
    chips.innerHTML = level.targets
      .filter((target) => !target.isOnlyInFlight && !target.isOnGround && (target.regionId ?? level.homeRegionId) === regionId)
      .map((target) => `<button data-v="${target.id}"><i style="--c:${target.color}"></i>${target.name}</button>`)
      .join('');
    chips.scrollLeft = 0;
  }

  let scrolledToChip: string | undefined;
  const scrollToPressedChip = (): void => {
    const chip = document.querySelector<HTMLButtonElement>('#chips [aria-pressed=true]');
    if (chip?.dataset.v === scrolledToChip) return;
    scrolledToChip = chip?.dataset.v;
    if (!chip) return;
    chips.scrollTo({
      left: chip.offsetLeft - chips.offsetLeft - chips.clientWidth / 2 + chip.offsetWidth / 2,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return {
    showLevel(newLevel) {
      level = newLevel;
      chipsRegionId = null;
      const { timeline } = level;
      rateSlider.min = String(1 - timeline.rates.length);
      rateSlider.max = String(timeline.rates.length - 1);
      // real time only makes sense where something moves within minutes
      query('#now').hidden = !timeline.hasCalendar;
    },
    refresh(state, isAtTarget) {
      showChips(state.regionId);
      markPressed('#chips', state.isTargetFocused ? state.focusId : '');
      const isEverythingShown = !state.isTargetFocused && state.regionId === options.outermostRegionId;
      query('#all').setAttribute('aria-pressed', String(isEverythingShown));
      const regionName = level.regions.find(({ id }) => id === state.regionId)?.name ?? '';
      regionMenu.refresh(state.regionId, regionName, isAtTarget ? state.focusId : null);
      query('#play path').setAttribute('d', state.isPlaying ? PAUSE_ICON : PLAY_ICON);
      rateSlider.value = String(state.rateIndex);
      query('#spd label').textContent = describeRate(level.timeline, state.rateIndex);
      scrollToPressedChip();
    },
    showTime(timeMs) {
      const { title, detail } = level.timeline.describe(timeMs);
      query('#date b').textContent = title;
      query('#date span').textContent = detail;
    },
  };
}
