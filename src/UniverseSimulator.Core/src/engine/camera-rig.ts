import { MathUtils, PerspectiveCamera, Quaternion, Spherical, Vector3 } from 'three';
import type { Pose, Transition } from './level';
import { DEG_TO_RAD, mix } from './math';
import { prefersReducedMotion } from './motion';
import { createZoomPath, CURVATURE, type ZoomPath } from './zoom-path';

const FIELD_OF_VIEW = 45;
const HALF_FIELD_TANGENT = Math.tan((FIELD_OF_VIEW / 2) * DEG_TO_RAD);
// height of the view in camera distances
const VIEW_HEIGHT_SHARE = 2 * HALF_FIELD_TANGENT;
const FLIGHT_SECONDS = 1.5;
// of a journey, in lengths of a zoom path per second
const TRAVEL_SPEED = 1.3;
// per second
const TRAVEL_ACCELERATION = 1;
// a journey never stands still, at its stops it goes on this slowly
const DRIFT_SPEED = 0.04;
// radians per second
const DRIFT_TURN_RATE = 0.03;
// how fast the drift ends with the journey, per second
const DRIFT_END_RATE = 3;
const TRANSITION_MS = 1100;
// how fast the camera gets upright again, per second
const UPRIGHT_RATE = 2;

export const OVERVIEW_POLAR_ANGLE = 1.02;
export const OVERVIEW_AZIMUTH = 0.6;
// not 0, where the camera's up direction is undefined
export const FLAT_POLAR_ANGLE = 1e-4;

const MIN_POLAR_ANGLE = 0.03;
const MAX_POLAR_ANGLE = 3.1;
const INSIDE_FIELD_OF_VIEW = 60;
const MIN_FIELD_OF_VIEW = 0.5;
const MAX_FIELD_OF_VIEW = 100;
const INSIDE_NEAR = 1e-4;
// how fast the camera gets used to turning with another target, per second
const TURNING_EASE_RATE = 3;
const NO_TURN = new Quaternion();
// how close the camera may come to the middle of a planet, in its radii
const MIN_GROUND_DISTANCE = 1.02;
// how much higher a flight around it rises on the way at most, in its radii
const MAX_FLIGHT_LIFT = 0.5;
// a flight that starts closer to its middle than this, in its radii, leads around it
const AROUND_DISTANCE = 1.5;
const MIN_FAR = 9e3;
// in camera distances
const FAR_SHARE = 20;

const shortestTurn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Leads from a place above a planet around it to another one, null if it does not start there. The way is chosen only
// once, because the target may turn to exactly the other side in the meantime.
function createArc({ center, radius }: Ground, from: Vector3, to: Vector3): Arc | null {
  const start = from.clone().sub(center);
  const startHeight = start.length();
  // from the middle itself, where the planet was the target, the straight way is right
  if (startHeight < radius * 0.5 || startHeight > radius * AROUND_DISTANCE) return null;
  start.normalize();
  const firstEnd = to.clone().sub(center).normalize();
  const turn = new Quaternion().setFromUnitVectors(start, firstEnd);
  return (middle, target, share) => {
    const end = target.clone().sub(middle);
    const height = mix(startHeight, end.length(), share);
    const correction = new Quaternion().setFromUnitVectors(firstEnd, end.normalize());
    return start
      .clone()
      .applyQuaternion(new Quaternion().slerp(turn, share))
      .applyQuaternion(new Quaternion().slerp(correction, share))
      .multiplyScalar(height)
      .add(middle);
  };
}

const smootherstep = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

// what of a flight differs between a short one and a trip
interface FlightPath {
  // returns the share of the way that is done, 1 at the end
  advance(deltaSeconds: number): number;
  at(share: number): { moved: number; distance: number };
  // what the distance goes on with after landing, as a rate per second, null for a full stop
  readonly driftZoomRate: number | null;
}

// a planet that the camera must not fly through
export interface Ground {
  readonly center: Vector3;
  readonly radius: number;
}

