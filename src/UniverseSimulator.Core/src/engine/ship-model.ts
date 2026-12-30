import {
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Shape,
  SphereGeometry,
  Vector2,
  type Quaternion,
  type Scene,
  type Vector3,
} from 'three';
import { createCraftParts } from './craft-parts';
import { createMaterial, GLOW_OPTIONS } from './materials';
import flameShader from './shaders/flame.frag.glsl?raw';
import noise from './shaders/noise.glsl?raw';
import sliceShader from './shaders/plume-slice.frag.glsl?raw';
import vertexShader from './shaders/ship.vert.glsl?raw';

// radius and place along the hull from the nose (-z) to the stern, in metres
const HULL_PROFILE = [[0, -6], [0.25, -5.6], [0.7, -4.2], [1.05, -2.2], [1.15, 0], [1.1, 2], [0.85, 3.4], [0, 3.4]];
const WING_OUTLINE = [[0.8, -1.2], [4.6, 2.2], [4.6, 3.3], [0.8, 2.6]];
const WING_THICKNESS = 0.14;
const ENGINE_SIDE = 1.75;
const ENGINE_END = 3.7;
// radius and place along the jet, from the nozzle to the tip
const PLUME_PROFILE = [[0.42, 0], [0.56, 0.1], [0.55, 0.25], [0.42, 0.55], [0.2, 0.85], [0, 1]];
const CORE_PROFILE = [[0.26, 0], [0.3, 0.06], [0.2, 0.25], [0.08, 0.45], [0, 0.55]];
const PLUME_LENGTH = 9;
const BOOST_PLUME_GROWTH = 0.7;
const SLICE_COUNT = 18;
// the same as in plume-slice.frag.glsl
const sliceRadius = (along: number): number => 0.95 * (1 - 0.6 * along);

export interface ShipPose {
  readonly orientation: Quaternion;
  readonly unitsPerMetre: number;
  readonly cameraDistance: number;
  readonly sunDirection: Vector3;
  // of the engines, both from 0 to 1
  readonly power: number;
  readonly boost: number;
}

export interface ShipModel {
  // null hides the ship
  update(pose: ShipPose | null): void;
  remove(): void;
}

// An invented ship. The nose points along -z and y is up. It is always at the origin, where the camera target is.
export function createShipModel(scene: Scene): ShipModel {
  const { model, sunDirection, createSurface, addPart } = createCraftParts(scene, vertexShader);
  const reach = { value: 1 };
  const power = { value: 0 };
  const boost = { value: 0 };
  const createHullSurface = (color: string, shine: number) => {
    const surface = createSurface(color, shine);
    surface.uniforms.reach = reach;
    return surface;
  };
  const white = createHullSurface('#dfe3ea', 0.4);
  const dark = createHullSurface('#3b3f4a', 0.5);
  const glass = createHullSurface('#16324a', 1);
  const accent = createHullSurface('#ff6f52', 0.3);

  const hull = new LatheGeometry(HULL_PROFILE.map(([radius, z]) => new Vector2(radius, z)), 32);
  addPart(hull.rotateX(Math.PI / 2).scale(1, 0.75, 1), white);
  addPart(new SphereGeometry(0.62, 24, 16).scale(1, 0.75, 2.3).translate(0, 0.55, -2.3), glass);

  // drawn in the plane of the wings, with y towards the stern
  const createPlate = (outline: readonly (readonly number[])[]): ExtrudeGeometry =>
    new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), { depth: WING_THICKNESS, bevelEnabled: false });
  const flames = new Group();
  model.add(flames);
  const createFlame = (profile: readonly (readonly number[])[], heat: number): Mesh => {
    const shape = new LatheGeometry(profile.map(([radius, along]) => new Vector2(radius, along)), 28).rotateX(Math.PI / 2);
    const uniforms = { reach, power, boost, heat: { value: heat } };
    return new Mesh(shape, createMaterial(vertexShader, noise + flameShader, uniforms, { ...GLOW_OPTIONS, side: DoubleSide }));
  };
  const sliceMaterial = createMaterial(
    vertexShader, noise + sliceShader, { reach, power, boost }, { ...GLOW_OPTIONS, side: DoubleSide },
  );
  const createSlice = (along: number): Mesh =>
    new Mesh(new CircleGeometry(sliceRadius(along), 28).translate(0, 0, along), sliceMaterial);
  for (const side of [-1, 1]) {
    addPart(createPlate(WING_OUTLINE.map(([x, z]) => [x * side, z])).rotateX(Math.PI / 2), white);
    addPart(new CylinderGeometry(0.09, 0.09, 2.2, 12).rotateX(Math.PI / 2).translate(4.6 * side, -0.07, 2.4), accent);
    addPart(new CylinderGeometry(0.42, 0.55, 3, 24).rotateX(-Math.PI / 2).translate(ENGINE_SIDE * side, 0.1, 2.2), dark);
    const slices = Array.from({ length: SLICE_COUNT }, (_, i) => createSlice(i / SLICE_COUNT));
    const jet = new Group();
    jet.position.set(ENGINE_SIDE * side, 0.1, ENGINE_END);
    jet.add(createFlame(PLUME_PROFILE, 0), createFlame(CORE_PROFILE, 1), ...slices);
    for (const part of jet.children) part.frustumCulled = false;
    flames.add(jet);
  }
  const fin = createPlate([[-1.2, 0.5], [-2.9, 2.2], [-3.4, 2.2], [-3.1, 0.5]]);
  addPart(fin.translate(0, 0, -WING_THICKNESS / 2).rotateY(Math.PI / 2), accent);

  return {
    update(pose) {
      model.visible = pose !== null;
      if (!pose) return;
      model.quaternion.copy(pose.orientation);
      model.scale.setScalar(pose.unitsPerMetre);
      sunDirection.copy(pose.sunDirection);
      reach.value = pose.cameraDistance;
      power.value = pose.power;
      boost.value = pose.boost;
      flames.visible = pose.power > 0.01;
      const length = pose.power * PLUME_LENGTH * (1 + pose.boost * BOOST_PLUME_GROWTH);
      for (const jet of flames.children) jet.scale.z = Math.max(0.01, length);
    },
    remove() {
      scene.remove(model);
      model.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        part.geometry.dispose();
        part.material.dispose();
      });
    },
  };
}
