import { MathUtils, Vector3 } from 'three';
import type { Obstacle } from './ship';

// all angles in radians
interface AngleRange {
  readonly full: number;
  readonly none: number;
}

// how far the cross-hairs may be beside an object, and beside the one they are on already
const AIM_TOLERANCE = 0.035;
const KEPT_AIM_TOLERANCE = 0.05;
// angles between the nose and something fast, between which the ship starts to follow it
const PURSUIT_ANGLES: AngleRange = { full: 0.2, none: 0.45 };
// the same for what it follows already while a planet hides it, so that there is time to fly around that
const HIDDEN_PURSUIT_ANGLES: AngleRange = { full: 1.1, none: 1.5 };
// share of the range in which it is followed completely
const FULL_PURSUIT_SHARE = 0.6;
// how far from the middle of a body the way around it leads, in its radii
const CLEARANCE = 1.3;
const MAX_DETOUR = 1.5;

// the part of the way to the obstacle that lies in a direction, and how far the straight line misses its middle
function passBy(obstacle: Obstacle, position: Vector3, direction: Vector3): { along: number; offset: Vector3 } {
  const toObstacle = obstacle.position.clone().sub(position);
  const along = toObstacle.dot(direction);
  return { along, offset: direction.clone().multiplyScalar(along).sub(toObstacle) };
}

export function isHidden(target: Obstacle, position: Vector3, obstacles: readonly Obstacle[]): boolean {
  const toTarget = target.position.clone().sub(position);
  const distance = toTarget.length();
  const direction = toTarget.divideScalar(distance);
  return obstacles.some((obstacle) => {
    if (obstacle.id === target.id) return false;
    const { along, offset } = passBy(obstacle, position, direction);
    return along > 0 && along < distance && offset.length() < obstacle.radius;
  });
}

// what the cross-hairs are on
export function findAimedAt(
  position: Vector3,
  nose: Vector3,
  obstacles: readonly Obstacle[],
  previousId: string | undefined,
): Obstacle | null {
  const [best] = obstacles
    .map((obstacle) => {
      const toObstacle = obstacle.position.clone().sub(position);
      const visibleRadius = Math.asin(Math.min(1, obstacle.radius / toObstacle.length()));
      return { obstacle, angle: nose.angleTo(toObstacle), visibleRadius };
    })
    .filter(
      ({ obstacle, angle, visibleRadius }) =>
        angle - visibleRadius < (obstacle.id === previousId ? KEPT_AIM_TOLERANCE : AIM_TOLERANCE),
    )
    // so a small thing in front of a planet can be aimed at too
    .sort((first, second) => first.angle - second.angle)
    .filter(({ obstacle }) => !isHidden(obstacle, position, obstacles));
  return best?.obstacle ?? null;
}

const rangeShare = (target: Obstacle, position: Vector3): number =>
  target.pursuitRange
    ? 1 - MathUtils.smoothstep(position.distanceTo(target.position) / target.pursuitRange, FULL_PURSUIT_SHARE, 1)
    : 0;

// from 0 to 1, how much the ship moves along with something fast that its nose points at
function pursuitShare(target: Obstacle, position: Vector3, nose: Vector3, { full, none }: AngleRange): number {
  const angle = nose.angleTo(target.position.clone().sub(position));
  return (1 - MathUtils.smoothstep(angle, full, none)) * rangeShare(target, position);
}

// what the ship should move along with and how much, the marked target comes first
export function choosePursuit(
  position: Vector3,
  nose: Vector3,
  obstacles: readonly Obstacle[],
  { marked, followedId }: { marked: Obstacle | null; followedId: string | null },
): { target: Obstacle; share: number } | null {
  if (marked) return { target: marked, share: rangeShare(marked, position) };
  const [best] = obstacles
    .map((target) => ({ target, share: pursuitShare(target, position, nose, PURSUIT_ANGLES) }))
    .filter(({ target, share }) => share > 0 && !isHidden(target, position, obstacles))
    .sort((first, second) => second.share - first.share);
  if (best) return best;
  const followed = obstacles.find(({ id }) => id === followedId);
  if (!followed || !isHidden(followed, position, obstacles)) return null;
  return { target: followed, share: pursuitShare(followed, position, nose, HIDDEN_PURSUIT_ANGLES) };
}

// the direction to the target, or past the first body that is in the way
export function directionAround(target: Obstacle, position: Vector3, obstacles: readonly Obstacle[]): Vector3 {
  const toTarget = target.position.clone().sub(position);
  const distance = toTarget.length();
  const direction = toTarget.divideScalar(distance);
  // a satellite is closer to its planet than the usual clearance
  const clearanceOf = (obstacle: Obstacle): number =>
    Math.min(CLEARANCE, (1 + target.position.distanceTo(obstacle.position) / obstacle.radius) / 2);
  const [blocker] = obstacles
    .filter(({ id }) => id !== target.id)
    .map((obstacle) => ({ obstacle, clearance: clearanceOf(obstacle), ...passBy(obstacle, position, direction) }))
    .filter(
      ({ obstacle, clearance, along, offset }) =>
        along > 0 && along < distance && offset.length() < obstacle.radius * clearance,
    )
    .sort((first, second) => first.along - second.along);
  if (!blocker) return direction;

  const { obstacle, clearance, offset } = blocker;
  const miss = offset.length() / obstacle.radius;
  const toMiddle = obstacle.position.clone().sub(position);
  const middleDistance = toMiddle.length();
  toMiddle.divideScalar(middleDistance);
  const side = offset.addScaledVector(toMiddle, -offset.dot(toMiddle));
  // right behind the middle any side will do
  if (side.length() < obstacle.radius * 1e-3) side.crossVectors(toMiddle, new Vector3(0.3, 1, 0.2));
  // the further the line is inside the body, the wider the way around, without a jump when the line gets free
  const detour = Math.min(MAX_DETOUR, clearance + 2 * (clearance - miss));
  const angle = Math.asin(Math.min(1, (detour * obstacle.radius) / middleDistance));
  return toMiddle.multiplyScalar(Math.cos(angle)).addScaledVector(side.normalize(), Math.sin(angle));
}
