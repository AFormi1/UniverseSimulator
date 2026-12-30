import type { FlightPlan, FlightView } from '../engine/flight';
import { onClick, query } from './dom';

interface FlightDialogOptions {
  loadFlights(): Promise<readonly FlightPlan[]>;
  start(plan: FlightPlan, view: FlightView): void;
  canFlyShip(): boolean;
  flyShip(): void;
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

  function createEntry(
    title: string,
    text: string,
    choices: readonly { readonly label: string; choose(): void }[],
  ): HTMLElement {
    const entry = document.createElement('section');
    const name = document.createElement('h3');
    name.textContent = title;
    const description = document.createElement('p');
    description.textContent = text;
    const buttons = document.createElement('div');
    for (const { label, choose } of choices) {
      const button = document.createElement('button');
      button.textContent = label;
      button.addEventListener('click', () => {
        dialog.close();
        choose();
      });
      buttons.append(button);
    }
    entry.append(name, description, buttons);
    return entry;
  }

  const createPlanEntry = (plan: FlightPlan): HTMLElement =>
    createEntry(
      plan.name,
      plan.description,
      VIEW_NAMES.map(([view, label]) => ({ label, choose: () => options.start(plan, view) })),
    );

  const createShipEntry = (): HTMLElement =>
    createEntry(
      'Selbst fliegen',
      'Steig in ein Raumschiff und flieg frei durch das Sonnensystem, mit Tastatur oder Controller.',
      [{ label: 'Losfliegen', choose: options.flyShip }],
    );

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
        const entries = (await options.loadFlights()).map(createPlanEntry);
        query('#flight-list').replaceChildren(...(options.canFlyShip() ? [createShipEntry()] : []), ...entries);
      } catch (error) {
        options.showError();
        throw error;
      }
      if (!dialog.open) dialog.showModal();
    },
  };
}
