import { query } from './dom';

let hideTimer: number | undefined;

export function showToast(message: string, durationMs = 3800): void {
  const toast = query('#toast');
  toast.textContent = message;
  toast.classList.add('on');
  clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => toast.classList.remove('on'), durationMs);
}
