import { Points, Vector3, type Scene } from 'three';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { gaussianRandom } from '../../../engine/math';
import fragmentShader from '../shaders/star-field.frag.glsl?raw';
import vertexShader from '../shaders/star-field.vert.glsl?raw';

const STAR_COUNT = 7000;
// stars after this index form the Milky Way band
const FIRST_BAND_STAR = 2201;
const SKY_RADIUS = 1e3;

export function createStarField(scene: Scene): void {
  const random = Math.random;
  const positions: number[] = [];
  const magnitudes: number[] = [];
  const colors: number[] = [];
  const galacticPole = new Vector3(-0.868, 0.497, 0).normalize();
  const firstAxis = new Vector3(0, 0, 1);
  const secondAxis = galacticPole.clone().cross(firstAxis);
  for (let i = 0; i < STAR_COUNT; i++) {
    const isInBand = i >= FIRST_BAND_STAR;
    const longitude = random() * 6.283;
    const height = isInBand ? gaussianRandom() * 0.13 : random() * 2 - 1;
    const planeRadius = Math.sqrt(1 - Math.min(1, height * height));
    const direction = new Vector3()
      .addScaledVector(firstAxis, Math.cos(longitude) * planeRadius)
      .addScaledVector(secondAxis, Math.sin(longitude) * planeRadius)
      .addScaledVector(galacticPole, height);
    positions.push(direction.x * SKY_RADIUS, direction.y * SKY_RADIUS, direction.z * SKY_RADIUS);
    magnitudes.push(isInBand ? 0.35 + random() * 0.35 : 0.5 + Math.pow(random(), 9) * 2.4);
    const warmth = random();
    colors.push(1, 0.86 + 0.1 * warmth, 0.72 + 0.28 * warmth);
  }

  const geometry = createGeometry({ position: [positions, 3], m: [magnitudes, 1], c: [colors, 3] });
  const material = createMaterial(vertexShader, fragmentShader, {}, GLOW_OPTIONS);
  const stars = addObject(scene, new Points(geometry, material));
  // the sky is painted first and everything else on top of it
  stars.renderOrder = -1;
  material.depthTest = false;
  material.transparent = false;
}
