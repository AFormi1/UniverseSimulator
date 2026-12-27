import type { Fact, FocusTarget, Region, TimeShortcut } from '../engine/level';
import { onClick, query } from './dom';

interface InfoCardOptions {
  close(): void;
  followShortcut(timeMs: number): void;
  fly(): void;
  lookAround(): void;
}

export interface InfoCard {
  show(subject: FocusTarget | Region | null): void;
  // null for a subject that is no place to go to
  showActions(actions: { canFly: boolean; canLookAround: boolean } | null): void;
  showFacts(facts: readonly Fact[], shortcut: TimeShortcut | null): void;
}

export function createInfoCard(options: InfoCardOptions): InfoCard {
  const card = query('#card');
  const title = query('#card h2');
  const description = query('#card p');
  const list = query('#card dl');
  const shortcutButton = query<HTMLButtonElement>('#shortcut');
  const toggle = query('#card-toggle');
  let shortcutTimeMs = 0;
  let shownSubject: FocusTarget | Region | null = null;

  // only matters on a narrow screen, where the details would cover the picture
  const setExpanded = (isExpanded: boolean): void => toggle.setAttribute('aria-expanded', String(isExpanded));

  onClick('#card-toggle', () => setExpanded(toggle.getAttribute('aria-expanded') !== 'true'));
  onClick('#close', () => options.close());
  onClick('#fly', () => options.fly());
  onClick('#look-around', () => options.lookAround());
  onClick('#shortcut', () => options.followShortcut(shortcutTimeMs));

  return {
    // null hides the card
    show(subject) {
      card.hidden = !subject;
      if (subject !== shownSubject) setExpanded(false);
      shownSubject = subject;
      title.textContent = subject?.name ?? '';
      description.textContent = subject?.description ?? '';
      query('#card small').textContent = (subject && 'note' in subject && subject.note) || '';
    },
    showActions(actions) {
      query('#card-actions').hidden = !actions || !(actions.canFly || actions.canLookAround);
      query('#fly').hidden = !actions?.canFly;
      query('#look-around').hidden = !actions?.canLookAround;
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
