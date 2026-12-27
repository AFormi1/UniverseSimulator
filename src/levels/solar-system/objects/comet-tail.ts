import { Points, Vector3, type Scene } from 'three';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { gaussianRandom, mix } from '../../../engine/math';
import fragmentShader from '../shaders/comet-tail.frag.glsl?raw';
import vertexShader from '../shaders/comet-tail.vert.glsl?raw';

const PARTICLE_COUNT = 1600;
// the tail only shows close to the Sun
const VISIBLE_DISTANCE_AU = 7;

interface CometState {
  // position of the comet, relative to the camera target
  head: Vector3;
  // position in the scene, the tail points away from the Sun
  position: Vector3;
  distanceAu: number;
  logAmount: number;
}

export function createCometTail(scene: Scene): (comet: CometState) => void {
  const positions: number[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const along = Math.pow(Math.random(), 1.6);
    const width = 0.02 + along * 0.13;
    positions.push(gaussianRandom() * width, along, gaussianRandom() * width);
  }

  const uniforms = { L: { value: 1 }, dir: { value: new Vector3(1, 0, 0) } };
  const material = createMaterial(vertexShader, fragmentShader, uniforms, GLOW_OPTIONS);
  const tail = addObject(scene, new Points(createGeometry({ position: [positions, 3] }), material));

  return ({ head, position, distanceAu, logAmount }) => {
    tail.visible = distanceAu < VISIBLE_DISTANCE_AU;
    tail.position.copy(head);
    uniforms.dir.value.copy(position).normalize();
    const length = logAmount > 0.5 ? 6 : mix(1.2, 6, logAmount);
    uniforms.L.value = length * Math.exp(-distanceAu / 2.2);
  };
}