// what the camera turns with
export interface TurningTarget {
  readonly id: string;
  readonly rotation: Quaternion;
  // the camera must not sink into the planet below
  readonly maxPolarAngle: number;
}

// the view of something that moves on its own, instead of circling a target
export interface FreeView {
  // drawn at the origin
  readonly position: Vector3;
  // of the camera, relative to that position
  readonly offset: Vector3;
  readonly orientation: Quaternion;
  readonly fieldOfView: number;
  readonly near: number;
}

// where the point looked at is, for the middle of the planet, the target and the share of the way
type Arc = (middle: Vector3, target: Vector3, share: number) => Vector3;

interface Drift {
  readonly zoomRate: number;
  isEnding: boolean;
  // from 1 to 0 while it ends
  amount: number;
}

interface Flight extends Pose {
  readonly path: FlightPath;
  readonly fromCenter: Vector3;
  readonly fromPolarAngle: number;
  readonly fromAzimuth: number;
  readonly fromPan: Vector3;
  // of the way that is done
  share: number;
  // how far apart start and target are
  length: number;
  // around a planet, null straight ahead, undefined before the first step
  arc?: Arc | null;
  // share at which the camera began to turn with the target
  turnShare: number;
  onLanded?(): void;
}

// what is left to turn after a view was taken over from another level
interface Settling {
  readonly fromDistance: number;
  readonly toDistance: number;
  readonly polarChange: number;
  readonly roll: number;
  progress: number;
}

