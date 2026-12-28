import type { SearchEntry } from '../engine/level';

// "Grosse" also finds "Große" and "Koma" does not need the right accents
const simplify = (text: string): string =>
  text.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function findEntries(entries: readonly SearchEntry[], input: string): SearchEntry[] {
  const words = simplify(input).split(/\s+/).filter(Boolean);
  // names that start with the input come first, otherwise the order from near to far stays
  const startsWithInput = ({ name }: SearchEntry): number => Number(simplify(name).startsWith(words.join(' ')));
  return entries
    .filter(({ name, targetId = '' }) => words.every((word) => simplify(`${name} ${targetId}`).includes(word)))
    .sort((a, b) => startsWithInput(b) - startsWithInput(a));
}

export function createDot({ color }: SearchEntry): HTMLElement {
  const dot = document.createElement('i');
  dot.style.setProperty('--c', color ?? 'var(--dim)');
  return dot;
}

export function createEntryButton(entry: SearchEntry, remark: string, onPick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  const remarkElement = document.createElement('span');
  remarkElement.textContent = remark;
  button.append(createDot(entry), entry.name, remarkElement);
  button.addEventListener('click', onPick);
  return button;
}
