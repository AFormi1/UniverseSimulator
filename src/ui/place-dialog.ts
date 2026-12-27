import { isValidPlace, type Place } from '../engine/place';
import { onClick, query } from './dom';
import { showToast } from './toast';

const LOCATE_TIMEOUT_MS = 15e3;

export interface PlaceDialog {
  readonly isOpen: boolean;
  open(place: Place): void;
}

export function createPlaceDialog(choose: (place: Place) => void): PlaceDialog {
  const dialog = query<HTMLDialogElement>('#place');
  const latitude = query<HTMLInputElement>('#latitude');
  const longitude = query<HTMLInputElement>('#longitude');

  function accept(place: Place): void {
    dialog.close();
    choose(place);
  }

  onClick('#place-close', () => dialog.close());
  onClick('#place', (event) => {
    if (event.target === dialog) dialog.close();
  });
  onClick('#locate', () => {
    if (!navigator.geolocation) {
      showToast('Dieser Browser kann den Standort nicht bestimmen');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => accept({ latitudeDeg: coords.latitude, longitudeDeg: coords.longitude }),
      () => showToast('Standort nicht verfügbar. Bitte Koordinaten eintippen.'),
      { timeout: LOCATE_TIMEOUT_MS },
    );
  });
  query('#place form').addEventListener('submit', (event) => {
    event.preventDefault();
    const place = { latitudeDeg: latitude.valueAsNumber, longitudeDeg: longitude.valueAsNumber };
    if (isValidPlace(place)) accept(place);
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    open({ latitudeDeg, longitudeDeg }) {
      latitude.value = latitudeDeg.toFixed(2);
      longitude.value = longitudeDeg.toFixed(2);
      dialog.showModal();
    },
  };
}
