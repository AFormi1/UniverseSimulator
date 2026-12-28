import { Vector3 } from 'three';
import { mix } from '../../engine/math';
import type { CelestialBody } from './data/bodies';
import type { DisplayScale } from './display-scale';
import { createMoonEphemeris, heliocentricPosition } from './ephemeris';

export interface BodyState {
  readonly body: CelestialBody;
  // true position in AU, used for all numbers shown
  readonly au: Vector3;
  // position in the scene according to the display scale
  readonly position: Vector3;
  // below 1 while a space probe passes by, moons follow their planet
  enlargementShare: number;
}

export const createBodyState = (body: CelestialBody): BodyState => ({
  body,
  au: new Vector3(),
  position: new Vector3(),
  enlargementShare: 1,
});

export function findState<State extends BodyState>(states: ReadonlyMap<string, State>, id: string): State {
  const state = states.get(id);
  if (!state) throw new Error(`Unknown body: ${id}`);
  return state;
}

// Enlarged moons keep a fixed distance in radii of their parent. The offset is the true one in AU and gets used up.
export function placeAroundParent(
  position: Vector3,
  offset: Vector3,
  moonDistance: number,
  parent: BodyState,
  scale: DisplayScale,
): void {
  const distanceAu = offset.length();
  offset.y *= 1 - scale.flatness;
  const enlargedDistance = scale.bodyRadius(parent.body) * moonDistance;
  const enlargement = scale.enlargement * parent.enlargementShare;
  const distance = Math.exp(mix(Math.log(distanceAu), Math.log(enlargedDistance), enlargement));
  position.copy(parent.position).addScaledVector(offset.normalize(), distance);
}

// parents have to come before their moons
export function updateBodyPositions(
  states: ReadonlyMap<string, BodyState>,
  timeMs: number,
  scale: DisplayScale,
  enlargementShareOf: (planet: BodyState) => number,
): void {
  const moonPosition = createMoonEphemeris(timeMs);
  for (const state of states.values()) {
    const { body, au, position } = state;
    if (!body.parentId) {
      au.copy(heliocentricPosition(body, timeMs));
      position.copy(scale.place(au));
      state.enlargementShare = enlargementShareOf(state);
      continue;
    }
    const parent = findState(states, body.parentId);
    const offset = moonPosition(body);
    au.copy(parent.au).add(offset);
    state.enlargementShare = parent.enlargementShare;
    placeAroundParent(position, offset, body.moonDistance!, parent, scale);
  }
}
