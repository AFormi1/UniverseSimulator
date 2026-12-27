import { PerspectiveCamera, Vector3 } from 'three';
import type { Pose, Transition } from './level';
import { DEG_TO_RAD, mix } from './math';
import { prefersReducedMotion } from './motion';

const FIELD_OF_VIEW = 45;
const HALF_FIELD_TANGENT = Math.tan((FIELD_OF_VIEW / 2) * DEG_TO_RAD);
const FLIGHT_SECONDS = 1.5;
const TRANSITION_MS = 1100;

export const OVERVIEW_POLAR_ANGLE = 1.02;
export const OVERVIEW_AZIMUTH = 0.6;
// not 0, where the camera's up direction is undefined
export const FLAT_POLAR_ANGLE = 1e-4;

const MAX_POLAR_ANGLE = 3.1;

const shortestTurn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

interface Flight extends Pose {
  progress: number;
  readonly fromCenter: Vector3;
  readonly fromDistance: number;
  readonly fromPolarAngle: number;
  readonly fromAzimuth: number;
  readonly fromPan: Vector3;
}

export class CameraRig {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.01, 9e3);
  distance = 70;
  polarAngle = 1.05;
  azimuth = OVERVIEW_AZIMUTH;
  readonly pan = new Vector3();
  // the point the camera looks at, it is drawn at the origin
  readonly origin = new Vector3();
  private readonly center = new Vector3();
  private flight: Flight | null = null;
  private transition: ((nowMs: number) => void) | null = null;
  private viewOffset: number | null = null;
  private targetViewOffset = 0;
  private width = 1;
  private height = 1;

  get isFlying(): boolean {
    return this.flight !== null;
  }

  // bottomInset is the screen space covered by the controls
  resize(width: number, height: number, bottomInset: number): void {
    this.width = width;
    this.height = height;
    this.targetViewOffset = bottomInset / 2;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  overviewDistance(radius: number, reservedHeight: number): number {
    const aspect = Math.min(1, this.width / Math.max(1, this.height - reservedHeight));
    return (radius / (HALF_FIELD_TANGENT * Math.max(0.55, aspect))) * 0.95;
  }

  flyTo(pose: Pose): void {
    this.flight = {
      distance: pose.distance,
      polarAngle: pose.polarAngle,
      azimuth: this.azimuth + shortestTurn(this.azimuth, pose.azimuth),
      progress: prefersReducedMotion ? 1 : 0,
      fromCenter: this.center.clone(),
      fromDistance: this.distance,
      fromPolarAngle: this.polarAngle,
      fromAzimuth: this.azimuth,
      fromPan: this.pan.clone(),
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
    if (!this.flight) return;
    this.flight = null;
    this.pan.copy(this.origin).sub(focusPosition);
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

  follow(focusPosition: Vector3, deltaSeconds: number): void {
    const flight = this.flight;
    if (flight) {
      flight.progress = Math.min(1, flight.progress + deltaSeconds / FLIGHT_SECONDS);
      const t = flight.progress;
      const eased = t * t * t * (t * (t * 6 - 15) + 10);
      this.center.lerpVectors(flight.fromCenter, focusPosition, eased);
      this.distance = Math.exp(mix(Math.log(flight.fromDistance), Math.log(flight.distance), eased));
      this.polarAngle = mix(flight.fromPolarAngle, flight.polarAngle, eased);
      this.azimuth = mix(flight.fromAzimuth, flight.azimuth, eased);
      this.pan.copy(flight.fromPan).multiplyScalar(1 - eased);
      if (t === 1) this.flight = null;
    } else {
      this.center.copy(focusPosition);
    }
    this.origin.copy(this.center).add(this.pan);
  }

  update(deltaSeconds: number, minDistance: number, maxDistance: number): void {
    this.distance = Math.min(maxDistance, Math.max(minDistance, this.distance));
    this.camera.position.setFromSphericalCoords(this.distance, this.polarAngle, this.azimuth);
    this.camera.lookAt(0, 0, 0);
    this.camera.near = this.distance * 0.03;
    this.viewOffset =
      this.viewOffset === null || prefersReducedMotion
        ? this.targetViewOffset
        : this.viewOffset + (this.targetViewOffset - this.viewOffset) * Math.min(1, deltaSeconds * 4);
    this.camera.setViewOffset(this.width, this.height, 0, this.viewOffset, this.width, this.height);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  rotateBy(dx: number, dy: number): void {
    this.azimuth -= dx * 0.006;
    this.polarAngle = Math.min(MAX_POLAR_ANGLE, Math.max(0.03, this.polarAngle - dy * 0.006));
  }

  panBy(dx: number, dy: number): void {
    const unitsPerPixel = (this.distance * 2 * HALF_FIELD_TANGENT) / this.height;
    const right = new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    this.pan.addScaledVector(right, -dx * unitsPerPixel).addScaledVector(up, dy * unitsPerPixel);
  }

  zoom(factor: number): void {
    this.flight = null;
    this.distance *= factor;
  }
}
