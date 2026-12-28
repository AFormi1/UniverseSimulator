import { onClick } from './dom';
import { showToast } from './toast';

export interface FullPicture {
  readonly isOn: boolean;
  enter(): void;
  // without filling the screen or a hint how to get back
  hideControls(): void;
  leave(): void;
}

// Shows nothing but the picture. Where the browser cannot fill the screen, like on an iPhone, only the controls go.
export function createFullPicture(onChange: () => void): FullPicture {
  let isOn = false;

  function show(isFull: boolean): void {
    if (isFull === isOn) return;
    isOn = isFull;
    document.body.classList.toggle('full-picture', isOn);
    onChange();
  }

  function enter(): void {
    show(true);
    showToast('Antippen zeigt alles wieder');
    if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(console.warn);
  }

  function leave(): void {
    show(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(console.warn);
  }

  onClick('#full-picture', enter);
  // the browser leaves on its own with Esc or the back button
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) show(false);
  });

  return {
    get isOn() {
      return isOn;
    },
    enter,
    hideControls: () => show(true),
    leave,
  };
}
