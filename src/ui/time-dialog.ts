import type { Moment, Timeline } from '../engine/level';
import { onClick, query } from './dom';
import { toDateTimeInputValue } from './format';
import { showToast } from './toast';

interface TimeDialogOptions {
  jumpTo(timeMs: number, targetId?: string): void;
  jumpToToday(): void;
}

export interface TimeDialog {
  readonly isOpen: boolean;
  showTimeline(timeline: Timeline): void;
  open(timeMs: number, upcoming: readonly Moment[]): void;
  close(): void;
}

function showMoments(
  list: HTMLElement,
  moments: readonly Moment[],
  timeline: Timeline,
  jumpTo: TimeDialogOptions['jumpTo'],
): void {
  list.innerHTML = moments
    .map(
      (moment, index) =>
        `<button class="ev" data-v="${index}"><span>${timeline.describe(moment.timeMs).title}</span>${moment.title}</button>`,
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
  let timeline: Timeline;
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
    showTimeline(newTimeline) {
      timeline = newTimeline;
      dialog.classList.toggle('no-calendar', !timeline.hasCalendar);
      if (timeline.hasCalendar) {
        input.min = `${dayOf(timeline.range.minMs)}T00:00`;
        input.max = `${dayOf(timeline.range.maxMs)}T23:59`;
      }
      query('#note').textContent = timeline.note;
      showMoments(query('#past'), timeline.moments, timeline, options.jumpTo);
    },
    open(timeMs, upcoming) {
      if (timeline.hasCalendar) input.value = toDateTimeInputValue(timeMs);
      showMoments(query('#next'), upcoming, timeline, options.jumpTo);
      dialog.showModal();
    },
    close() {
      dialog.close();
    },
  };
}
