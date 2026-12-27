import { BackSide, Mesh, Quaternion, SphereGeometry, Vector3, type Scene } from 'three';
import type { LevelLabel } from '../../../engine/level';
import { addObject, createMaterial } from '../../../engine/materials';
import groundShader from '../shaders/ground.frag.glsl?raw';
import vertexShader from '../shaders/horizon.vert.glsl?raw';
import skyShader from '../shaders/sky.frag.glsl?raw';
import { createSkyLabel } from './sky-label';

// directions with x to the east, y up and z to the south
const COMPASS: readonly [name: string, x: number, z: number][] = [
  ['N', 0, -1],
  ['NO', 1, -1],
  ['O', 1, 0],
  ['SO', 1, 1],
  ['S', 0, 1],
  ['SW', -1, 1],
  ['W', -1, 0],
  ['NW', -1, -1],
];
const COMPASS_HEIGHT = 0.035;

export interface Horizon {
  readonly labels: readonly LevelLabel[];
  // frame turns directions at the place into scene directions, null hides everything
  update(frame: Quaternion | null, sunDirection: Vector3): void;
}

// ground, daylight and compass around a camera at the origin of the scene
export function createHorizon(scene: Scene): Horizon {
  const uniforms = { ls: { value: new Vector3(0, -1, 0) } };
  const sphere = new SphereGeometry(1, 96, 64);
  const createDome = (fragmentShader: string, renderOrder: number): Mesh => {
    const material = createMaterial(vertexShader, fragmentShader, uniforms, {
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      transparent: renderOrder > 0,
    });
    const dome = addObject(scene, new Mesh(sphere, material));
    dome.renderOrder = renderOrder;
    dome.visible = false;
    return dome;
  };
  // daylight is painted behind the stars, the ground over everything
  const domes = [createDome(skyShader, -2), createDome(groundShader, 10)];
  const marks = COMPASS.map(([text, x, z]) => ({
    direction: new Vector3(x, 0, z).normalize().setY(COMPASS_HEIGHT),
    label: createSkyLabel(text, 'compass', new Vector3()),
  }));

  return {
    labels: marks.map(({ label }) => label),
    update(frame, sunDirection) {
      for (const dome of domes) {
        dome.visible = frame !== null;
        if (frame) dome.quaternion.copy(frame);
      }
      for (const { direction, label } of marks) {
        label.isVisible = frame !== null;
        if (frame) label.position.copy(direction).applyQuaternion(frame);
      }
      if (frame) uniforms.ls.value.copy(sunDirection).applyQuaternion(frame.clone().invert());
    },
  };
}
