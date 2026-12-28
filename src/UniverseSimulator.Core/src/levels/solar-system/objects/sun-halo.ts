import { Mesh, PlaneGeometry, type Scene, type Vector3 } from 'three';
import { addObject, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import fragmentShader from '../shaders/sun-halo.frag.glsl?raw';
import vertexShader from '../shaders/sun-halo.vert.glsl?raw';

export function createSunHalo(scene: Scene): (position: Vector3, radius: number) => void {
  const uniforms = { r: { value: 1 } };
  const material = createMaterial(vertexShader, fragmentShader, uniforms, GLOW_OPTIONS);
  const halo = addObject(scene, new Mesh(new PlaneGeometry(2, 2), material));
  return (position, radius) => {
    halo.position.copy(position);
    uniforms.r.value = radius;
  };
}
