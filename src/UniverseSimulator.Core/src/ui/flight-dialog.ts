import type { FlightPlan, FlightView } from '../engine/flight';
import { onClick, query } from './dom';

interface FlightDialogOptions {
  loadFlights(): Promise<readonly FlightPlan[]>;
  start(plan: FlightPlan, view: FlightView): void;
  showError(): void;
}

export interface FlightDialog {
  readonly isOpen: boolean;
  open(): Promise<void>;
}

const VIEW_NAMES: readonly (readonly [FlightView, string])[] = [
  ['outside', 'Bahn beobachten'],
  ['onboard', 'Mitfliegen'],
];

export function createFlightDialog(options: FlightDialogOptions): FlightDialog {
  const dialog = query<HTMLDialogElement>('#flights');

  function createEntry(plan: FlightPlan): HTMLElement {
    const entry = document.createElement('section');
    const name = document.createElement('h3');
    name.textContent = plan.name;
    const description = document.createElement('p');
    description.textContent = plan.description;
    const buttons = document.createElement('div');
    for (const [view, text] of VIEW_NAMES) {
      const button = document.createElement('button');
      button.textContent = text;
      button.addEventListener('click', () => {
        dialog.close();
        options.start(plan, view);
      });
      buttons.append(button);
    }
    entry.append(name, description, buttons);
    return entry;
  }

  onClick('#flights-close', () => dialog.close());
  onClick('#flights', (event) => {
    if (event.target === dialog) dialog.close();
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    async open() {
      try {
        query('#flight-list').replaceChildren(...(await options.loadFlights()).map(createEntry));
      } catch (error) {
        options.showError();
        throw error;
      }
      if (!dialog.open) dialog.showModal();
    },
  };
}
