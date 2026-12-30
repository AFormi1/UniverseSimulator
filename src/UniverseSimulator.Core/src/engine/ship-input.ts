import type { ShipControls } from './ship';

// a stick is never exactly in the middle
const DEAD_ZONE = 0.12;

// The numbers are those of the standard layout. Without it a Logitech controller has the same ones from 3 on.
// the one with a 2 on a Logitech controller
const MARK_BUTTON = 0;
const RAW_MARK_BUTTON = 1;
const VIEW_BUTTON = 3;
const LEVEL_BUTTON = 4;
const BOOST_BUTTON = 5;
const BRAKE_BUTTON = 6;
const THRUST_BUTTON = 7;
const END_BUTTON = 8;
const PAD_UP_BUTTON = 12;
const PAD_DOWN_BUTTON = 13;
const PAD_LEFT_BUTTON = 14;
const PAD_RIGHT_BUTTON = 15;
const LEFT_STICK = { x: 0, y: 1 };
const RIGHT_STICK = { x: 2, y: 3 };
const RAW_RIGHT_STICK = { x: 2, y: 5 };
// without the standard layout the pad is an axis: from -1 for up clockwise to 1 for up left, beyond that when released
const RAW_PAD_AXIS = 9;
const RAW_PAD_DIRECTIONS = 8;

const CONTROL_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyX',
  'ShiftLeft', 'ShiftRight',
]);
const MARK_KEYS = new Set(['Digit2', 'Numpad2']);
const VIEW_KEYS = new Set(['Digit4', 'Numpad4']);

export interface ShipInputActions {
  toggleMark(): void;
  toggleView(): void;
  // the simulated time runs one step faster or slower
  changeTimeRate(step: 1 | -1): void;
  end(): void;
}

export interface ShipInput {
  // has to be called once per frame
  read(): ShipControls;
  detach(): void;
}

export const findGamepad = (): Gamepad | null =>
  // not there without https
  navigator.getGamepads?.().find((gamepad) => gamepad !== null && gamepad.axes.length >= 4) ?? null;

// finer near the middle than at the edge
function readAxis(gamepad: Gamepad | null, index: number): number {
  const value = gamepad?.axes[index] ?? 0;
  const amount = Math.max(0, Math.abs(value) - DEAD_ZONE) / (1 - DEAD_ZONE);
  return Math.sign(value) * Math.min(1, amount) ** 2;
}

const readButton = (gamepad: Gamepad | null, index: number): number => gamepad?.buttons[index]?.value ?? 0;

function readPad(gamepad: Gamepad | null): { right: number; up: number } {
  if (!gamepad) return { right: 0, up: 0 };
  if (gamepad.mapping === 'standard') {
    return {
      right: readButton(gamepad, PAD_RIGHT_BUTTON) - readButton(gamepad, PAD_LEFT_BUTTON),
      up: readButton(gamepad, PAD_UP_BUTTON) - readButton(gamepad, PAD_DOWN_BUTTON),
    };
  }
  const value = gamepad.axes[RAW_PAD_AXIS] ?? Infinity;
  if (Math.abs(value) > 1.05) return { right: 0, up: 0 };
  const angle = (Math.round(((value + 1) / 2) * (RAW_PAD_DIRECTIONS - 1)) / RAW_PAD_DIRECTIONS) * 2 * Math.PI;
  return { right: Math.round(Math.sin(angle)), up: Math.round(Math.cos(angle)) };
}

// keyboard and game controller, both can be used at the same time
export function attachShipInput(actions: ShipInputActions): ShipInput {
  const listeners = new AbortController();
  const { signal } = listeners;
  const heldKeys = new Set<string>();
  // what is held down already at the start does not count as a press
  let previousGamepad = findGamepad();
  let heldPadUp = readPad(previousGamepad).up;
  let heldButtons = new Set(previousGamepad?.buttons.flatMap(({ pressed }, index) => (pressed ? [index] : [])));

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    if (CONTROL_KEYS.has(event.code)) heldKeys.add(event.code);
    else if (event.repeat) return;
    else if (MARK_KEYS.has(event.code)) actions.toggleMark();
    else if (VIEW_KEYS.has(event.code)) actions.toggleView();
    else if (event.key === '+') actions.changeTimeRate(1);
    else if (event.key === '-') actions.changeTimeRate(-1);
    else if (event.code === 'Escape') actions.end();
    else return;
    event.preventDefault();
  }, { signal });
  addEventListener('keyup', (event) => heldKeys.delete(event.code), { signal });
  // the release of a key is not reported while another window is in front
  addEventListener('blur', () => heldKeys.clear(), { signal });

  const key = (...codes: string[]): number => Number(codes.some((code) => heldKeys.has(code)));

  function pressButtons(gamepad: Gamepad | null): void {
    const isNew = gamepad?.index !== previousGamepad?.index;
    previousGamepad = gamepad;
    const pressed = new Set(gamepad?.buttons.flatMap((button, index) => (button.pressed ? [index] : [])));
    const wasPressed = (index: number): boolean => !isNew && pressed.has(index) && !heldButtons.has(index);
    const isMarkPressed = wasPressed(gamepad?.mapping === 'standard' ? MARK_BUTTON : RAW_MARK_BUTTON);
    const isViewPressed = wasPressed(VIEW_BUTTON);
    const isEndPressed = wasPressed(END_BUTTON);
    heldButtons = pressed;
    const { up } = readPad(gamepad);
    if (up !== 0 && up !== heldPadUp && !isNew) actions.changeTimeRate(up > 0 ? 1 : -1);
    heldPadUp = up;
    if (isMarkPressed) actions.toggleMark();
    if (isViewPressed) actions.toggleView();
    if (isEndPressed) actions.end();
  }

  // The triggers only count after they have been released once, so that the ship never starts with thrust.
  let areTriggersReady = false;
  function readTriggers(gamepad: Gamepad | null): number {
    const thrust = readButton(gamepad, THRUST_BUTTON);
    const brake = readButton(gamepad, BRAKE_BUTTON);
    if (thrust < DEAD_ZONE && brake < DEAD_ZONE) areTriggersReady = true;
    return areTriggersReady ? thrust - brake : 0;
  }

  const add = (first: number, second: number): number => Math.max(-1, Math.min(1, first + second));

  return {
    read() {
      const gamepad = findGamepad();
      pressButtons(gamepad);
      const hasRawAxes = gamepad?.mapping !== 'standard' && gamepad?.axes[RAW_PAD_AXIS] !== undefined;
      const rightStick = hasRawAxes ? RAW_RIGHT_STICK : RIGHT_STICK;
      return {
        yawRight: add(key('ArrowRight') - key('ArrowLeft'), readAxis(gamepad, LEFT_STICK.x)),
        // the right stick is that of a plane: pulling it lifts the nose
        pitchUp: add(key('ArrowUp') - key('ArrowDown'), readAxis(gamepad, rightStick.y) - readAxis(gamepad, LEFT_STICK.y)),
        rollRight: add(key('KeyE') - key('KeyQ'), readAxis(gamepad, rightStick.x)),
        thrust: add(key('KeyW') - key('KeyS'), readTriggers(gamepad)),
        strafeRight: add(key('KeyD') - key('KeyA'), readPad(gamepad).right),
        isBoosting: key('ShiftLeft', 'ShiftRight') + readButton(gamepad, BOOST_BUTTON) > 0,
        isLevelling: key('KeyX') + readButton(gamepad, LEVEL_BUTTON) > 0,
      };
    },
    detach: () => listeners.abort(),
  };
}
