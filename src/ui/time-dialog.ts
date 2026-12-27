import type { Moment, Timeline } from '../engine/level';
import { onClick, query } from './dom';
import { formatDate, toDateTimeInputValue } from './format';
import { showToast } from './toast';

interface TimeDialogOptions {
  jumpTo(timeMs: number, targetId?: string): void;
  jumpToToday(): void;
}

export interface TimeDialog {
  readonly isOpen: boolean;
  showTimeline(timeline: Timeline | null): void;
  open(timeMs: number, upcoming: readonly Moment[]): void;
  close(): void;
}

function showMoments(list: HTMLElement, moments: readonly Moment[], jumpTo: TimeDialogOptions['jumpTo']): void {
  list.innerHTML = moments
    .map(
      (moment, index) =>
        `<button class="ev" data-v="${index}"><span>${formatDate(moment.timeMs)}</span>${moment.title}</button>`,
    )
    .join('');
  list.onclick = (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    const moment = moments[Number(button.dataset.v)];
    jumpTo(moment.timeMs, moment.targetId);
    showToast(moment.title);
  };
}

export function createTimeDialog(options: TimeDialogOptions): TimeDialog {
  const dialog = query<HTMLDialogElement>('#sheet');
  const input = query<HTMLInputElement>('#when');
  const dayOf = (timeMs: number): string => new Date(timeMs).toISOString().slice(0, 10);

  onClick('#sx', () => dialog.close());
  onClick('#sheet-today', () => {
    dialog.close();
    options.jumpToToday();
  });
  onClick('#sheet', (event) => {
    if (event.target === dialog) dialog.close();
  });
  query('#tf').addEventListener('submit', (event) => {
    event.preventDefault();
    const timeMs = new Date(input.value).getTime();
    if (!Number.isNaN(timeMs)) options.jumpTo(timeMs);
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    showTimeline(timeline) {
      if (!timeline) return;
      input.min = `${dayOf(timeline.range.minMs)}T00:00`;
      input.max = `${dayOf(timeline.range.maxMs)}T23:59`;
      query('#note').textContent = timeline.note;
      showMoments(query('#past'), timeline.moments, options.jumpTo);
    },
    open(timeMs, upcoming) {
      input.value = toDateTimeInputValue(timeMs);
      showMoments(query('#next'), upcoming, options.jumpTo);
      dialog.showModal();
    },
    close() {
      dialog.close();
    },
  };
}
