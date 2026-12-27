import type { SearchEntry } from '../engine/level';
import { onClick, query } from './dom';

interface SearchDialogOptions {
  loadEntries(): Promise<readonly SearchEntry[]>;
  select(entry: SearchEntry): void;
  showError(): void;
}

export interface SearchDialog {
  readonly isOpen: boolean;
  open(): Promise<void>;
}

// "Grosse" also finds "Große" and "Koma" does not need the right accents
const simplify = (text: string): string =>
  text.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function findEntries(entries: readonly SearchEntry[], input: string): SearchEntry[] {
  const words = simplify(input).split(/\s+/).filter(Boolean);
  // names that start with the input come first, otherwise the order from near to far stays
  const startsWithInput = ({ name }: SearchEntry): number => Number(simplify(name).startsWith(words.join(' ')));
  return entries
    .filter(({ name, targetId = '' }) => words.every((word) => simplify(`${name} ${targetId}`).includes(word)))
    .sort((a, b) => startsWithInput(b) - startsWithInput(a));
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

  function createResult(entry: SearchEntry): HTMLButtonElement {
    const result = document.createElement('button');
    const dot = document.createElement('i');
    dot.style.setProperty('--c', entry.color ?? 'var(--dim)');
    const parent = document.createElement('span');
    parent.textContent = entry.parentName;
    result.append(dot, entry.name, parent);
    result.addEventListener('click', () => pick(entry));
    return result;
  }

  function showResults(): void {
    const found = findEntries(entries, input.value);
    list.replaceChildren(...found.map(createResult));
    if (!found.length) list.textContent = 'Nichts gefunden.';
    list.scrollTop = 0;
  }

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
