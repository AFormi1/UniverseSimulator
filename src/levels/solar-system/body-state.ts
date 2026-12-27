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
}

export const createBodyState = (body: CelestialBody): BodyState => ({
  body,
  au: new Vector3(),
  position: new Vector3(),
});

export function findState<State extends BodyState>(states: ReadonlyMap<string, State>, id: string): State {
  const state = states.get(id);
  if (!state) throw new Error(`Unknown body: ${id}`);
  return state;
}

// parents have to come before their moons
export function updateBodyPositions(
  states: ReadonlyMap<string, BodyState>,
  timeMs: number,
  scale: DisplayScale,
): void {
  const moonPosition = createMoonEphemeris(timeMs);
  for (const { body, au, position } of states.values()) {
    if (!body.parentId) {
      au.copy(heliocentricPosition(body, timeMs));
      position.copy(scale.place(au));
      continue;
    }
    const parent = findState(states, body.parentId);
    const offset = moonPosition(body);
    const distanceAu = offset.length();
    au.copy(parent.au).add(offset);
    // enlarged moons keep a fixed distance in parent radii
    offset.y *= 1 - scale.flatness;
    const enlargedDistance = scale.bodyRadius(parent.body) * body.moonDistance!;
    const distance = Math.exp(mix(Math.log(distanceAu), Math.log(enlargedDistance), scale.enlargement));
    position.copy(parent.position).addScaledVector(offset.normalize(), distance);
  }
}
