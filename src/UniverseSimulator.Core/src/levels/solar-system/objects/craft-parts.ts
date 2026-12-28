import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Scene,
  type ShaderMaterial,
} from 'three';
import { addObject, createMaterial } from '../../../engine/materials';
import fragmentShader from '../shaders/probe.frag.glsl?raw';

const UP = new Vector3(0, 1, 0);

// what space probes and satellites are built from, all sizes in metres
export interface CraftParts {
  readonly model: Group;
  readonly sunDirection: Vector3;
  createSurface(color: string, shine: number): ShaderMaterial;
  // to the model itself without a group
  addPart(geometry: BufferGeometry, material: ShaderMaterial, group?: Group): void;
  addRod(from: Vector3, to: Vector3, radius: number, material: ShaderMaterial, group?: Group): void;
}

export function createCraftParts(scene: Scene, vertexShader: string): CraftParts {
  const model = addObject(scene, new Group());
  model.visible = false;
  const sun = { value: new Vector3(0, 1, 0) };

  const addPart: CraftParts['addPart'] = (geometry, material, group = model) => {
    const part = new Mesh(geometry, material);
    part.frustumCulled = false;
    group.add(part);
  };

  return {
    model,
    sunDirection: sun.value,
    createSurface: (color, shine) =>
      createMaterial(
        vertexShader,
        fragmentShader,
        { sun, col: { value: new Color().setStyle(color, LinearSRGBColorSpace) }, shine: { value: shine } },
        { side: DoubleSide },
      ),
    addPart,
    addRod(from, to, radius, material, group) {
      const way = to.clone().sub(from);
      const geometry = new CylinderGeometry(radius, radius, way.length(), 16)
        .applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.clone().normalize()))
        .translate(...from.clone().addScaledVector(way, 0.5).toArray());
      addPart(geometry, material, group);
    },
  };
}
