import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

// how much of the distance to a surface is covered per second: right above it and in empty space
const NEAR_RATE = 0.25;
const SPACE_RATE = 1.8;
// distance from a surface, in radii of the body, from which on space counts as empty
const SPACE_RADII = 300;
const BOOST_FACTOR = 2;
const REVERSE_SHARE = 0.5;
// what lies beside or behind the ship slows it down less, otherwise leaving a planet would take forever
const LEAVING_GROWTH = 4;
// in radii of the nearest body, so that the ship also gets away from right above the ground
const LEAVING_RADII = 1.5;
// The speed grows by this factor e^x per second at most. Between planets it spans many orders of magnitude.
const SPEED_GROWTH = 2.6;
// radians per second
const YAW_RATE = 0.9;
const PITCH_RATE = 0.9;
const ROLL_RATE = 1.9;
// how fast the ship follows the controls, per second
const THRUST_RESPONSE = 4;
const TURN_RESPONSE = 6;
const LEVEL_RATE = 3;
// how close it may come to the middle of a body, in its radii
const MIN_HEIGHT = 1.02;

const UP = new Vector3(0, 1, 0);

// all from -1 to 1
export interface ShipControls {
  readonly yawRight: number;
  readonly pitchUp: number;
  readonly rollRight: number;
  readonly thrust: number;
  readonly strafeRight: number;
  readonly isBoosting: boolean;
  // turns the ship upright again
  readonly isLevelling: boolean;
}

// something the ship must not fly through, in scene units
export interface Obstacle {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly position: Vector3;
  readonly radius: number;
  // takes the ship along from this many times further away than others, for what is small and fast
  readonly grip?: number;
}

// what a level offers to a ship
export interface FlightSpace {
  // where the ship starts when nothing else is in the middle of the view
  readonly startTargetId: string;
  // how far it gets from the middle of the level
  readonly radius: number;
  // the sizes and distances have to be the real ones in this mode
  readonly scaleMode: number;
  readonly kmPerUnit: number;
  findObstacles(): Obstacle[];
}

export interface Ship {
  readonly position: Vector3;
  readonly orientation: Quaternion;
  // follow the controls smoothly, -1 to 1
  readonly yaw: number;
  readonly thrust: number;
  // 0 to 1
  readonly boost: number;
  readonly nearest: Obstacle;
  // to the nearest surface
  readonly gap: number;
  // relative to what is around it, in scene units per second
  readonly speed: number;
  advance(deltaSeconds: number, controls: ShipControls): void;
}

const distanceToSurface = (position: Vector3, obstacle: Obstacle): number =>
  position.distanceTo(obstacle.position) - obstacle.radius;

function findNearest(position: Vector3, obstacles: readonly Obstacle[]): Obstacle {
  return obstacles.reduce((nearest, obstacle) =>
    distanceToSurface(position, obstacle) < distanceToSurface(position, nearest) ? obstacle : nearest,
  );
}

// 0 while flying straight at something, 1 while flying away from it
const leavingShare = (direction: Vector3, toObstacle: Vector3): number =>
  (1 - direction.dot(toObstacle.clone().normalize())) / 2;

// the fastest that still feels controllable next to this obstacle
function speedBeside(obstacle: Obstacle, position: Vector3, direction: Vector3): number {
  const share = leavingShare(direction, obstacle.position.clone().sub(position)) ** 2;
  const gap = Math.max(0, distanceToSurface(position, obstacle));
  const emptiness = Math.min(1, Math.log(1 + gap / obstacle.radius) / Math.log(1 + SPACE_RADII));
  const clearance = gap * (1 + LEAVING_GROWTH * share) + obstacle.radius * LEAVING_RADII * share;
  return clearance * MathUtils.lerp(NEAR_RATE, SPACE_RATE, emptiness);
}