export class CameraRig {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.01, MIN_FAR);
  distance = 70;
  polarAngle = 1.05;
  azimuth = OVERVIEW_AZIMUTH;
  readonly pan = new Vector3();
  // the point the camera looks at, it is drawn at the origin
  readonly origin = new Vector3();
  private readonly center = new Vector3();
  // the camera sits at its target and looks around instead of circling it
  private isInsideTarget = false;
  // the look angles are relative to this rotation, null stands for the fixed stars
  private lookFrame: Quaternion | null = null;
  private insideNear = INSIDE_NEAR;
  // the camera circles its target relative to this rotation
  private readonly turningView = new Quaternion();
  // what it turns with, null for the fixed stars
  private turningTargetId: string | null = null;
  private maxPolarAngle = MAX_POLAR_ANGLE;
  // difference to the rotation of that target, fades out
  private readonly turnLeft = new Quaternion();
  private readonly turnAtStart = new Quaternion();
  // turn around the line of sight, only left over from another level
  private roll = 0;
  private settling: Settling | null = null;
  private flight: Flight | null = null;
  // kept from one part of a trip to the next
  private travelSpeed = 0;
  private drift: Drift | null = null;
  private transition: ((nowMs: number) => void) | null = null;
  private viewOffset: number | null = null;
  private targetViewOffset = 0;
  private width = 1;
  private height = 1;

  get isFlying(): boolean {
    return this.flight !== null;
  }

  // the field of view belongs to the height, so an upright screen has to be further away to show the same width
  get widthShare(): number {
    return Math.min(1, this.width / this.height);
  }

  // half of what fits into the narrower side of the view
  get viewRadius(): number {
    return this.viewRadiusAt(this.distance);
  }

  set viewRadius(radius: number) {
    this.distance = this.distanceFor(radius);
  }

  viewRadiusAt(distance: number): number {
    return distance * HALF_FIELD_TANGENT * this.widthShare;
  }

  distanceFor(viewRadius: number): number {
    return viewRadius / (HALF_FIELD_TANGENT * this.widthShare);
  }

  // where the point looked at is on the screen, in pixels from the top
  get screenCenterY(): number {
    return this.height / 2 - (this.viewOffset ?? 0);
  }

  get isInside(): boolean {
    return this.isInsideTarget;
  }

  // looks along the given direction from the target itself, nothing closer than near is drawn
  enterInside(direction: Vector3, near = INSIDE_NEAR): void {
    this.insideNear = near;
    this.isInsideTarget = true;
    this.lookFrame = null;
    this.pan.set(0, 0, 0);
    this.camera.fov = INSIDE_FIELD_OF_VIEW;
    this.setLookDirection(direction);
  }

  leaveInside(): void {
    this.setLookFrame(null);
    this.isInsideTarget = false;
    this.camera.fov = FIELD_OF_VIEW;
  }

  // keeps looking in the same direction
  setLookFrame(frame: Quaternion | null): void {
    const direction = this.lookDirection();
    if (this.lookFrame) direction.applyQuaternion(this.lookFrame);
    this.lookFrame = frame && frame.clone();
    if (this.lookFrame) direction.applyQuaternion(this.lookFrame.clone().invert());
    this.setLookDirection(direction);
  }

  updateLookFrame(frame: Quaternion): void {
    this.lookFrame?.copy(frame);
  }

  // Lets the camera turn with a target, null stops that. The picture does not jump when it begins or ends.
  turnWith(target: TurningTarget | null, deltaSeconds: number): void {
    this.maxPolarAngle = target?.maxPolarAngle ?? MAX_POLAR_ANGLE;
    const previous = this.turningView.clone();
    const rotation = target?.rotation ?? NO_TURN;
    const targetId = target?.id ?? null;
    if (targetId !== this.turningTargetId) {
      this.turningTargetId = targetId;
      this.turnLeft.copy(rotation).invert().premultiply(previous);
      this.turnAtStart.copy(this.turnLeft);
      if (this.flight) this.flight.turnShare = this.flight.share;
    }
    const easing = prefersReducedMotion ? 1 : 1 - Math.exp(-TURNING_EASE_RATE * deltaSeconds);
    // around a planet it has to turn just as fast as it flies
    if (this.flight?.arc) {
      const { share, turnShare } = this.flight;
      this.turnLeft.slerpQuaternions(this.turnAtStart, NO_TURN, (share - turnShare) / (1 - turnShare));
    } else this.turnLeft.slerp(NO_TURN, easing);
    this.turningView.copy(this.turnLeft).multiply(rotation);
    this.pan.applyQuaternion(previous.invert().premultiply(this.turningView));
    if (target && this.polarAngle > this.maxPolarAngle) {
      this.polarAngle = mix(this.polarAngle, this.maxPolarAngle, easing);
    }
  }

  // bottomInset is the screen space covered by the controls
  resize(width: number, height: number, bottomInset: number): void {
    this.width = width;
    this.height = height;
    this.targetViewOffset = bottomInset / 2;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  overviewDistance(radius: number): number {
    return this.distanceFor(radius) * 0.95;
  }

  // Continues a view of another level: first with the same orientation, then it turns to the usual view while the user
  // zooms on to the settled distance.
  takeOver(orientation: Quaternion, viewRadius: number, settledDistance: number): void {
    this.turningTargetId = null;
    this.turnLeft.identity();
    this.turningView.identity();
    this.viewRadius = viewRadius;
    this.setLookDirection(new Vector3(0, 0, -1).applyQuaternion(orientation));
    this.roll = 0;
    this.circleTarget();
    const { z, w } = this.camera.quaternion.clone().invert().multiply(orientation);
    this.roll = shortestTurn(0, 2 * Math.atan2(z, w));
    this.settling = {
      fromDistance: this.distance,
      toDistance: settledDistance,
      polarChange: OVERVIEW_POLAR_ANGLE - this.polarAngle,
      roll: this.roll,
      progress: 0,
    };
  }

  // onLanded is only called when the flight is not interrupted
  flyTo(pose: Pose, onLanded?: () => void): void {
    const fromLog = Math.log(this.distance);
    const toLog = Math.log(pose.distance);
    let progress = 0;
    const path: FlightPath = {
      advance(deltaSeconds) {
        progress = Math.min(1, progress + deltaSeconds / FLIGHT_SECONDS);
        return smootherstep(progress);
      },
      at: (share) => ({ moved: share, distance: Math.exp(mix(fromLog, toLog, share)) }),
      driftZoomRate: null,
    };
    this.startFlight(pose, path, onLanded);
  }

  // moved is how far the point looked at moves, the others are camera distances
  travelPath(moved: number, fromDistance: number, toDistance: number): ZoomPath {
    return createZoomPath(moved, fromDistance * VIEW_HEIGHT_SHARE, toDistance * VIEW_HEIGHT_SHARE);
  }

  // Like a flight, but made to be watched: it takes its time and zooms out on the way if the target is far away.
  // Another part of the trip with the given length may follow, then it keeps its speed.
  travelTo(
    pose: Pose,
    focusPosition: Vector3,
    { followingLength, canDriftOutward }: { followingLength: number; canDriftOutward: boolean },
    onLanded: () => void,
  ): void {
    // another trip has been given up on the way
    if (this.flight) this.travelSpeed = DRIFT_SPEED;
    this.center.add(this.pan);
    this.pan.set(0, 0, 0);
    const zoomPath = this.travelPath(this.center.distanceTo(focusPosition), this.distance, pose.distance);
    const { length } = zoomPath;
    const isEndingInward = zoomPath.at(1).viewHeight < zoomPath.at(0.98).viewHeight;
    const driftZoomRate = DRIFT_SPEED * CURVATURE * (isEndingInward || !canDriftOutward ? -1 : 1);
    let travelled = 0;
    const path: FlightPath = {
      advance: (deltaSeconds) => {
        const remaining = length - travelled + followingLength;
        const brakingSpeed = Math.sqrt(DRIFT_SPEED ** 2 + 2 * TRAVEL_ACCELERATION * Math.max(0, remaining));
        this.travelSpeed = Math.min(TRAVEL_SPEED, brakingSpeed, this.travelSpeed + TRAVEL_ACCELERATION * deltaSeconds);
        travelled += this.travelSpeed * deltaSeconds;
        // a part of a trip may have no length at all
        return travelled < length ? travelled / length : 1;
      },
      at(share) {
        const { moved, viewHeight } = zoomPath.at(share);
        return { moved, distance: viewHeight / VIEW_HEIGHT_SHARE };
      },
      driftZoomRate: followingLength ? null : driftZoomRate,
    };
    this.startFlight(pose, path, onLanded);
  }

  private startFlight(pose: Pose, path: FlightPath, onLanded?: () => void): void {
    this.settling = null;
    this.drift = null;
    this.turnAtStart.copy(this.turnLeft);
    this.flight = {
      distance: pose.distance,
      polarAngle: pose.polarAngle,
      azimuth: this.azimuth + shortestTurn(this.azimuth, pose.azimuth),
      path,
      fromCenter: this.center.clone(),
      fromPolarAngle: this.polarAngle,
      fromAzimuth: this.azimuth,
      fromPan: this.pan.clone(),
      share: 0,
      length: 0,
      turnShare: 0,
      onLanded,
    };
  }

  finishFlight(): void {
    if (!this.flight) return;
    this.distance = this.flight.distance;
    this.pan.set(0, 0, 0);
    this.flight = null;
  }

  // stops the flight without the picture jumping
  cancelFlight(focusPosition: Vector3): void {
    this.travelSpeed = 0;
    if (this.drift) this.drift.isEnding = true;
    if (!this.flight) return;
    this.flight = null;
    this.pan.copy(this.origin).sub(focusPosition);
  }

  // follows another position without the picture jumping
  retarget(focusPosition: Vector3): void {
    this.center.copy(focusPosition);
    this.pan.copy(this.origin).sub(focusPosition);
  }

  // the target moves to the middle faster than the camera comes closer
  zoomToTarget(factor: number): void {
    this.pan.multiplyScalar(factor * factor);
    this.zoom(factor);
  }

  startTransition(apply: Transition): void {
    const startMs = performance.now();
    this.transition = (nowMs) => {
      const linear = prefersReducedMotion ? 1 : Math.min(1, (nowMs - startMs) / TRANSITION_MS);
      apply(linear * linear * (3 - 2 * linear));
      if (linear === 1) this.transition = null;
    };
  }

  // only adds to the angles, so the user can rotate during the turn
  createTurn(polarAngle: number, azimuth: number): Transition {
    this.settling = null;
    const polarChange = polarAngle - this.polarAngle;
    const azimuthChange = shortestTurn(this.azimuth, azimuth);
    let previousProgress = 0;
    return (progress) => {
      const step = progress - previousProgress;
      previousProgress = progress;
      this.polarAngle = Math.min(MAX_POLAR_ANGLE, this.polarAngle + polarChange * step);
      this.azimuth += azimuthChange * step;
    };
  }

  advanceTransition(nowMs: number): void {
    this.transition?.(nowMs);
  }

  finishTransition(): void {
    this.transition?.(Infinity);
  }

  centerOn(position: Vector3): void {
    this.center.copy(position);
  }

  follow(focusPosition: Vector3, deltaSeconds: number, ground: Ground | null = null): void {
    const flight = this.flight;
    if (flight) {
      const { path } = flight;
      const share = prefersReducedMotion ? 1 : path.advance(deltaSeconds);
      const { moved, distance } = path.at(share);
      flight.share = share;
      flight.length = flight.fromCenter.distanceTo(focusPosition);
      if (flight.arc === undefined) flight.arc = ground && createArc(ground, flight.fromCenter, focusPosition);
      if (ground && flight.arc) this.center.copy(flight.arc(ground.center, focusPosition, moved));
      else this.center.lerpVectors(flight.fromCenter, focusPosition, moved);
      this.distance = distance;
      this.polarAngle = mix(flight.fromPolarAngle, flight.polarAngle, share);
      this.azimuth = mix(flight.fromAzimuth, flight.azimuth, share);
      this.pan.copy(flight.fromPan).multiplyScalar(1 - moved);
      if (share === 1) {
        this.flight = null;
        const { driftZoomRate } = path;
        if (driftZoomRate !== null && !prefersReducedMotion) {
          this.drift = { zoomRate: driftZoomRate, isEnding: false, amount: 1 };
        }
      }
    } else {
      this.center.copy(focusPosition);
      this.advanceDrift(deltaSeconds);
    }
    this.origin.copy(this.center).add(this.pan);
    if (flight && !this.flight) flight.onLanded?.();
  }

  private advanceDrift(deltaSeconds: number): void {
    const { drift } = this;
    if (!drift) return;
    if (drift.isEnding) drift.amount *= Math.exp(-DRIFT_END_RATE * deltaSeconds);
    if (drift.amount < 0.01) this.drift = null;
    this.distance *= Math.exp(drift.zoomRate * drift.amount * deltaSeconds);
    // seen straight from above, north stays up
    if (this.polarAngle > FLAT_POLAR_ANGLE) this.azimuth += DRIFT_TURN_RATE * drift.amount * deltaSeconds;
  }

  update(deltaSeconds: number, minDistance: number, maxDistance: number, ground: Ground | null): void {
    this.distance = Math.min(maxDistance / this.widthShare, Math.max(minDistance, this.distance));
    if (this.isInsideTarget) {
      this.camera.position.set(0, 0, 0);
      this.camera.lookAt(this.lookDirection());
      if (this.lookFrame) this.camera.quaternion.premultiply(this.lookFrame);
      this.camera.near = this.insideNear;
    } else {
      this.settle(deltaSeconds);
      this.circleTarget();
      if (ground) this.stayAbove(ground);
      this.camera.near = this.distance * 0.03;
    }
    this.camera.far = Math.max(MIN_FAR, this.distance * FAR_SHARE);
    this.updateProjection(deltaSeconds);
  }

  showFreely({ position, offset, orientation, fieldOfView, near }: FreeView, deltaSeconds: number): void {
    this.origin.copy(position);
    this.camera.position.copy(offset);
    this.camera.quaternion.copy(orientation);
    this.camera.fov = fieldOfView;
    this.camera.near = near;
    this.camera.far = MIN_FAR;
    this.updateProjection(deltaSeconds);
  }

  // the camera circles a target again
  leaveFreeView(): void {
    this.camera.fov = FIELD_OF_VIEW;
  }

  private updateProjection(deltaSeconds: number): void {
    this.viewOffset =
      this.viewOffset === null || prefersReducedMotion
        ? this.targetViewOffset
        : this.viewOffset + (this.targetViewOffset - this.viewOffset) * Math.min(1, deltaSeconds * 4);
    this.camera.setViewOffset(this.width, this.height, 0, this.viewOffset, this.width, this.height);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  rotateBy(dx: number, dy: number): void {
    // from inside the sky follows the pointer, which is the opposite turn
    const radiansPerPixel = this.isInsideTarget ? (-this.camera.fov * DEG_TO_RAD) / this.height : 0.006;
    this.azimuth -= dx * radiansPerPixel;
    this.polarAngle = Math.min(this.maxPolarAngle, Math.max(MIN_POLAR_ANGLE, this.polarAngle - dy * radiansPerPixel));
  }

  panBy(dx: number, dy: number): void {
    if (this.isInsideTarget) {
      this.rotateBy(dx, dy);
      return;
    }
    const unitsPerPixel = (this.distance * 2 * HALF_FIELD_TANGENT) / this.height;
    const right = new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    this.pan.addScaledVector(right, -dx * unitsPerPixel).addScaledVector(up, dy * unitsPerPixel);
  }

  zoom(factor: number): void {
    if (this.isInsideTarget) {
      this.camera.fov = Math.min(MAX_FIELD_OF_VIEW, Math.max(MIN_FIELD_OF_VIEW, this.camera.fov * factor));
      return;
    }
    this.flight = null;
    this.distance *= factor;
  }

  private circleTarget(): void {
    this.camera.position.setFromSphericalCoords(this.distance, this.polarAngle, this.azimuth);
    this.camera.lookAt(0, 0, 0);
    this.camera.rotateZ(this.roll);
    this.camera.position.applyQuaternion(this.turningView);
    this.camera.quaternion.premultiply(this.turningView);
  }

  private stayAbove({ center, radius }: Ground): void {
    const { flight } = this;
    const lift = flight ? Math.min(radius, flight.length) * MAX_FLIGHT_LIFT * Math.sin(Math.PI * flight.share) : 0;
    const minHeight = radius * MIN_GROUND_DISTANCE + lift;
    const middle = center.clone().sub(this.origin);
    const offset = this.camera.position.clone().sub(middle);
    if (offset.length() >= minHeight) return;
    const previousDirection = this.camera.position.clone().normalize();
    this.camera.position.copy(middle).add(offset.setLength(minHeight));
    // lookAt would spin the picture when it points straight down
    const direction = this.camera.position.clone().normalize();
    this.camera.quaternion.premultiply(new Quaternion().setFromUnitVectors(previousDirection, direction));
  }

  // only adds to the angles, so the user can rotate at the same time
  private settle(deltaSeconds: number): void {
    const { settling } = this;
    if (!settling) {
      this.roll *= Math.exp(-UPRIGHT_RATE * deltaSeconds);
      return;
    }
    const { fromDistance, toDistance, polarChange, roll } = settling;
    const zoomed = Math.log(this.distance / fromDistance) / (Math.log(toDistance / fromDistance) || 1);
    // zooming back does not turn back
    const progress = Math.max(settling.progress, MathUtils.smootherstep(zoomed, 0, 1));
    const step = progress - settling.progress;
    settling.progress = progress;
    this.polarAngle = Math.min(MAX_POLAR_ANGLE, Math.max(MIN_POLAR_ANGLE, this.polarAngle + polarChange * step));
    this.roll -= roll * step;
    if (progress === 1) this.settling = null;
  }

  // the angles describe where the camera would circle, so it looks the opposite way
  private lookDirection(): Vector3 {
    return new Vector3().setFromSphericalCoords(1, this.polarAngle, this.azimuth).negate();
  }

  // relative to the look frame
  setLookDirection(direction: Vector3): void {
    const angles = new Spherical().setFromVector3(direction.clone().negate());
    this.polarAngle = Math.min(MAX_POLAR_ANGLE, Math.max(MIN_POLAR_ANGLE, angles.phi));
    this.azimuth = angles.theta;
  }
}
