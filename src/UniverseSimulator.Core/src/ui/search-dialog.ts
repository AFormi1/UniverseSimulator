import type { SearchEntry } from '../engine/level';
import { onClick, query } from './dom';
import { findEntries, showEntries } from './entry-search';

interface SearchDialogOptions {
  loadEntries(): Promise<readonly SearchEntry[]>;
  select(entry: SearchEntry): void;
  showError(): void;
}

export interface SearchDialog {
  readonly isOpen: boolean;
  open(): Promise<void>;
}

export function createSearchDialog({ loadEntries, select, showError }: SearchDialogOptions): SearchDialog {
  const dialog = query<HTMLDialogElement>('#search');
  const input = query<HTMLInputElement>('#search-input');
  const list = query('#search-results');
  let entries: readonly SearchEntry[] = [];

  const pick = (entry: SearchEntry): void => {
    dialog.close();
    select(entry);
  };

  const showResults = (): void => showEntries(list, entries, input.value, { pick });

  input.addEventListener('input', showResults);
  query('#search form').addEventListener('submit', (event) => {
    event.preventDefault();
    const [best] = findEntries(entries, input.value);
    if (best) pick(best);
  });
  onClick('#search-close', () => dialog.close());
  onClick('#search', (event) => {
    if (event.target === dialog) dialog.close();
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    async open() {
      try {
        entries = await loadEntries();
      } catch (error) {
        showError();
        throw error;
      }
      input.value = '';
      showResults();
      if (!dialog.open) dialog.showModal();
      input.focus();
    },
  };
}
