import type { SearchEntry } from '../engine/level';

// "Grosse" also finds "Große" and "Koma" does not need the right accents
const simplify = (text: string): string =>
  text.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function findEntries(entries: readonly SearchEntry[], input: string): SearchEntry[] {
  const words = simplify(input).split(/\s+/).filter(Boolean);
  const phrase = words.join(' ');
  // names that start with the input come first, then those that contain it, otherwise the order from near to far stays
  const rankOf = ({ name }: SearchEntry): number => {
    const simpleName = simplify(name);
    return simpleName.startsWith(phrase) ? 2 : Number(simpleName.includes(phrase));
  };
  return entries
    .filter(({ name, type = '', targetId = '' }) => {
      const searched = simplify(`${name} ${type} ${targetId}`);
      return words.every((word) => searched.includes(word));
    })
    .sort((a, b) => rankOf(b) - rankOf(a));
}

export function createDot({ color }: SearchEntry): HTMLElement {
  const dot = document.createElement('i');
  dot.style.setProperty('--c', color ?? 'var(--dim)');
  return dot;
}

function createEntryButton(entry: SearchEntry, remark: string, onPick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  const [name, type, remarkElement] = [entry.name, entry.type ?? '', remark].map((text) => {
    const element = document.createElement('span');
    element.textContent = text;
    return element;
  });
  type.className = 'type';
  button.append(createDot(entry), name, type, remarkElement);
  button.addEventListener('click', onPick);
  return button;
}

interface EntryListOptions {
  // stands at the end of each line
  readonly remark?: string;
  pick(entry: SearchEntry): void;
}

// fills the list with what matches the input, grouped by region, the best match on top
export function showEntries(
  list: HTMLElement,
  entries: readonly SearchEntry[],
  input: string,
  { remark = '', pick }: EntryListOptions,
): void {
  const groups = new Map<string, HTMLElement[]>();
  for (const entry of findEntries(entries, input)) {
    const groupName = entry.parentName || 'Ganze Bereiche';
    const buttons = groups.get(groupName) ?? [];
    buttons.push(createEntryButton(entry, remark, () => pick(entry)));
    groups.set(groupName, buttons);
  }
  list.replaceChildren(
    ...[...groups].flatMap(([groupName, buttons]) => {
      const title = document.createElement('h3');
      title.textContent = groupName;
      return [title, ...buttons];
    }),
  );
  if (!groups.size) list.textContent = 'Nichts gefunden.';
  list.scrollTop = 0;
}
