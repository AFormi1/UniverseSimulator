import { Vector3, type Quaternion, type Scene } from 'three';
import type { LevelFrame, LevelLabel } from '../../../engine/level';
import type { SpaceProbe } from '../data/probes';
import type { DisplayScale } from '../display-scale';
import { positionAt } from '../trajectory';
import { createProbeModel, DISH_RADIUS, type ProbePose } from './probe-model';
import { createProbePath } from './probe-path';

// from outside the probe has the same size on the screen at every zoom
const METRES_PER_CAMERA_DISTANCE = 50;
// someone on board sits behind and above it, in metres
const SEAT_DISTANCE = 9;
const SEAT_HEIGHT = 4;
const ONBOARD_UNITS_PER_METRE = 1e-3;

export interface ProbeScene {
  readonly probe: SpaceProbe;
  readonly label: LevelLabel;
  // true position in AU
  readonly au: Vector3;
  readonly position: Vector3;
  updatePosition(timeMs: number): void;
  // positions of Earth and Sun in the scene, null hides the probe
  update(frame: LevelFrame, surroundings: { earth: Vector3; sun: Vector3 } | null): void;
}

const seatOffset = (lookFrame: Quaternion): Vector3 =>
  new Vector3(0, -SEAT_HEIGHT, -SEAT_DISTANCE).multiplyScalar(ONBOARD_UNITS_PER_METRE).applyQuaternion(lookFrame);

// a space probe with its path and name
export function createProbeScene(scene: Scene, scale: DisplayScale, probe: SpaceProbe): ProbeScene {
  const model = createProbeModel(scene);
  const path = createProbePath(scene, scale.uniforms, probe.path, probe.color);
  const au = new Vector3();
  const position = new Vector3();
  const label: LevelLabel = {
    text: probe.name,
    width: probe.name.length * 7.5 + 16,
    targetId: probe.id,
    color: probe.color,
    position: new Vector3(),
    radius: 0,
    isVisible: false,
  };

  return {
    probe,
    label,
    au,
    position,
    updatePosition(timeMs) {
      au.copy(positionAt(probe.path, timeMs));
      position.copy(scale.place(au));
    },
    update(frame, surroundings) {
      const isInside = frame.insideTargetId === probe.id;
      label.isVisible = surroundings !== null && !isInside;
      path.update(surroundings && !isInside ? frame.timeMs : null);
      if (!surroundings) {
        model.update(null);
        return;
      }
      label.position.copy(position).sub(frame.origin);
      const unitsPerMetre = isInside ? ONBOARD_UNITS_PER_METRE : frame.cameraDistance / METRES_PER_CAMERA_DISTANCE;
      label.radius = DISH_RADIUS * unitsPerMetre;
      const pose: ProbePose = {
        position: isInside && frame.probeLookFrame ? seatOffset(frame.probeLookFrame) : label.position,
        unitsPerMetre,
        earthDirection: surroundings.earth.clone().sub(position).normalize(),
        sunDirection: surroundings.sun.clone().sub(position).normalize(),
      };
      model.update(pose);
    },
  };
}
