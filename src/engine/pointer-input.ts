export interface PointerActions {
  startDrag(): void;
  rotate(dx: number, dy: number): void;
  pan(dx: number, dy: number): void;
  zoom(factor: number): void;
  tap(x: number, y: number): void;
  pressMiddleButton(): void;
  isDragPanning(): boolean;
}

const TAP_TOLERANCE = 6;
const MAIN_BUTTON = 0;
const MIDDLE_BUTTON = 1;

export function attachPointerInput(canvas: HTMLCanvasElement, actions: PointerActions): void {
  const pointers = new Map<number, [x: number, y: number]>();
  let movedDistance = 0;
  let pinchDistance = 0;

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 1) movedDistance = 0;
    pinchDistance = 0;
    if (event.button === MIDDLE_BUTTON) actions.pressMiddleButton();
  });
  // keeps the browser from starting its automatic scrolling
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === MIDDLE_BUTTON) event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const dx = event.clientX - previous[0];
    const dy = event.clientY - previous[1];
    movedDistance += Math.abs(dx) + Math.abs(dy);
    if (movedDistance < TAP_TOLERANCE && pointers.size === 1) return;
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    actions.startDrag();
    if (pointers.size > 1) {
      const [first, second] = [...pointers.values()];
      const distance = Math.hypot(first[0] - second[0], first[1] - second[1]);
      if (pinchDistance) actions.zoom(pinchDistance / distance);
      pinchDistance = distance;
      actions.pan(dx / 2, dy / 2);
      movedDistance = 99;
    } else if (actions.isDragPanning() || event.buttons === 2 || event.shiftKey) {
      actions.pan(dx, dy);
    } else {
      actions.rotate(dx, dy);
    }
  });

  const release = (event: PointerEvent): void => {
    const wasDown = pointers.delete(event.pointerId);
    const isClick = event.type === 'pointerup' && event.button === MAIN_BUTTON;
    if (wasDown && isClick && movedDistance < TAP_TOLERANCE && !pointers.size) {
      actions.tap(event.clientX, event.clientY);
    }
    pinchDistance = 0;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      actions.zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.003));
    },
    { passive: false },
  );
}
