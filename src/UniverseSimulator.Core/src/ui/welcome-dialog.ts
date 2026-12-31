import { onClick, query } from './dom';

const STORAGE_KEY = 'welcome-confirmed-at';
const VALIDITY_MS = 365 * 24 * 60 * 60 * 1000;

export interface WelcomeDialog {
  readonly isOpen: boolean;
  openIfUnconfirmed(): void;
}

function isConfirmed(): boolean {
  try {
    const ageMs = Date.now() - Date.parse(localStorage.getItem(STORAGE_KEY) ?? '');
    // without a valid date the age is NaN, which fails both comparisons
    return ageMs >= 0 && ageMs < VALIDITY_MS;
  } catch {
    return false;
  }
}

function saveConfirmation(): void {
  try {
    localStorage.setItem(STORAGE_KEY, new Date().toISOString());
  } catch {
    // without storage the page asks again next time
  }
}

export function createWelcomeDialog(openCredits: () => void): WelcomeDialog {
  const dialog = query<HTMLDialogElement>('#welcome');
  // for browsers that do not know closedby="none"
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  onClick('#welcome-credits', openCredits);
  onClick('#welcome-confirm', () => {
    saveConfirmation();
    dialog.close();
  });
  return {
    get isOpen() {
      return dialog.open;
    },
    openIfUnconfirmed() {
      if (!isConfirmed()) dialog.showModal();
    },
  };
}
