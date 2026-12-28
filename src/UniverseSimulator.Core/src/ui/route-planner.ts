import { stopKeyOf, type Journey } from '../engine/journey';
import type { SearchEntry } from '../engine/level';
import { onClick, query } from './dom';
import { createDot, createEntryButton, findEntries } from './entry-search';

interface RoutePlannerOptions {
  loadEntries(): Promise<readonly SearchEntry[]>;
  start(journey: Journey): void;
  showError(): void;
}

export interface RoutePlanner {
  readonly isOpen: boolean;
  open(): Promise<void>;
  // null without any stops
  loadJourney(): Promise<Journey | null>;
}

const STORAGE_KEY = 'journey';
const MIN_STOPS = 2;
const HANDLE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';

function loadStopKeys(): string[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    // storage is blocked or holds something else
    return [];
  }
}

function saveStopKeys(keys: readonly string[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // without storage the journey is only kept until the page is closed
  }
}

// the user puts a journey together from everything the search knows
export function createRoutePlanner(options: RoutePlannerOptions): RoutePlanner {
  const dialog = query<HTMLDialogElement>('#planner');
  const input = query<HTMLInputElement>('#planner-input');
  const stopList = query('#planner-stops');
  const placeList = query('#planner-places');
  let entries: readonly SearchEntry[] = [];
  let stops: SearchEntry[] | null = null;

  const createJourney = (ownStops: readonly SearchEntry[]): Journey => ({
    name: 'Meine Reise',
    description: ownStops.map(({ name }) => name).join(' → '),
    stops: [...ownStops],
  });

  async function loadStops(): Promise<SearchEntry[]> {
    entries = await options.loadEntries();
    const byKey = new Map(entries.map((entry) => [stopKeyOf(entry), entry]));
    stops ??= loadStopKeys().flatMap((key) => byKey.get(key) ?? []);
    return stops;
  }

  function changeStops(newStops: SearchEntry[]): void {
    stops = newStops;
    saveStopKeys(stops.map(stopKeyOf));
    showStops();
  }

  function moveStop(from: number, to: number): void {
    if (!stops || to < 0 || to >= stops.length || to === from) return;
    const moved = [...stops];
    moved.splice(to, 0, ...moved.splice(from, 1));
    changeStops(moved);
  }

  function createStop(stop: SearchEntry, index: number): HTMLLIElement {
    const row = document.createElement('li');
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'handle';
    handle.innerHTML = HANDLE_ICON;
    handle.setAttribute('aria-label', `${stop.name} verschieben, mit Pfeil hoch und runter`);
    handle.addEventListener('keydown', (event) => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      moveStop(index, index + step);
      stopList.children[index + step]?.querySelector<HTMLElement>('.handle')?.focus();
    });
    handle.addEventListener('pointerdown', (event) => startDrag(event, index));
    const name = document.createElement('span');
    name.textContent = stop.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `${stop.name} entfernen`);
    remove.addEventListener('click', () => changeStops((stops ?? []).filter((_, i) => i !== index)));
    row.append(handle, createDot(stop), name, remove);
    return row;
  }

  // The list is rebuilt with each move, so the movement is followed on the list and not on the handle.
  function startDrag(event: PointerEvent, startIndex: number): void {
    event.preventDefault();
    let index = startIndex;
    stopList.setPointerCapture(event.pointerId);
    const markDragged = (): void => stopList.children[index]?.classList.add('dragged');
    markDragged();
    const drag = new AbortController();
    const follow = ({ clientY }: PointerEvent): void => {
      const over = [...stopList.children].findIndex((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        return clientY >= top && clientY < bottom;
      });
      if (over < 0 || over === index) return;
      moveStop(index, over);
      index = over;
      markDragged();
    };
    const drop = (): void => {
      drag.abort();
      showStops();
    };
    stopList.addEventListener('pointermove', follow, { signal: drag.signal });
    stopList.addEventListener('pointerup', drop, { signal: drag.signal });
    stopList.addEventListener('pointercancel', drop, { signal: drag.signal });
  }

  function showStops(): void {
    const count = stops?.length ?? 0;
    stopList.replaceChildren(...(stops ?? []).map(createStop));
    query('#planner-hint').hidden = count > 0;
    query('#planner-clear').hidden = count === 0;
    query<HTMLButtonElement>('#planner-start').disabled = count < MIN_STOPS;
  }

  function addStop(entry: SearchEntry): void {
    changeStops([...(stops ?? []), entry]);
    stopList.scrollTop = stopList.scrollHeight;
  }

  function showPlaces(): void {
    const groups = new Map<string, HTMLElement[]>();
    const found = findEntries(entries, input.value);
    for (const entry of found) {
      const groupName = entry.parentName || 'Ganze Bereiche';
      const buttons = groups.get(groupName) ?? [];
      buttons.push(createEntryButton(entry, '+', () => addStop(entry)));
      groups.set(groupName, buttons);
    }
    placeList.replaceChildren(
      ...[...groups].flatMap(([groupName, buttons]) => {
        const title = document.createElement('h3');
        title.textContent = groupName;
        return [title, ...buttons];
      }),
    );
    if (!found.length) placeList.textContent = 'Nichts gefunden.';
    placeList.scrollTop = 0;
  }

  input.addEventListener('input', showPlaces);
  query('#planner form').addEventListener('submit', (event) => {
    event.preventDefault();
    const [best] = findEntries(entries, input.value);
    if (!input.value.trim() || !best) return;
    addStop(best);
    input.value = '';
    showPlaces();
  });
  onClick('#planner-clear', () => changeStops([]));
  onClick('#planner-start', () => {
    if (!stops) return;
    dialog.close();
    options.start(createJourney(stops));
  });
  onClick('#planner-close', () => dialog.close());
  onClick('#planner', (event) => {
    if (event.target === dialog) dialog.close();
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    async open() {
      try {
        await loadStops();
      } catch (error) {
        options.showError();
        throw error;
      }
      input.value = '';
      showStops();
      showPlaces();
      if (!dialog.open) dialog.showModal();
    },
    async loadJourney() {
      const ownStops = await loadStops();
      return ownStops.length >= MIN_STOPS ? createJourney(ownStops) : null;
    },
  };
}
