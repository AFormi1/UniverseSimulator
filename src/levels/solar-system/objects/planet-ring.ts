import { DoubleSide, Mesh, RingGeometry, Vector3, type Scene, type ShaderMaterial } from 'three';
import { addObject, createMaterial } from '../../../engine/materials';
import noise from '../../../engine/shaders/noise.glsl?raw';
import fragmentShader from '../shaders/planet-ring.frag.glsl?raw';
import vertexShader from '../shaders/planet-ring.vert.glsl?raw';

export type PlanetRing = Mesh<RingGeometry, ShaderMaterial>;

// radii are multiples of the planet radius, the shaders rely on them
export function createPlanetRing(scene: Scene): PlanetRing {
  const geometry = new RingGeometry(1.24, 2.27, 128, 1).rotateX(-Math.PI / 2);
  const material = createMaterial(
    vertexShader,
    noise + fragmentShader,
    { ls: { value: new Vector3(1, 0, 0) } },
    { transparent: true, depthWrite: false, side: DoubleSide },
  );
  return addObject(scene, new Mesh(geometry, material));
}
