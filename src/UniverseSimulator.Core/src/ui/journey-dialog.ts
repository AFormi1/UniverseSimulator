import type { Journey } from '../engine/journey';
import { onClick, query } from './dom';

interface JourneyDialogOptions {
  loadJourneys(): Promise<readonly Journey[]>;
  // null while the user has not planned one
  loadOwnJourney(): Promise<Journey | null>;
  start(journey: Journey): void;
  planOwnJourney(): void;
  showError(): void;
}

export interface JourneyDialog {
  readonly isOpen: boolean;
  open(): Promise<void>;
}

export function createJourneyDialog(options: JourneyDialogOptions): JourneyDialog {
  const dialog = query<HTMLDialogElement>('#journeys');

  function createEntry(journey: Journey): HTMLButtonElement {
    const button = document.createElement('button');
    const name = document.createElement('b');
    name.textContent = journey.name;
    const count = document.createElement('span');
    count.textContent = `${journey.stops.length} Stationen`;
    const description = document.createElement('small');
    description.textContent = journey.description;
    button.append(name, count, description);
    button.addEventListener('click', () => {
      dialog.close();
      options.start(journey);
    });
    return button;
  }

  onClick('#journeys-close', () => dialog.close());
  onClick('#journeys', (event) => {
    if (event.target === dialog) dialog.close();
  });
  onClick('#plan-journey', () => {
    dialog.close();
    options.planOwnJourney();
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    async open() {
      try {
        const [journeys, ownJourney] = await Promise.all([options.loadJourneys(), options.loadOwnJourney()]);
        query('#journey-list').replaceChildren(...[...journeys, ...(ownJourney ? [ownJourney] : [])].map(createEntry));
        query('#plan-journey').textContent = ownJourney ? 'Eigene Reise ändern' : 'Eigene Reise planen';
      } catch (error) {
        options.showError();
        throw error;
      }
      if (!dialog.open) dialog.showModal();
    },
  };
}
