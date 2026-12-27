interface KeyboardActions {
  isBlocked(): boolean;
  togglePlay(): void;
  zoom(factor: number): void;
  showOverview(): void;
  changeRate(step: number): void;
}

export function attachKeyboard(actions: KeyboardActions): void {
  addEventListener('keydown', (event) => {
    const tagName = (event.target as Element).tagName;
    if (/INPUT|BUTTON/.test(tagName) || actions.isBlocked()) return;
    switch (event.key) {
      case ' ':
        actions.togglePlay();
        event.preventDefault();
        break;
      case '+':
        actions.zoom(0.8);
        break;
      case '-':
        actions.zoom(1.25);
        break;
      case 'Escape':
        actions.showOverview();
        break;
      case 'ArrowRight':
        actions.changeRate(1);
        break;
      case 'ArrowLeft':
        actions.changeRate(-1);
        break;
    }
  });
}