// Flies where its nose points and slows down by itself near everything. The nose is -z, y is up.
export function createShip(space: FlightSpace, start: { position: Vector3; direction: Vector3 }): Ship {
  const position = start.position.clone();
  const orientation = new Quaternion();
  let yaw = 0;
  let pitch = 0;
  let roll = 0;
  let thrust = 0;
  let strafe = 0;
  let boost = 0;
  let speed = 0;
  // what full thrust gives at the moment
  let fullSpeed = 0;

  // the level goes on changing its own vectors
  const remember = (obstacles: readonly Obstacle[]): Obstacle[] =>
    obstacles.map((obstacle) => ({ ...obstacle, position: obstacle.position.clone() }));
  let obstacles = remember(space.findObstacles());
  let nearest = findNearest(position, obstacles);

  const uprightAlong = (direction: Vector3): Quaternion =>
    new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(new Vector3(), direction, UP));
  orientation.copy(uprightAlong(start.direction));

  const directionOf = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).applyQuaternion(orientation);

  function turn(deltaSeconds: number, controls: ShipControls): void {
    const { damp } = MathUtils;
    yaw = damp(yaw, controls.yawRight, TURN_RESPONSE, deltaSeconds);
    pitch = damp(pitch, controls.pitchUp, TURN_RESPONSE, deltaSeconds);
    roll = damp(roll, controls.rollRight, TURN_RESPONSE, deltaSeconds);
    const rotate = (axis: Vector3, angle: number): void =>
      void orientation.multiply(new Quaternion().setFromAxisAngle(axis, angle * deltaSeconds));
    rotate(UP, -yaw * YAW_RATE);
    rotate(new Vector3(1, 0, 0), pitch * PITCH_RATE);
    rotate(new Vector3(0, 0, 1), -roll * ROLL_RATE);
    const nose = directionOf(0, 0, -1);
    // straight up or down there is no upright
    if (controls.isLevelling && Math.abs(nose.y) < 0.99) {
      orientation.slerp(uprightAlong(nose), 1 - Math.exp(-LEVEL_RATE * deltaSeconds));
    }
    orientation.normalize();
  }

  // The bodies move on and take the ship along, the nearer the more. So it stays beside a moving space station.
  function moveWithSurroundings(moved: readonly Obstacle[]): void {
    const drift = new Vector3();
    let weights = 0;
    const gripDistance = (obstacle: Obstacle): number =>
      Math.max(1e-15, distanceToSurface(position, obstacle)) / (obstacle.grip ?? 1);
    const smallest = Math.min(...obstacles.map(gripDistance));
    for (const { id, position: now } of moved) {
      const before = obstacles.find((obstacle) => obstacle.id === id);
      if (!before) continue;
      const weight = (smallest / gripDistance(before)) ** 3;
      drift.addScaledVector(now.clone().sub(before.position), weight);
      weights += weight;
    }
    if (weights > 0) position.addScaledVector(drift, 1 / weights);
  }

  function speedLimit(direction: Vector3): number {
    const outwardShare = 1 - leavingShare(direction, position);
    // beyond the edge only the way back is open
    const toEdge = Math.max(0, space.radius - position.length());
    const edgeLimit = outwardShare < 0.5 ? toEdge / (1 - outwardShare * 2) : Infinity;
    return Math.min(edgeLimit, ...obstacles.map((obstacle) => speedBeside(obstacle, position, direction)));
  }

  function keepOutside(): void {
    for (const { position: middle, radius } of obstacles) {
      const offset = position.clone().sub(middle);
      if (offset.length() < radius * MIN_HEIGHT) position.copy(middle).add(offset.setLength(radius * MIN_HEIGHT));
    }
  }

  return {
    position,
    orientation,
    get yaw() {
      return yaw;
    },
    get thrust() {
      return thrust;
    },
    get boost() {
      return boost;
    },
    get nearest() {
      return nearest;
    },
    get gap() {
      return distanceToSurface(position, nearest);
    },
    get speed() {
      return speed;
    },
    advance(deltaSeconds, controls) {
      const { damp } = MathUtils;
      turn(deltaSeconds, controls);
      thrust = damp(thrust, controls.thrust, THRUST_RESPONSE, deltaSeconds);
      strafe = damp(strafe, controls.strafeRight, THRUST_RESPONSE, deltaSeconds);
      boost = damp(boost, Number(controls.isBoosting && controls.thrust > 0), THRUST_RESPONSE, deltaSeconds);

      const moved = space.findObstacles();
      moveWithSurroundings(moved);
      obstacles = remember(moved);
      nearest = findNearest(position, obstacles);

      const forward = thrust < 0 ? thrust * REVERSE_SHARE : thrust;
      const push = directionOf(strafe * REVERSE_SHARE, 0, -forward);
      const strength = Math.min(1, push.length());
      const before = position.clone();
      const startSpeed = distanceToSurface(position, nearest) * NEAR_RATE + nearest.radius * MIN_HEIGHT * 0.05;
      if (strength > 1e-3) {
        const direction = push.normalize();
        const limit = speedLimit(direction);
        fullSpeed = Math.min(limit, Math.max(fullSpeed, startSpeed) * Math.exp(SPEED_GROWTH * deltaSeconds));
        position.addScaledVector(direction, fullSpeed * strength * MathUtils.lerp(1, BOOST_FACTOR, boost) * deltaSeconds);
      } else fullSpeed = 0;
      keepOutside();
      // less than it should be when the ground is in the way
      if (deltaSeconds > 0) speed = position.distanceTo(before) / deltaSeconds;
      nearest = findNearest(position, obstacles);
    },
  };
}
