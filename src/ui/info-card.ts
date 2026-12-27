import type { Fact, FocusTarget, TimeShortcut } from '../engine/level';
import { onClick, query } from './dom';

interface InfoCardOptions {
  close(): void;
  followShortcut(timeMs: number): void;
}

export interface InfoCard {
  show(target: FocusTarget | null): void;
  showFacts(facts: readonly Fact[], shortcut: TimeShortcut | null): void;
}

export function createInfoCard(options: InfoCardOptions): InfoCard {
  const card = query('#card');
  const title = query('#card h2');
  const description = query('#card p');
  const list = query('#card dl');
  const shortcutButton = query<HTMLButtonElement>('#shortcut');
  let shortcutTimeMs = 0;

  onClick('#close', () => options.close());
  onClick('#shortcut', () => options.followShortcut(shortcutTimeMs));

  return {
    // null hides the card
    show(target) {
      card.hidden = !target;
      title.textContent = target?.name ?? '';
      description.textContent = target?.description ?? '';
    },
    showFacts(facts, shortcut) {
      // rows are only rebuilt when their number changes
      if (list.children.length !== facts.length) {
        list.innerHTML = facts.map(() => '<div><dt></dt><dd></dd></div>').join('');
      }
      facts.forEach((fact, index) => {
        const [term, value] = list.children[index].children;
        term.textContent = fact.label;
        value.textContent = fact.value;
      });
      shortcutButton.hidden = !shortcut;
      if (shortcut) {
        shortcutTimeMs = shortcut.timeMs;
        shortcutButton.textContent = shortcut.label;
      }
    },
  };
}
