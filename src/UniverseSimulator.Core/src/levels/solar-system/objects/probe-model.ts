import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Scene,
} from 'three';
import { addObject, createMaterial } from '../../../engine/materials';
import fragmentShader from '../shaders/probe.frag.glsl?raw';
import vertexShader from '../shaders/probe.vert.glsl?raw';

// all sizes in metres, simplified from the real probe
export const DISH_RADIUS = 1.83;
const DISH_DEPTH = 0.6;
const UP = new Vector3(0, 1, 0);

export interface ProbePose {
  // relative to the camera target
  readonly position: Vector3;
  readonly unitsPerMetre: number;
  // where the dish points to
  readonly earthDirection: Vector3;
  readonly sunDirection: Vector3;
}

export interface ProbeModel {
  // null hides the probe
  update(pose: ProbePose | null): void;
}

// A probe of the Voyager type. The z axis points along the dish. Nothing long points up (y), where the seat on board is.
export function createProbeModel(scene: Scene): ProbeModel {
  const model = addObject(scene, new Group());
  const sun = { value: new Vector3(0, 1, 0) };

  const createSurface = (color: string, shine: number) =>
    createMaterial(
      vertexShader,
      fragmentShader,
      { sun, col: { value: new Color().setStyle(color, LinearSRGBColorSpace) }, shine: { value: shine } },
      { side: DoubleSide },
    );
  const white = createSurface('#e8e6e0', 0.2);
  const dark = createSurface('#4a4a52', 0.5);
  const metal = createSurface('#a9a49a', 0.6);
  const gold = createSurface('#e0a93a', 1);

  const addPart = (geometry: BufferGeometry, material: typeof white): void => {
    const part = new Mesh(geometry, material);
    part.frustumCulled = false;
    model.add(part);
  };

  const addRod = (from: Vector3, to: Vector3, radius: number, material: typeof white): void => {
    const way = to.clone().sub(from);
    const geometry = new CylinderGeometry(radius, radius, way.length(), 8)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.clone().normalize()))
      .translate(...from.clone().addScaledVector(way, 0.5).toArray());
    addPart(geometry, material);
  };

  // the dish with the small reflector on its legs
  const profile = Array.from({ length: 17 }, (_, i) => {
    const radius = (i / 16) * DISH_RADIUS;
    return new Vector2(radius, DISH_DEPTH * (radius / DISH_RADIUS) ** 2);
  });
  addPart(new LatheGeometry(profile, 48).rotateX(Math.PI / 2), white);
  const reflectorHeight = 1.5;
  addPart(new CylinderGeometry(0.28, 0.2, 0.1, 24).rotateX(Math.PI / 2).translate(0, 0, reflectorHeight), dark);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * 2 * Math.PI;
    const foot = new Vector3(Math.cos(angle) * 1.1, Math.sin(angle) * 1.1, 0.22);
    addRod(foot, new Vector3(foot.x * 0.2, foot.y * 0.2, reflectorHeight), 0.02, metal);
  }

  // the body with ten sides below it, the golden record on one of them
  addPart(new CylinderGeometry(0.9, 0.9, 0.47, 10).rotateX(Math.PI / 2).translate(0, 0, -0.4), dark);
  addPart(new CylinderGeometry(0.2, 0.2, 0.03, 32).rotateX(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -0.89, -0.4), gold);

  // the long arm of the magnetometer
  addRod(new Vector3(0.8, 0.2, -0.4), new Vector3(12.5, -1.5, -1), 0.045, metal);
  // the arm with cameras and instruments
  const cameraEnd = new Vector3(-2.7, 0.4, -0.6);
  addRod(new Vector3(-0.8, 0, -0.5), cameraEnd, 0.05, metal);
  addPart(new CylinderGeometry(0.16, 0.16, 0.8, 16).translate(cameraEnd.x, cameraEnd.y, cameraEnd.z), white);
  addPart(new CylinderGeometry(0.1, 0.1, 0.6, 16).translate(cameraEnd.x - 0.3, cameraEnd.y, cameraEnd.z), dark);
  addPart(new SphereGeometry(0.16, 16, 12).translate(-1.8, 0.3, -0.45), gold);
  // the arm with the three nuclear batteries
  addRod(new Vector3(0.8, -0.2, -0.5), new Vector3(1.6, -0.5, -0.6), 0.05, metal);
  for (let i = 0; i < 3; i++) {
    const start = new Vector3(1.6 + i * 0.6, -0.5 - i * 0.22, -0.6);
    addRod(start, start.clone().add(new Vector3(0.5, -0.18, 0)), 0.2, dark);
  }
  // the two long aerials
  for (const side of [-1, 1]) addRod(new Vector3(0, -0.7, -0.5), new Vector3(side * 7, -7.7, -1.5), 0.015, metal);

  model.visible = false;
  return {
    update(pose) {
      model.visible = pose !== null;
      if (!pose) return;
      model.position.copy(pose.position);
      model.scale.setScalar(pose.unitsPerMetre);
      model.quaternion.setFromRotationMatrix(new Matrix4().lookAt(pose.earthDirection, new Vector3(), UP));
      sun.value.copy(pose.sunDirection);
    },
  };
}
