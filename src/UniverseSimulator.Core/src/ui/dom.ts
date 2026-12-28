export const query = <E extends Element = HTMLElement>(selector: string): E => {
  const element = document.querySelector<E>(selector);
  if (!element) throw new Error(`Element not found: ${selector}`);
  return element;
};

export const onClick = (selector: string, handler: (event: Event) => void): void => {
  query(selector).addEventListener('click', handler);
};

// reacts to clicks on any button inside the element and passes its data-v value
export const onButtonPick = (selector: string, handler: (value: string) => void): void => {
  onClick(selector, (event) => {
    const button = (event.target as Element).closest('button');
    if (button) handler(button.dataset.v ?? '');
  });
};

export const markPressed = (selector: string, value: string | number): void => {
  for (const button of document.querySelectorAll<HTMLButtonElement>(`${selector} button`)) {
    button.setAttribute('aria-pressed', String(button.dataset.v === String(value)));
  }
};
