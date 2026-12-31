import type { BackgroundView } from '../engine/background-view';

const MINUTE_MS = 6e4;

export interface BackgroundOverlay {
  refresh(timeMs: number): void;
}

// what lies on top of a background picture: the mark of the place and, if wanted, a few lines of text
export function createBackgroundOverlay({ target, isInfoShown, describe }: BackgroundView): BackgroundOverlay {
  // a single body needs no name
  document.body.classList.toggle('nameless', !isInfoShown || target !== null);
  const addElement = (id: string): HTMLElement => {
    const element = document.createElement('div');
    element.id = id;
    document.body.append(element);
    return element;
  };
  if (target?.hasPlaceMark) addElement('place-mark');
  const info = isInfoShown ? addElement('background-info') : null;
  let shownMinute: number | null = null;

  return {
    refresh(timeMs) {
      const minute = Math.floor(timeMs / MINUTE_MS);
      if (!info || minute === shownMinute) return;
      shownMinute = minute;
      info.replaceChildren(
        ...describe(timeMs).map((text) => {
          const line = document.createElement('p');
          line.textContent = text;
          return line;
        }),
      );
    },
  };
}