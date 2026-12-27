import { onClick, query } from './dom';

interface Link {
  readonly text: string;
  readonly url: string;
}

export interface Credit {
  readonly usedFor: string;
  readonly source: Link;
  readonly license?: Link;
  readonly remark?: string;
}

export interface CreditsDialog {
  readonly isOpen: boolean;
  open(): void;
}

function createLink({ text, url }: Link): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = text;
  return link;
}

function createEntry({ usedFor, source, license, remark }: Credit): HTMLElement {
  const entry = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = usedFor;
  entry.append(title, createLink(source));
  if (license) entry.append(' · ', createLink(license));
  if (remark) {
    const text = document.createElement('p');
    text.textContent = remark;
    entry.append(text);
  }
  return entry;
}

export function createCreditsDialog(credits: readonly Credit[]): CreditsDialog {
  const dialog = query<HTMLDialogElement>('#credits');
  query('#credits-list').append(...credits.map(createEntry));
  onClick('#credits-close', () => dialog.close());
  onClick('#credits', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return {
    get isOpen() {
      return dialog.open;
    },
    open: () => dialog.showModal(),
  };
}
