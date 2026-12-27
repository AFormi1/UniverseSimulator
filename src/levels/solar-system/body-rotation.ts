import { Quaternion, Vector3 } from 'three';
import type { LevelFrame } from '../../engine/level';
import { DAY_MS } from '../../engine/math';
import type { BodyState } from './body-state';
import { basisRotation, rotationAt } from './ephemeris';

// faster spinning would only flicker, so it is slowed down to this; all bodies are exact up to 1 day per second
const MAX_TURNS_PER_SECOND = 2.5;

export interface SpinningBody extends BodyState {
  readonly rotation: Quaternion;
  // differs from the shown time only while the spin is slowed down
  spinTimeMs: number;
}

// the parent has to be updated before its moons
export function updateRotation(state: SpinningBody, parent: SpinningBody | undefined, frame: LevelFrame): void {
  const spin = state.body.rotation;
  if (!spin) return;

  if (spin.source === 'locked') {
    if (!parent) throw new Error(`${state.body.id} is locked but has no parent`);
    const pole = new Vector3(0, 1, 0).applyQuaternion(parent.rotation);
    state.rotation.copy(basisRotation(parent.position.clone().sub(state.position), pole));
    return;
  }

  const turnsPerSecond = (Math.abs(frame.timeRate) * 1e3) / DAY_MS / spin.periodDays;
  // the spin of a moon has to stay in step with its orbit
  if (parent || turnsPerSecond <= MAX_TURNS_PER_SECOND) state.spinTimeMs = frame.timeMs;
  else {
    state.spinTimeMs += Math.sign(frame.timeRate) * frame.deltaSeconds * MAX_TURNS_PER_SECOND * spin.periodDays * DAY_MS;
  }
  state.rotation.copy(rotationAt(state.body.id, spin, state.spinTimeMs));
}
