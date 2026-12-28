interface KeyboardActions {
  isBlocked(): boolean;
  togglePlay(): void;
  openSearch(): void;
  openJourneys(): void;
  openFlights(): void;
  toggleFullPicture(): void;
  zoom(factor: number): void;
  showOverview(): void;
  changeRate(step: number): void;
}

export function attachKeyboard(actions: KeyboardActions): void {
  addEventListener('keydown', (event) => {
    const tagName = (event.target as Element).tagName;
    const isBrowserShortcut = event.ctrlKey || event.metaKey || event.altKey;
    if (isBrowserShortcut || /INPUT|BUTTON/.test(tagName) || actions.isBlocked()) return;
    switch (event.key) {
      case ' ':
        actions.togglePlay();
        event.preventDefault();
        break;
      case 's':
        // otherwise the letter would end up in the search field
        event.preventDefault();
        actions.openSearch();
        break;
      case 'r':
        actions.openJourneys();
        break;
      case 'm':
        actions.openFlights();
        break;
      case 'f':
        actions.toggleFullPicture();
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
