import type { Moment, TimeRange } from '../engine/level';
import { onClick, query } from './dom';
import { formatDate, toDateTimeInputValue } from './format';
import { showToast } from './toast';

interface TimeDialogOptions {
  timeRange: TimeRange;
  moments: readonly Moment[];
  note: string;
  jumpTo(timeMs: number, targetId?: string): void;
  jumpToToday(): void;
}

export interface TimeDialog {
  readonly isOpen: boolean;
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
  input.min = `${dayOf(options.timeRange.minMs)}T00:00`;
  input.max = `${dayOf(options.timeRange.maxMs)}T23:59`;
  query('#note').textContent = options.note;
  showMoments(query('#past'), options.moments, options.jumpTo);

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
